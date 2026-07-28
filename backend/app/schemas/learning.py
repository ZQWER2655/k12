from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime

class PathNode(BaseModel):
    id: str
    title: str
    description: Optional[str]
    grade_level: str
    difficulty: int
    topic_layer: int
    subject_area: str
    content_type: str
    status: str
    stars: int = 0
    score: Optional[float] = None
    depth: Optional[int] = None
    prerequisites: Optional[List[str]] = None
    children: Optional[List[str]] = None
    is_target: Optional[bool] = False

class LearningPathResponse(BaseModel):
    path: List[PathNode]
    total_nodes: int
    completed_count: int
    available_count: Optional[int] = None
    progress_percentage: float
    grade_level: str
    grade_limit: Optional[int] = None
    target_topics: Optional[List[str]] = None

class ProgressResponse(BaseModel):
    total_nodes: int
    completed_count: int
    in_progress_count: int
    locked_count: int
    total_stars: int
    progress_percentage: float
    layer_progress: Dict[str, Dict[str, float]]
    recent_activity: List[Dict[str, Any]]

class RecommendationItem(BaseModel):
    id: str
    title: str
    description: Optional[str]
    grade_level: str
    difficulty: int
    topic_layer: int
    subject_area: str
    content_type: str
    reason: str
    score: Optional[float] = None
    type: Optional[str] = None

class RecommendationResponse(BaseModel):
    recommendations: List[RecommendationItem]

class CompleteRequest(BaseModel):
    knowledge_point_id: str
    score: Optional[float] = None
    duration: Optional[int] = None

class CustomPathRequest(BaseModel):
    target_topics: List[str]

class KnowledgeGraphNode(BaseModel):
    id: str
    title: str
    topic_layer: int
    difficulty: int
    subject_area: str
    grade_level: str

class KnowledgeGraphResponse(BaseModel):
    nodes: List[KnowledgeGraphNode]
    edges: List[Dict[str, str]]
    total_nodes: int
    total_edges: int
