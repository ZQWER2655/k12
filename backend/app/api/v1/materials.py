"""教学材料 API（赛题②多模态教学）。

提供学生端按学段浏览 / 检索 / 推荐教学材料（视频 / Word / PPT / 文章 / 外链）。
数据来源：后台上传或外部链接（admin CRUD 管理，见 admin/resources 注册的 teaching_materials）。
"""
from typing import Optional, List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.teaching_material import TeachingMaterial
from app.models.user import User
from app.api.v1.auth import get_current_user

router = APIRouter(prefix="/materials", tags=["materials"])

_GRADE_PATTERN = "^(primary_low|primary_high|middle_school|high_school)$"
_GRADE_ORDER = ["primary_low", "primary_high", "middle_school", "high_school"]


class MaterialItem(BaseModel):
    id: str
    title: str
    description: Optional[str] = None
    material_type: str
    url: str
    thumbnail_url: Optional[str] = None
    grade_level: str
    subject_area: str
    knowledge_point_id: Optional[str] = None
    source: str
    duration: Optional[int] = None

    class Config:
        from_attributes = True


class MaterialListResponse(BaseModel):
    total: int
    items: List[MaterialItem]


def _serialize(m: TeachingMaterial) -> MaterialItem:
    return MaterialItem.model_validate(m)


@router.get("", response_model=MaterialListResponse)
async def list_materials(
    grade_level: Optional[str] = Query(None, pattern=_GRADE_PATTERN),
    material_type: Optional[str] = Query(None),
    subject_area: Optional[str] = None,
    knowledge_point_id: Optional[str] = None,
    q: Optional[str] = Query(None, max_length=200),
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    """列出教学材料，支持按学段 / 类型 / 学科 / 知识点 / 关键词过滤。"""
    query = db.query(TeachingMaterial)
    if grade_level:
        query = query.filter(TeachingMaterial.grade_level == grade_level)
    if material_type:
        query = query.filter(TeachingMaterial.material_type == material_type)
    if subject_area:
        query = query.filter(TeachingMaterial.subject_area == subject_area)
    if knowledge_point_id:
        query = query.filter(TeachingMaterial.knowledge_point_id == knowledge_point_id)
    if q:
        like = f"%{q}%"
        query = query.filter(
            or_(TeachingMaterial.title.like(like), TeachingMaterial.description.like(like))
        )
    total = query.count()
    items = (
        query.order_by(TeachingMaterial.created_at.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )
    return {"total": total, "items": [_serialize(m) for m in items]}


@router.get("/recommend", response_model=MaterialListResponse)
async def recommend_materials(
    material_type: Optional[str] = Query(None),
    limit: int = Query(8, ge=1, le=30),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """按当前学生学段推荐教学材料（学段自适应）。

    优先返回本学段材料；不足时用相邻较低学段补齐，保证有内容可看。
    """
    grade = current_user.grade_level or "primary_low"
    idx = _GRADE_ORDER.index(grade) if grade in _GRADE_ORDER else 0
    # 学段自适应：本学段 + 更低学段（可复习），高学段内容不下放给低龄学生
    allowed = _GRADE_ORDER[: idx + 1]

    query = db.query(TeachingMaterial).filter(TeachingMaterial.grade_level.in_(allowed))
    if material_type:
        query = query.filter(TeachingMaterial.material_type == material_type)

    items = query.all()
    # 本学段优先排序
    items.sort(
        key=lambda m: (
            0 if m.grade_level == grade else 1,
            -(m.created_at.timestamp() if m.created_at else 0),
        )
    )
    items = items[:limit]
    return {"total": len(items), "items": [_serialize(m) for m in items]}


@router.get("/{material_id}", response_model=MaterialItem)
async def get_material(material_id: str, db: Session = Depends(get_db)):
    m = db.query(TeachingMaterial).filter(TeachingMaterial.id == material_id).first()
    if not m:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="教学材料不存在")
    return _serialize(m)
