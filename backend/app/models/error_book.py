"""错题本数据模型"""
from sqlalchemy import Column, String, Integer, Text, Boolean, DateTime, ForeignKey, Index
from datetime import datetime
import uuid

from app.db.database import Base


class ErrorBookItem(Base):
    """错题条目"""
    __tablename__ = "error_book_items"

    id = Column(String, primary_key=True, index=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    question_content = Column(Text, nullable=False)
    user_answer = Column(Text, nullable=True)
    correct_answer = Column(Text, nullable=True)
    knowledge_point = Column(String, nullable=True, index=True)
    error_type = Column(String, nullable=True, index=True)  # concept概念错误 / careless粗心 / method方法错误 / unknown
    source = Column(String, nullable=True, index=True)  # quiz / coding / chat / manual
    notes = Column(Text, nullable=True)
    reviewed = Column(Boolean, default=False, index=True)
    review_count = Column(Integer, default=0)
    last_reviewed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    __table_args__ = (
        Index("ix_error_book_user_reviewed", user_id, reviewed),
        Index("ix_error_book_user_kp", user_id, knowledge_point),
    )
