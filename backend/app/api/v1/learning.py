from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import Optional, List
from datetime import datetime, timedelta
from app.utils.time import utc_iso, BEIJING_OFFSET

from app.db.database import get_db
from app.models.user import User
from app.models.quiz import UserProgress
from app.models.learning_record import LearningRecord
from app.models.knowledge_point import KnowledgePoint
from app.services.gamification_service import advance_task_progress
from app.schemas.learning import (
    LearningPathResponse,
    ProgressResponse,
    RecommendationResponse,
    CompleteRequest,
    CustomPathRequest,
    KnowledgeGraphResponse,
)
from app.services.learning_path import (
    generate_path,
    get_progress,
    get_recommendation,
    mark_complete,
    generate_custom_path,
    get_knowledge_graph_data,
)
from app.services.learning_analyzer import (
    analyze_user_pattern,
    identify_weak_points,
    generate_report,
)
from app.services.recommendation import (
    get_personalized_recommendations,
    recommend_next,
    recommend_review,
    recommend_challenge,
)
from app.api.v1.auth import get_current_user

router = APIRouter(prefix="/learning", tags=["learning"])


@router.get("/path", response_model=LearningPathResponse)
async def get_learning_path(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    path = await generate_path(db, current_user.id, current_user.grade_level)
    return path


@router.get("/progress", response_model=ProgressResponse)
async def get_learning_progress(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    progress = await get_progress(db, current_user.id, current_user.grade_level)
    return progress


@router.post("/complete")
async def complete_knowledge_point(
    request: CompleteRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    record = await mark_complete(
        db, 
        current_user.id, 
        request.knowledge_point_id, 
        request.score
    )
    
    stars = 0
    if record.score is not None:
        if record.score >= 90:
            stars = 3
        elif record.score >= 75:
            stars = 2
        elif record.score >= 60:
            stars = 1

    # [奖励统一] 将知识点学习获得的星星落账到 UserProgress.total_stars
    if stars > 0:
        star_prog = db.query(UserProgress).filter_by(user_id=current_user.id).first()
        if star_prog is None:
            star_prog = UserProgress(user_id=current_user.id)
            db.add(star_prog)
            db.flush()
            star_prog.total_stars = (star_prog.total_stars or 0) + stars
            db.commit()

        # [任务推进] 观看/掌握一个知识点 → 推进 d4(animation)/w2(learn) 进度（仅进度，发奖在领取时）
        advance_task_progress(db, current_user.id, "animation")
        advance_task_progress(db, current_user.id, "learn")

        return {
        "success": True,
        "message": "知识点已标记完成",
        "record": {
            "id": record.id,
            "knowledge_point_id": record.knowledge_point_id,
            "status": record.status,
            "score": record.score,
            "stars": stars,
            "updated_at": record.updated_at
        }
    }


@router.get("/recommend", response_model=RecommendationResponse)
async def get_next_recommendations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    recommendations = await get_recommendation(db, current_user.id, current_user.grade_level)
    return {"recommendations": recommendations}


@router.post("/custom-path", response_model=LearningPathResponse)
async def create_custom_path(
    request: CustomPathRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    path = await generate_custom_path(db, current_user.id, current_user.grade_level, request.target_topics)
    return path


@router.get("/profile")
async def get_learning_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    profile = await analyze_user_pattern(db, current_user.id)
    weak_points = await identify_weak_points(db, current_user.id)
    
    return {
        "profile": profile,
        "weak_points": weak_points,
    }


@router.get("/report")
async def get_learning_report(
    period: str = Query("week", enum=["week", "month"]),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    report = await generate_report(db, current_user.id, period)
    return report


@router.get("/records")
async def get_learning_records(
    keyword: Optional[str] = Query(None, description="按主题关键词模糊检索"),
    interaction_type: Optional[str] = Query(None, enum=["dialogue", "quiz", "coding", "reading"]),
    status: Optional[str] = Query(None, enum=["not_started", "in_progress", "completed"]),
    start_date: Optional[str] = Query(None, description="YYYY-MM-DD"),
    end_date: Optional[str] = Query(None, description="YYYY-MM-DD"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """学习记录列表，支持关键词检索与多条件筛选、分页。"""
    q = db.query(LearningRecord).filter(LearningRecord.user_id == current_user.id)
    if keyword:
        q = q.filter(LearningRecord.topic.like(f"%{keyword}%"))
    if interaction_type:
        q = q.filter(LearningRecord.interaction_type == interaction_type)
    if status:
        q = q.filter(LearningRecord.status == status)
    if start_date:
        try:
            q = q.filter(LearningRecord.created_at >= datetime.strptime(start_date, "%Y-%m-%d") - BEIJING_OFFSET)
        except ValueError:
            pass
    if end_date:
        try:
            q = q.filter(LearningRecord.created_at < datetime.strptime(end_date, "%Y-%m-%d") + timedelta(days=1) - BEIJING_OFFSET)
        except ValueError:
            pass

    total = q.count()
    items = (
        q.order_by(LearningRecord.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "items": [_record_to_dict(r, db) for r in items],
    }


def _record_to_dict(r: LearningRecord, db: Session) -> dict:
    kp_title = None
    if r.knowledge_point_id:
        kp = db.query(KnowledgePoint).filter(KnowledgePoint.id == r.knowledge_point_id).first()
        if kp is not None:
            kp_title = getattr(kp, "title", None) or getattr(kp, "name", None)
    return {
        "id": r.id,
        "topic": r.topic,
        "knowledge_point_id": r.knowledge_point_id,
        "knowledge_point_title": kp_title,
        "status": r.status,
        "score": r.score,
        "duration": r.duration,
        "interaction_type": r.interaction_type,
        "created_at": utc_iso(r.created_at),
    }


@router.get("/recommendation")
async def get_personalized_recommendation(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    recommendations = await get_personalized_recommendations(db, current_user.id, current_user.grade_level)
    return recommendations


@router.get("/graph", response_model=KnowledgeGraphResponse)
async def get_knowledge_graph(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    graph = await get_knowledge_graph_data(db, current_user.grade_level)
    return graph


@router.post("/recommend/next")
async def recommend_next_knowledge(
    count: int = Query(5, ge=1, le=20),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    recommendations = await recommend_next(db, current_user.id, current_user.grade_level)
    return {"recommendations": recommendations[:count]}


@router.post("/recommend/review")
async def recommend_review_knowledge(
    count: int = Query(5, ge=1, le=20),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    recommendations = await recommend_review(db, current_user.id)
    return {"recommendations": recommendations[:count]}


@router.post("/recommend/challenge")
async def recommend_challenge_knowledge(
    count: int = Query(3, ge=1, le=10),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    recommendations = await recommend_challenge(db, current_user.id, current_user.grade_level)
    return {"recommendations": recommendations[:count]}
