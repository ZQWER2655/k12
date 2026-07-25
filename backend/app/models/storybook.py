from sqlalchemy import Column, String, DateTime, ForeignKey, Text, Boolean, Index
from datetime import datetime
from app.db.database import Base

class Storybook(Base):
    __tablename__ = "storybooks"

    id = Column(String, primary_key=True, index=True)
    user_id = Column(String, ForeignKey("users.id"), nullable=False, index=True)
    title = Column(String, nullable=False, index=True)
    topic = Column(String, nullable=False, index=True)
    grade_level = Column(String, nullable=False, index=True)
    is_shared = Column(Boolean, default=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    __table_args__ = (
        Index("ix_storybooks_user_id_created_at", user_id, created_at.desc()),
    )

class StoryPage(Base):
    __tablename__ = "story_pages"

    id = Column(String, primary_key=True, index=True)
    storybook_id = Column(String, ForeignKey("storybooks.id"), nullable=False, index=True)
    page_number = Column(String, nullable=False, index=True)
    text = Column(Text, nullable=False)
    scene_description = Column(Text)
    image_url = Column(String)
    audio_url = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)

    __table_args__ = (
        Index("ix_story_pages_storybook_id_page_number", storybook_id, page_number),
    )