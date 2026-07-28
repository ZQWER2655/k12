from sqlalchemy import Column, String, Integer, Float, Text, Boolean, DateTime, ForeignKey, JSON, Enum, Index
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid
import json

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


# [题目入库] 公共知识点题目表：所有固定主题预生成的题目存放于此
class QuizQuestion(Base):
    __tablename__ = "quiz_questions"

    id = Column(Integer, primary_key=True, index=True)
    topic_id = Column(String, nullable=False, index=True)        # quiz_topics 的 id（连字符，如 ai-basics）
    grade_level = Column(String, nullable=False, index=True)     # primary_low/high/middle/high_school
    level = Column(Integer, nullable=False, index=True)          # 关卡号 1..N
    type = Column(String, default="choice")                     # choice/fill/bool/match
    question_text = Column(Text, nullable=False)                 # 来自 AI 的 content
    options = Column(JSON, nullable=False)                        # ["A...","B...","C...","D..."]
    answer = Column(String, nullable=False)                      # 来自 AI 的 correct_answer[0]，如 "A"
    explanation = Column(Text, nullable=True)                    # 来自 AI 的 explanation
    difficulty = Column(Integer, nullable=False)                 # 1..5
    source = Column(String, default="ai")                         # "ai" / "kb"
    is_public = Column(Boolean, default=True)
    order = Column(Integer, default=1)
    created_at = Column(DateTime, default=datetime.utcnow)

    def to_dict(self) -> dict:
        opts = self.options
        if isinstance(opts, str):
            try:
                opts = json.loads(opts)
            except Exception:
                opts = []
        if self.type == "match":
            ans = self.answer
            try:
                correct_answer = json.loads(ans) if isinstance(ans, str) else ans
            except Exception:
                correct_answer = []
        else:
            ans = self.answer
            correct_answer = [ans] if isinstance(ans, str) and len(ans) == 1 else (ans if isinstance(ans, list) else [str(ans)])
        return {
            "id": self.id,
            "type": self.type or "choice",
            "content": self.question_text,
            "options": opts if opts is not None else [],
            "correct_answer": correct_answer,
            "explanation": self.explanation or "",
            "difficulty": self.difficulty,
            "order": self.order or 1,
            "score": 10,
        }


# [题目入库] 「我的题库」题目表：用户导入题存放于此，与公共表严格分离
class UserQuizQuestion(Base):
    __tablename__ = "user_quiz_questions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    grade_level = Column(String, nullable=False, index=True)
    level = Column(Integer, nullable=False, index=True)
    type = Column(String, default="choice")
    question_text = Column(Text, nullable=False)
    options = Column(JSON, nullable=False)
    answer = Column(String, nullable=False)
    explanation = Column(Text, nullable=True)
    difficulty = Column(Integer, nullable=False)
    order = Column(Integer, default=1)
    created_at = Column(DateTime, default=datetime.utcnow)

    def to_dict(self) -> dict:
        opts = self.options
        if isinstance(opts, str):
            try:
                opts = json.loads(opts)
            except Exception:
                opts = []
        if self.type == "match":
            ans = self.answer
            try:
                correct_answer = json.loads(ans) if isinstance(ans, str) else ans
            except Exception:
                correct_answer = []
        else:
            ans = self.answer
            correct_answer = [ans] if isinstance(ans, str) and len(ans) == 1 else (ans if isinstance(ans, list) else [str(ans)])
        return {
            "id": self.id,
            "type": self.type or "choice",
            "content": self.question_text,
            "options": opts if opts is not None else [],
            "correct_answer": correct_answer,
            "explanation": self.explanation or "",
            "difficulty": self.difficulty,
            "order": self.order or 1,
            "score": 10,
        }
