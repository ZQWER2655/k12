"""Unified model package.

All models share ``app.db.database.Base`` (a single declarative base). Importing
this package guarantees every table is registered on that metadata so
``init_database()`` can create them all in one ``create_all`` call.
"""

from app.models.user import User
from app.models.models import (
    Conversation,
    Message,
    CodingExercise,
    QuizQuestion,
    Achievement,
)
from app.models.learning_record import LearningRecord
from app.models.knowledge_point import KnowledgePoint
from app.models.quiz import Quiz, Question, QuizResult, UserProgress
from app.models.storybook import Storybook, StoryPage

__all__ = [
    "User",
    "Conversation",
    "Message",
    "CodingExercise",
    "QuizQuestion",
    "Achievement",
    "LearningRecord",
    "KnowledgePoint",
    "Quiz",
    "Question",
    "QuizResult",
    "UserProgress",
    "Storybook",
    "StoryPage",
]
