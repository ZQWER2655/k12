from fastapi import APIRouter, Depends, HTTPException, status, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import Optional, List, Dict, Any

from app.db.database import get_db
from app.models.knowledge_point import KnowledgePoint
from app.models.user import User
from app.schemas.knowledge import (
    KnowledgePointResponse,
    TopicListResponse,
    SearchRequest,
    SearchResponse,
    SearchResult,
    RecommendRequest,
    RecommendResponse,
)
from app.services.knowledge_base import (
    get_topics,
    get_knowledge_point,
    semantic_search,
    list_knowledge_points,
    count_knowledge_points,
    get_knowledge_by_topic,
    CHROMA_AVAILABLE,
)
from app.services.rag_service import get_recommendations
from app.api.v1.auth import get_current_user

router = APIRouter(prefix="/knowledge", tags=["knowledge"])


class TopicLayerResponse(BaseModel):
    id: int
    name: str
    description: str
    topics: List[Dict[str, Any]]


class TopicTreeResponse(BaseModel):
    layers: List[TopicLayerResponse]


@router.get("/topics", response_model=TopicTreeResponse)
async def get_topic_list(db: Session = Depends(get_db)):
    layers = get_topics(db)
    return {"layers": layers}


@router.get("/search", response_model=SearchResponse)
async def search_knowledge(
    query: str = Query(..., min_length=1, max_length=500),
    grade_level: Optional[str] = Query(None, pattern="^(primary_low|primary_high|middle_school|high_school)$"),
    topic_layer: Optional[int] = Query(None, ge=1, le=4),
    subject_area: Optional[str] = None,
    limit: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db)
):
    results = await semantic_search(
        query=query,
        grade_level=grade_level,
        topic_layer=topic_layer,
        subject_area=subject_area,
        n_results=limit
    )
    
    search_results = []
    for result in results:
        kp = get_knowledge_point(db, result["id"])
        search_results.append(SearchResult(
            id=result["id"],
            title=result["title"],
            description=kp.description if kp else None,
            content=result["content"],
            grade_level=result["grade_level"],
            difficulty=result["difficulty"],
            topic_layer=result["topic_layer"],
            subject_area=result["subject_area"],
            score=result["score"] if result["score"] else 0.0
        ))
    
    return {"results": search_results, "total": len(search_results), "available": CHROMA_AVAILABLE}


@router.get("/{kp_id}", response_model=KnowledgePointResponse)
async def get_knowledge_detail(kp_id: str, db: Session = Depends(get_db)):
    kp = get_knowledge_point(db, kp_id)
    if not kp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Knowledge point not found"
        )
    return kp


@router.post("/recommend", response_model=RecommendResponse)
async def recommend_knowledge(
    request: RecommendRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    recommendations = await get_recommendations(
        db=db,
        user_id=current_user.id,
        topic=request.topic,
        grade_level=current_user.grade_level,
        limit=request.limit
    )
    
    kp_responses = []
    for rec in recommendations:
        kp = get_knowledge_point(db, rec["id"])
        if kp:
            kp_responses.append(kp)
    
    return {"recommendations": kp_responses}


@router.get("/", response_model=List[KnowledgePointResponse])
async def list_all_knowledge(
    grade_level: Optional[str] = Query(None, pattern="^(primary_low|primary_high|middle_school|high_school)$"),
    topic_layer: Optional[int] = Query(None, ge=1, le=4),
    subject_area: Optional[str] = None,
    content_type: Optional[str] = Query(None, pattern="^(concept|algorithm|practice|project)$"),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db)
):
    points = list_knowledge_points(
        db=db,
        grade_level=grade_level,
        topic_layer=topic_layer,
        subject_area=subject_area,
        content_type=content_type,
        limit=limit,
        offset=offset
    )
    return points


@router.get("/topic/{topic_id}", response_model=List[KnowledgePointResponse])
async def get_knowledge_by_topic_id(
    topic_id: str,
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db)
):
    points = get_knowledge_by_topic(db, topic_id, limit)
    return points


@router.get("/stats", response_model=Dict[str, Any])
async def get_knowledge_stats(db: Session = Depends(get_db)):
    total = count_knowledge_points(db)
    
    stats = {
        "total": total,
        "by_layer": {},
        "by_grade": {},
    }
    
    for layer in range(1, 5):
        count = count_knowledge_points(db, topic_layer=layer)
        stats["by_layer"][layer] = count
    
    for grade in ["primary_low", "primary_high", "middle_school", "high_school"]:
        count = count_knowledge_points(db, grade_level=grade)
        stats["by_grade"][grade] = count
    
    return stats
