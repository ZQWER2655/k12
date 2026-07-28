from fastapi import APIRouter, Depends, HTTPException, status, Body, UploadFile, File
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
import logging
import json
import os
import tempfile
import uuid

from app.db.database import get_db
from app.models.user import User
from app.models.learning_record import LearningRecord
from app.schemas.chat import SendMessageRequest, ChatResponse, MessageResponse
from app.services.chat_service import (
    send_message,
    send_message_stream,
    get_conversations,
    get_conversation_detail,
    delete_conversation,
    create_conversation,
)
from app.services.suggestion_service import get_suggestions, get_random_suggestions
from app.services.gamification_service import advance_task_progress
from app.api.v1.auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/chat", tags=["chat"])


@router.post("/send", response_model=ChatResponse)
async def send_message_endpoint(
    request: SendMessageRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    result = await send_message(
        db=db,
        user_id=int(current_user.id),
        grade_level=current_user.grade_level,
        message=request.message,
        conversation_id=request.conversation_id,
        agent_type=request.agent_type,
    )

    # [任务推进] 成功完成一次 AI 对话 → 推进 d1(chat) 进度（仅进度，发奖在领取时）
    advance_task_progress(db, int(current_user.id), "chat")

    # [学习时长] 每次 AI 对话 → 写一条 dialogue 学习记录，统计学习时长
    try:
        dur_min = max(1, round((request.time_used or 0) / 60))
        db.add(LearningRecord(
            id=str(uuid.uuid4()),
            user_id=int(current_user.id),
            knowledge_point_id=None,
            topic=f"AI对话 · {request.agent_type or '通用'}",
            status="completed",
            score=None,
            duration=dur_min,
            interaction_type="dialogue",
        ))
        db.commit()
    except Exception as e:
        db.rollback()
        logger.warning(f"写入对话学习记录失败: {e}")

    suggestions = get_random_suggestions(current_user.grade_level, 3)

    message_response = MessageResponse(
        id=result["message"]["id"],
        conversation_id=result["conversation_id"],
        role=result["message"]["role"],
        content=result["message"]["content"],
        content_type="text",
        timestamp=result["message"]["created_at"],
    )

    return ChatResponse(
        conversation_id=result["conversation_id"],
        message=message_response,
        suggestions=suggestions,
    )


@router.post("/send/stream")
async def send_message_stream_endpoint(
    request: SendMessageRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user_id = int(current_user.id)
    grade_level = current_user.grade_level
    message = request.message
    conversation_id = request.conversation_id
    agent_type = request.agent_type

    async def generate():
        try:
            async for chunk in send_message_stream(
                db=db,
                user_id=user_id,
                grade_level=grade_level,
                message=message,
                conversation_id=conversation_id,
                agent_type=agent_type,
            ):
                # JSON-encode each chunk so embedded newlines (and quotes) are
                # escaped ("\\n") and survive the SSE line-based framing intact.
                # Plain-text frames ("data: <chunk>\n\n") would split a chunk
                # containing "\n" into multiple SSE lines; lines without the
                # "data: " prefix were then silently dropped by the frontend
                # parser, which destroyed paragraph breaks and made streamed
                # text look squished together until a refresh reloaded the
                # full message from the database.
                yield f"data: {json.dumps(chunk, ensure_ascii=False)}\n\n"
            advance_task_progress(db, user_id, "chat")
            # [学习时长] 写 dialogue 学习记录，统计学习时长
            try:
                dur_min = max(1, round((request.time_used or 0) / 60))
                db.add(LearningRecord(
                    id=str(uuid.uuid4()),
                    user_id=user_id,
                    knowledge_point_id=None,
                    topic=f"AI对话 · {agent_type or '通用'}",
                    status="completed",
                    score=None,
                    duration=dur_min,
                    interaction_type="dialogue",
                ))
                db.commit()
            except Exception as e:
                db.rollback()
                logger.warning(f"写入对话学习记录失败: {e}")
            yield "data: [DONE]\n\n"
        except Exception as e:
            logger.error(f"Chat stream error: {e}", exc_info=True)
            # Use a dedicated SSE error event so the frontend can show it in the
            # error bar / toast instead of appending it to the assistant message.
            yield 'event: error\ndata: 生成出错了，请点"重新发送"再试一次。\n\n'

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache, no-transform",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
            "Content-Type": "text/event-stream",
        },
    )


class CreateConversationRequest(BaseModel):
    title: Optional[str] = None


@router.post("/conversations")
async def create_conversation_endpoint(
    body: CreateConversationRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # [⑩] 新建会话：真实持久化到数据库
    result = await create_conversation(
        db=db,
        user_id=int(current_user.id),
        title=body.title or "新对话",
        grade_level=current_user.grade_level,
    )
    return result


@router.get("/conversations")
async def get_conversations_endpoint(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conversations = get_conversations(db=db, user_id=int(current_user.id))
    return conversations


@router.get("/conversations/{conversation_id}")
async def get_conversation_detail_endpoint(
    conversation_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conversation = get_conversation_detail(
        db=db,
        user_id=int(current_user.id),
        conversation_id=conversation_id,
    )

    if not conversation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found",
        )

    return conversation


@router.delete("/conversations/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_conversation_endpoint(
    conversation_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    success = delete_conversation(
        db=db,
        user_id=int(current_user.id),
        conversation_id=conversation_id,
    )

    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found",
        )


@router.get("/suggestions")
async def get_suggestions_endpoint(
    current_user: User = Depends(get_current_user),
    limit: int = 5,
):
    suggestions = get_suggestions(current_user.grade_level, limit)
    return {"suggestions": suggestions}


@router.post("/asr")
async def transcribe_audio_endpoint(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    """语音转文字（ASR）。

    前端用 MediaRecorder 录音后上传音频文件，后端转发到联通元景 MaaS
    /audio/transcriptions 完成识别。之所以走后端而非浏览器 Web Speech API：
    Chrome 的 SpeechRecognition 依赖谷歌云端服务，国内网络环境下麦克风
    能启动但识别结果永远回不来（表现为点击有反应、输入框始终为空）。
    """
    from app.core.maas_client import yuanjing_client

    suffix = os.path.splitext(file.filename or "")[1] or ".webm"
    tmp_path = None
    try:
        # 落盘为临时文件（MaaS SDK 需要文件路径/文件对象）
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            tmp_path = tmp.name
            content = await file.read()
            if not content:
                raise HTTPException(status_code=400, detail="音频文件为空")
            tmp.write(content)

        result = await yuanjing_client.voice_file_transcription(
            tmp_path,
            config={"language": "zh"},
        )

        # 兼容多种返回结构
        text = ""
        if isinstance(result, dict):
            text = (
                result.get("text")
                or result.get("transcript")
                or (result.get("data") or {}).get("text")
                or ""
            )
        elif isinstance(result, str):
            text = result

        return {"text": text.strip()}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"ASR transcription error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"语音识别失败：{str(e)[:120]}")
    finally:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.unlink(tmp_path)
            except OSError:
                pass