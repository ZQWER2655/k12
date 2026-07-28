from sqlalchemy import Column, String, DateTime, Enum, Integer, ForeignKey, Text, JSON, Index
from datetime import datetime
from app.db.database import Base

class KnowledgePoint(Base):
    __tablename__ = "knowledge_points"

    id = Column(String, primary_key=True, index=True)
    title = Column(String, nullable=False, index=True)
    description = Column(Text)
    content = Column(Text, nullable=False)
    examples = Column(JSON)
    grade_level = Column(Enum("primary_low", "primary_high", "middle_school", "high_school"), nullable=False, index=True)
    difficulty = Column(Integer, default=1, index=True)
    topic_layer = Column(Integer, nullable=False, index=True)
    subject_area = Column(String, nullable=False, index=True)
    tags = Column(JSON)
    prerequisites = Column(JSON)
    parent_id = Column(String, ForeignKey("knowledge_points.id"), index=True)
    content_type = Column(Enum("concept", "algorithm", "practice", "project"), default="concept", index=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    __table_args__ = (
        Index("ix_knowledge_points_grade_level_subject", grade_level, subject_area),
    )