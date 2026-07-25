from sqlalchemy import Column, String, Integer, Float, Text, Boolean, DateTime, ForeignKey, JSON, Enum, Index
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid

from app.db.database import Base


class Quiz(Base):
    __tablename__ = "quizzes"

    id = Column(String, primary_key=True, index=True, default=lambda: str(uuid.uuid4()))
    title = Column(String, nullable=False, index=True)
    topic = Column(String, nullable=False, index=True)
    grade_level = Column(String, nullable=False, index=True)
    difficulty = Column(Integer, default=1, index=True)
    level = Column(Integer, default=1, index=True)
    questions_count = Column(Integer, default=5)
    time_limit = Column(Integer, default=300)
    is_active = Column(Boolean, default=True, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    questions = relationship("Question", back_populates="quiz", cascade="all, delete-orphan", lazy="selectin")
    results = relationship("QuizResult", back_populates="quiz", lazy="dynamic")

    __table_args__ = (
        Index("ix_quizzes_topic_grade_level", topic, grade_level),
        Index("ix_quizzes_is_active_difficulty", is_active, difficulty),
    )


class Question(Base):
    __tablename__ = "questions"

    id = Column(String, primary_key=True, index=True, default=lambda: str(uuid.uuid4()))
    quiz_id = Column(String, ForeignKey("quizzes.id"), index=True)
    type = Column(Enum("choice", "fill", "match", "bool"), nullable=False, index=True)
    content = Column(Text, nullable=False)
    options = Column(JSON, nullable=True)
    correct_answer = Column(JSON, nullable=False)
    explanation = Column(Text, nullable=True)
    score = Column(Integer, default=10)
    order = Column(Integer, default=1)
    created_at = Column(DateTime, default=datetime.utcnow)

    quiz = relationship("Quiz", back_populates="questions")

    __table_args__ = (
        Index("ix_questions_quiz_id_order", quiz_id, order),
    )


class QuizResult(Base):
    __tablename__ = "quiz_results"

    id = Column(String, primary_key=True, index=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, ForeignKey("users.id"), nullable=False, index=True)
    quiz_id = Column(String, ForeignKey("quizzes.id"), index=True)
    score = Column(Integer, default=0)
    total_score = Column(Integer, default=0)
    stars = Column(Integer, default=0)
    correct_count = Column(Integer, default=0)
    total_count = Column(Integer, default=0)
    combo = Column(Integer, default=0)
    max_combo = Column(Integer, default=0)
    time_used = Column(Integer, default=0)
    answers = Column(JSON, nullable=True)
    is_passed = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    quiz = relationship("Quiz", back_populates="results")

    __table_args__ = (
        Index("ix_quiz_results_user_id_created_at", user_id, created_at.desc()),
        Index("ix_quiz_results_quiz_id_user_id", quiz_id, user_id),
    )


class UserProgress(Base):
    __tablename__ = "user_progress"

    id = Column(String, primary_key=True, index=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, ForeignKey("users.id"), nullable=False, unique=True, index=True)
    total_points = Column(Integer, default=0)
    total_stars = Column(Integer, default=0)
    total_quizzes = Column(Integer, default=0)
    total_correct = Column(Integer, default=0)
    total_answered = Column(Integer, default=0)
    max_combo = Column(Integer, default=0)
    completed_topics = Column(JSON, default=list)
    unlocked_topics = Column(JSON, default=list)
    unlocked_levels = Column(JSON, default=dict)
    daily_streak = Column(Integer, default=0)
    last_active_date = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
