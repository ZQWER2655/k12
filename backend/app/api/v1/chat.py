from fastapi import APIRouter, Depends, HTTPException, status, Body
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
import logging

from app.db.database import get_db
from app.models.user import User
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
                # Yield plain-text SSE frames: "data: <chunk>\n\n"
                yield f"data: {chunk}\n\n"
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