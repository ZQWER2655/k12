from fastapi import APIRouter, Depends, HTTPException, Query
from typing import List, Optional
from app.services.animation_service import animation_service
from app.api.v1.auth import get_current_user
from app.models.user import User

router = APIRouter(prefix="/animation", tags=["animation"])


@router.get("/list")
async def get_animation_list(
    category: Optional[str] = Query(None, description="动画分类：algorithm / concept"),
    subcategory: Optional[str] = Query(None, description="子分类：sorting / searching / ai / fundamental"),
    current_user: Optional[User] = Depends(get_current_user)
):
    animations = animation_service.get_animation_list()
    
    if category:
        animations = [a for a in animations if a["category"] == category]
    
    if subcategory:
        animations = [a for a in animations if a["subcategory"] == subcategory]
    
    return {"animations": animations}


@router.get("/{animation_id}")
async def get_animation(
    animation_id: str,
    current_user: Optional[User] = Depends(get_current_user)
):
    animation = animation_service.get_animation_by_id(animation_id)
    return {"animation": animation}


@router.post("/{animation_id}/explain")
async def generate_explanation(
    animation_id: str,
    grade_level: Optional[str] = Query("middle_school", description="学段：primary_low / primary_high / middle_school / high_school"),
    current_user: Optional[User] = Depends(get_current_user)
):
    explanation = await animation_service.generate_explanation(animation_id, grade_level)
    return explanation


@router.get("/categories/list")
async def get_categories(
    current_user: Optional[User] = Depends(get_current_user)
):
    # Static animation categories. The frontend AnimationCategory component
    # expects { categories: Category[] } where Category = { id, name, icon,
    # subcategories: [{ id, name }] }. We preset the algorithm categories the
    # spec requires (排序 / 搜索 / 神经网络) plus the concept categories.
    categories = [
        {
            "id": "algorithm",
            "name": "算法可视化",
            "icon": "code",
            "subcategories": [
                {"id": "sorting", "name": "排序算法"},
                {"id": "searching", "name": "搜索算法"},
                {"id": "neural_network", "name": "神经网络"},
            ],
        },
        {
            "id": "concept",
            "name": "概念动画",
            "icon": "brain",
            "subcategories": [
                {"id": "ai", "name": "人工智能"},
                {"id": "fundamental", "name": "基础知识"},
                {"id": "data_structure", "name": "数据结构"},
            ],
        },
    ]
    return {"categories": categories}