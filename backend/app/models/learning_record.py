from sqlalchemy import Column, String, DateTime, Enum, Integer, Float, ForeignKey, Index
from sqlalchemy.orm import relationship
from datetime import datetime
from app.db.database import Base


class LearningRecord(Base):
    __tablename__ = "learning_records"

    id = Column(String, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    knowledge_point_id = Column(String, ForeignKey("knowledge_points.id"), index=True)
    topic = Column(String, nullable=False, index=True)
    status = Column(Enum("not_started", "in_progress", "completed"), default="not_started", index=True)
    score = Column(Float)
    duration = Column(Integer)
    interaction_type = Column(Enum("dialogue", "quiz", "coding", "reading"), nullable=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # One-directional relationships (no back_populates) to avoid mapper
    # configuration errors against the canonical User / KnowledgePoint models.
    user = relationship("User")
    knowledge_point = relationship("KnowledgePoint")

    __table_args__ = (
        Index("ix_learning_records_user_id_topic", user_id, topic),
        Index("ix_learning_records_user_id_created_at", user_id, created_at.desc()),
    )
