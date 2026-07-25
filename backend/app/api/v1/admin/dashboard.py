"""后台概览统计。"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.user import User
from app.models.models import Conversation, CodingExercise
from app.models.knowledge_point import KnowledgePoint
from app.models.quiz import Quiz
from app.models.storybook import Storybook
from app.models.community import CommunityPost
from app.models.error_book import ErrorBookItem
from app.models.admin_log import AdminErrorLog

from .deps import require_admin

router = APIRouter(prefix="/dashboard", tags=["admin-dashboard"], dependencies=[Depends(require_admin)])


@router.get("/stats")
async def dashboard_stats(db: Session = Depends(get_db)):
    def count(model):
        try:
            return db.query(model).count()
        except Exception:
            return 0

    return {
        "users": count(User),
        "conversations": count(Conversation),
        "knowledge_points": count(KnowledgePoint),
        "coding_exercises": count(CodingExercise),
        "quizzes": count(Quiz),
        "storybooks": count(Storybook),
        "community_posts": count(CommunityPost),
        "error_book_items": count(ErrorBookItem),
        "error_logs": count(AdminErrorLog),
    }
