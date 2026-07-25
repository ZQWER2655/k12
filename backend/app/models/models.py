"""Canonical SQLAlchemy models.

For backend rebuild (联通元景 integration) we consolidate ALL models onto a
SINGLE declarative base (``app.db.database.Base``) so that ``init_database()``
creates every table with one metadata registry. Previously the project had
three separate ``declarative_base()`` instances (user.py / conversation.py /
knowledge_point.py on Base A, this file on Base B, and quiz.py on Base C) plus
duplicate table definitions, which caused import-time ``MapperConfigurationError``
(every route 404) or runtime PK/FK mismatches (500).

This module intentionally defines ONLY the tables that are not defined anywhere
else (CodingExercise / QuizQuestion / Achievement). User / Conversation /
Message / KnowledgePoint / LearningRecord / Quiz / Question / QuizResult /
UserProgress / Storybook live in their own modules and all share Base A.

Frontend contract note: conversations / messages use INTEGER primary keys
(the frontend ``ChatMessage.id`` / ``Conversation.id`` are ``number``), while
knowledge points / quizzes use STRING (uuid) primary keys (frontend ids are
``string``). All relationships here are one-directional (no ``back_populates``)
to avoid mapper-configuration errors with the canonical User model.
"""

from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    DateTime,
    ForeignKey,
    Boolean,
    JSON,
    Enum,
    Index,
)
from sqlalchemy.orm import relationship
from datetime import datetime

from app.db.database import Base


class Conversation(Base):
    __tablename__ = "conversations"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    title = Column(String(100), nullable=False, index=True)
    grade_level = Column(
        Enum("primary_low", "primary_high", "middle_school", "high_school"),
        nullable=False,
    )
    context = Column(JSON)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    __table_args__ = (
        Index("ix_conversations_user_id_updated_at", user_id, updated_at.desc()),
    )


class Message(Base):
    __tablename__ = "messages"

    id = Column(Integer, primary_key=True, autoincrement=True)
    conversation_id = Column(Integer, ForeignKey("conversations.id"), nullable=False, index=True)
    role = Column(Enum("user", "assistant", "system"), nullable=False, index=True)
    content = Column(Text, nullable=False)
    content_type = Column(Enum("text", "image", "code", "markdown"), default="text")
    msg_metadata = Column(JSON)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    __table_args__ = (
        Index("ix_messages_conversation_id_created_at", conversation_id, created_at.asc()),
    )


class CodingExercise(Base):
    __tablename__ = "coding_exercises"

    id = Column(Integer, primary_key=True, autoincrement=True)
    title = Column(String(100), nullable=False)
    grade_level = Column(
        Enum("primary_low", "primary_high", "middle_school", "high_school"),
        nullable=False,
    )
    difficulty = Column(Integer, default=1)
    description = Column(Text)
    starter_code = Column(Text)
    solution = Column(Text)
    test_cases = Column(JSON)
    hints = Column(JSON)
    category = Column(String(50))
    created_at = Column(DateTime, default=datetime.utcnow)

    __table_args__ = (
        Index("idx_coding_exercises_grade_level", "grade_level"),
        Index("idx_coding_exercises_category", "category"),
    )


class QuizQuestion(Base):
    __tablename__ = "quiz_questions"

    id = Column(Integer, primary_key=True, autoincrement=True)
    grade_level = Column(
        Enum("primary_low", "primary_high", "middle_school", "high_school"),
        nullable=False,
    )
    topic = Column(String(50))
    question_type = Column(Enum("choice", "fill", "drag", "judge"), nullable=False)
    question_text = Column(Text, nullable=False)
    options = Column(JSON)
    correct_answer = Column(String)
    explanation = Column(Text)
    difficulty = Column(Integer, default=1)
    created_at = Column(DateTime, default=datetime.utcnow)

    __table_args__ = (
        Index("idx_quiz_questions_grade_level", "grade_level"),
        Index("idx_quiz_questions_topic", "topic"),
        Index("idx_quiz_questions_type", "question_type"),
    )


class Achievement(Base):
    __tablename__ = "achievements"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    type = Column(String(50))
    name = Column(String(100))
    description = Column(Text)
    earned_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User")

    __table_args__ = (
        Index("idx_achievements_user_id", "user_id"),
        Index("idx_achievements_user_earned", "user_id", "earned_at"),
    )
