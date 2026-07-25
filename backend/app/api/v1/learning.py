from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import Optional

from app.db.database import get_db
from app.models.user import User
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
