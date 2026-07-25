from typing import List, Dict, Optional, Any, AsyncGenerator
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from app.core.maas_client import yuanjing_client
from app.core.config import settings
from app.services.prompt_service import format_messages
from app.models.models import Conversation, Message
from app.core.cache import ConversationCache, KnowledgeCache


async def get_or_create_conversation(
    db: Session,
    user_id: int,
    conversation_id: Optional[int] = None,
    message: str = "",
    grade_level: str = "middle_school",
) -> Conversation:
    if conversation_id:
        conversation = db.query(Conversation).filter(
            Conversation.id == conversation_id,
            Conversation.user_id == user_id,
        ).first()
        if conversation:
            return conversation

    title = message[:50] if message else "新对话"
    conversation = Conversation(
        user_id=user_id,
        title=title,
        grade_level=grade_level,
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    )
    db.add(conversation)
    db.commit()
    db.refresh(conversation)
    return conversation


async def create_conversation(
    db: Session,
    user_id: int,
    title: str = "新对话",
    grade_level: str = "middle_school",
) -> Dict[str, Any]:
    """[⑩] 新建会话：真实持久化到数据库，返回会话信息。"""
    conversation = Conversation(
        user_id=user_id,
        title=title,
        grade_level=grade_level,
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    )
    db.add(conversation)
    db.commit()
    db.refresh(conversation)
    return {
        "id": conversation.id,
        "title": conversation.title,
        "created_at": conversation.created_at.isoformat(),
        "updated_at": conversation.updated_at.isoformat(),
    }


async def send_message(
    db: Session,
    user_id: int,
    grade_level: str,
    message: str,
    conversation_id: Optional[int] = None,
    agent_type: Optional[str] = None,
) -> Dict[str, Any]:
    conversation = await get_or_create_conversation(db, user_id, conversation_id, message, grade_level)

    user_msg = Message(
        conversation_id=conversation.id,
        role="user",
        content=message,
        created_at=datetime.utcnow(),
    )
    db.add(user_msg)
    db.commit()

    cached_context = await ConversationCache.get_context(str(conversation.id))
    if cached_context:
        history_list = cached_context
        history_list.append({"role": "user", "content": message})
    else:
        history_messages = db.query(Message).filter(
            Message.conversation_id == conversation.id,
            Message.role != "system",
        ).order_by(Message.created_at.asc()).all()

        history_list = [
            {"role": m.role, "content": m.content} for m in history_messages
        ]

    messages = format_messages(grade_level, message, history_list[:-1], agent_type)

    response = await yuanjing_client.chat_completion(
        messages=messages,
        model=settings.MAAS_MODEL,
        max_tokens=settings.MAAS_MAX_TOKENS,
        temperature=settings.MAAS_TEMPERATURE,
    )

    content = response["choices"][0]["message"]["content"] or ""

    assistant_msg = Message(
        conversation_id=conversation.id,
        role="assistant",
        content=content,
        created_at=datetime.utcnow(),
    )
    db.add(assistant_msg)
    conversation.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(assistant_msg)

    history_list.append({"role": "assistant", "content": content})
    await ConversationCache.set_context(str(conversation.id), history_list, timedelta(hours=24))

    return {
        "conversation_id": conversation.id,
        "message": {
            "id": assistant_msg.id,
            "role": assistant_msg.role,
            "content": assistant_msg.content,
            "created_at": assistant_msg.created_at.isoformat(),
        },
    }


async def send_message_stream(
    db: Session,
    user_id: int,
    grade_level: str,
    message: str,
    conversation_id: Optional[int] = None,
    agent_type: Optional[str] = None,
) -> AsyncGenerator[str, None]:
    conversation = await get_or_create_conversation(db, user_id, conversation_id, message, grade_level)

    user_msg = Message(
        conversation_id=conversation.id,
        role="user",
        content=message,
        created_at=datetime.utcnow(),
    )
    db.add(user_msg)
    db.commit()

    cached_context = await ConversationCache.get_context(str(conversation.id))
    if cached_context:
        history_list = cached_context
        history_list.append({"role": "user", "content": message})
    else:
        history_messages = db.query(Message).filter(
            Message.conversation_id == conversation.id,
            Message.role != "system",
        ).order_by(Message.created_at.asc()).all()

        history_list = [
            {"role": m.role, "content": m.content} for m in history_messages
        ]

    messages = format_messages(grade_level, message, history_list[:-1], agent_type)

    full_content = ""
    async for chunk in yuanjing_client.chat_completion_stream(
        messages=messages,
        temperature=settings.MAAS_TEMPERATURE,
    ):
        full_content += chunk
        yield chunk

    # Persist the streamed reply. If DB/cache write fails, log it but do NOT
    # throw after content has already been delivered to the user.
    try:
        assistant_msg = Message(
            conversation_id=conversation.id,
            role="assistant",
            content=full_content,
            created_at=datetime.utcnow(),
        )
        db.add(assistant_msg)
        conversation.updated_at = datetime.utcnow()
        db.commit()

        history_list.append({"role": "assistant", "content": full_content})
        await ConversationCache.set_context(str(conversation.id), history_list, timedelta(hours=24))
    except Exception as persist_err:
        logger.error(f"Failed to persist assistant message: {persist_err}", exc_info=True)
        # Re-raise only if we never produced any content; otherwise the user has
        # already seen a complete answer and a persistence failure should not
        # surface as a chat error.
        if not full_content:
            raise


def get_conversations(db: Session, user_id: int) -> List[Dict[str, Any]]:
    conversations = db.query(Conversation).filter(
        Conversation.user_id == user_id
    ).order_by(Conversation.updated_at.desc()).all()

    result = []
    for conv in conversations:
        last_message = db.query(Message).filter(
            Message.conversation_id == conv.id
        ).order_by(Message.created_at.desc()).first()

        result.append({
            "id": conv.id,
            "title": conv.title,
            "last_message": last_message.content[:50] if last_message else "",
            "created_at": conv.created_at.isoformat(),
            "updated_at": conv.updated_at.isoformat(),
        })

    return result


def get_conversation_detail(db: Session, user_id: int, conversation_id: int) -> Optional[Dict[str, Any]]:
    conversation = db.query(Conversation).filter(
        Conversation.id == conversation_id,
        Conversation.user_id == user_id,
    ).first()

    if not conversation:
        return None

    messages = db.query(Message).filter(
        Message.conversation_id == conversation.id
    ).order_by(Message.created_at.asc()).all()

    return {
        "id": conversation.id,
        "title": conversation.title,
        "messages": [
            {
                "id": m.id,
                "role": m.role,
                "content": m.content,
                "created_at": m.created_at.isoformat(),
            } for m in messages
        ],
        "created_at": conversation.created_at.isoformat(),
        "updated_at": conversation.updated_at.isoformat(),
    }


def delete_conversation(db: Session, user_id: int, conversation_id: int) -> bool:
    conversation = db.query(Conversation).filter(
        Conversation.id == conversation_id,
        Conversation.user_id == user_id,
    ).first()

    if not conversation:
        return False

    db.query(Message).filter(
        Message.conversation_id == conversation.id
    ).delete()

    db.delete(conversation)
    db.commit()

    return True