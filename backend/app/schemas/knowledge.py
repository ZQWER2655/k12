from pydantic import BaseModel, Field
from typing import Optional, List, Dict
from datetime import datetime

class KnowledgePointCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    content: str = Field(..., min_length=10)
    examples: Optional[List[str]] = None
    grade_level: str = Field(..., pattern="^(primary_low|primary_high|middle_school|high_school)$")
    difficulty: int = Field(1, ge=1, le=5)
    topic_layer: int = Field(..., ge=1, le=4)
    subject_area: str = Field(..., min_length=1, max_length=100)
    tags: Optional[List[str]] = None
    prerequisites: Optional[List[str]] = None
    parent_id: Optional[str] = None
    content_type: str = Field("concept", pattern="^(concept|algorithm|practice|project)$")

class KnowledgePointResponse(BaseModel):
    id: str
    title: str
    description: Optional[str]
    content: str
    examples: Optional[List[str]]
    grade_level: str
    difficulty: int
    topic_layer: int
    subject_area: str
    tags: Optional[List[str]]
    prerequisites: Optional[List[str]]
    parent_id: Optional[str]
    content_type: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class TopicInfo(BaseModel):
    id: str
    name: str
    layer: int
    description: str
    count: int

class TopicListResponse(BaseModel):
    topics: List[TopicInfo]

class SearchRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=500)
    grade_level: Optional[str] = None
    topic_layer: Optional[int] = None
    subject_area: Optional[str] = None
    limit: int = Field(10, ge=1, le=50)

class SearchResult(BaseModel):
    id: str
    title: str
    description: Optional[str]
    content: str
    grade_level: str
    difficulty: int
    topic_layer: int
    subject_area: str
    score: float

class SearchResponse(BaseModel):
    results: List[SearchResult]
    total: int
    available: bool = True

class RecommendRequest(BaseModel):
    user_id: str
    topic: Optional[str] = None
    limit: int = Field(5, ge=1, le=20)

class RecommendResponse(BaseModel):
    recommendations: List[KnowledgePointResponse]