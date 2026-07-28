from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class MessageCreate(BaseModel):
    content: str
    content_type: Optional[str] = "text"

class MessageResponse(BaseModel):
    id: int
    conversation_id: int
    role: str
    content: str
    content_type: str = "text"
    timestamp: datetime

    class Config:
        from_attributes = True

class ConversationCreate(BaseModel):
    title: Optional[str] = "新对话"

class ConversationResponse(BaseModel):
    id: str
    user_id: str
    title: str
    messages: List[MessageResponse]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class ChatResponse(BaseModel):
    conversation_id: int
    message: MessageResponse
    sources: Optional[List[dict]] = None
    suggestions: Optional[List[str]] = None


class SendMessageRequest(BaseModel):
    message: str
    conversation_id: Optional[int] = None
    context_type: Optional[str] = None
    agent_type: Optional[str] = None
    time_used: Optional[int] = 0  # 本次对话耗时（秒），用于统计学习时长


class StreamMessageRequest(BaseModel):
    message: str
    conversation_id: Optional[int] = None
    agent_type: Optional[str] = None
