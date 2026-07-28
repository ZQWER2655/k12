"""错题本 API"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional, List
from datetime import datetime
from app.utils.time import beijing_str
from pydantic import BaseModel
import logging

from app.db.database import get_db
from app.models.user import User
from app.models.error_book import ErrorBookItem
from app.api.v1.auth import get_current_user
from app.services import error_book_service

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/error-book", tags=["error-book"])


# ============ Schemas ============

class ErrorItemCreate(BaseModel):
    question_content: str
    user_answer: Optional[str] = None
    correct_answer: Optional[str] = None
    knowledge_point: Optional[str] = None
    error_type: Optional[str] = None
    source: Optional[str] = None
    notes: Optional[str] = None


class ErrorItemResponse(BaseModel):
    id: str
    question_content: str
    user_answer: Optional[str]
    correct_answer: Optional[str]
    knowledge_point: Optional[str]
    error_type: Optional[str]
    source: Optional[str]
    notes: Optional[str]
    reviewed: bool
    review_count: int
    last_reviewed_at: Optional[str]
    created_at: str

    class Config:
        from_attributes = True


class ErrorStatsResponse(BaseModel):
    total: int
    unreviewed: int
    reviewed: int
    by_knowledge_point: dict
    by_error_type: dict
    by_source: dict


class ReviewGenerateResponse(BaseModel):
    practice_items: List[dict]
    total: int


# ============ 端点 ============

@router.get("/", response_model=List[ErrorItemResponse])
async def list_errors(
    reviewed: Optional[bool] = Query(None),
    knowledge_point: Optional[str] = Query(None),
    source: Optional[str] = Query(None),
    keyword: Optional[str] = Query(None),
    limit: int = Query(50, le=200),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """获取错题列表，支持按状态/知识点/来源/关键词筛选"""
    q = db.query(ErrorBookItem).filter(ErrorBookItem.user_id == current_user.id)
    if reviewed is not None:
        q = q.filter(ErrorBookItem.reviewed == reviewed)
    if knowledge_point:
        q = q.filter(ErrorBookItem.knowledge_point == knowledge_point)
    if source:
        q = q.filter(ErrorBookItem.source == source)
    if keyword:
        q = q.filter(ErrorBookItem.question_content.like(f"%{keyword}%"))
    items = q.order_by(ErrorBookItem.created_at.desc()).limit(limit).all()
    return [_to_response(i) for i in items]


@router.post("/", response_model=ErrorItemResponse)
async def add_error(
    item: ErrorItemCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """添加错题"""
    db_item = ErrorBookItem(
        user_id=current_user.id,
        question_content=item.question_content,
        user_answer=item.user_answer,
        correct_answer=item.correct_answer,
        knowledge_point=item.knowledge_point,
        error_type=item.error_type or "unknown",
        source=item.source or "manual",
        notes=item.notes,
    )
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    logger.info(f"错题已添加: user={current_user.id}, kp={item.knowledge_point}")
    return _to_response(db_item)


@router.delete("/{item_id}")
async def delete_error(
    item_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """删除错题"""
    item = db.query(ErrorBookItem).filter(
        ErrorBookItem.id == item_id,
        ErrorBookItem.user_id == current_user.id,
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="错题不存在")
    db.delete(item)
    db.commit()
    return {"success": True}


@router.put("/{item_id}/review", response_model=ErrorItemResponse)
async def mark_reviewed(
    item_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """标记错题为已复习"""
    item = db.query(ErrorBookItem).filter(
        ErrorBookItem.id == item_id,
        ErrorBookItem.user_id == current_user.id,
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="错题不存在")
    item.reviewed = True
    item.review_count += 1
    item.last_reviewed_at = datetime.utcnow()
    db.commit()
    db.refresh(item)
    return _to_response(item)


@router.get("/stats", response_model=ErrorStatsResponse)
async def get_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """获取错题统计"""
    items = db.query(ErrorBookItem).filter(ErrorBookItem.user_id == current_user.id).all()
    by_kp: dict = {}
    by_type: dict = {}
    by_source: dict = {}
    for it in items:
        kp = it.knowledge_point or "未分类"
        by_kp[kp] = by_kp.get(kp, 0) + 1
        et = it.error_type or "unknown"
        by_type[et] = by_type.get(et, 0) + 1
        src = it.source or "manual"
        by_source[src] = by_source.get(src, 0) + 1
    return ErrorStatsResponse(
        total=len(items),
        unreviewed=sum(1 for i in items if not i.reviewed),
        reviewed=sum(1 for i in items if i.reviewed),
        by_knowledge_point=by_kp,
        by_error_type=by_type,
        by_source=by_source,
    )


@router.post("/review/generate", response_model=ReviewGenerateResponse)
async def generate_review_practice(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    limit: int = Query(5, le=20),
):
    """根据错题生成专项练习（取未复习的错题，返回相似练习建议）"""
    items = db.query(ErrorBookItem).filter(
        ErrorBookItem.user_id == current_user.id,
        ErrorBookItem.reviewed == False,
    ).order_by(ErrorBookItem.created_at.desc()).limit(limit).all()

    practice_items = []
    for item in items:
        practice_items.append({
            "id": item.id,
            "question": item.question_content,
            "knowledge_point": item.knowledge_point,
            "error_type": item.error_type,
            "hint": f"这道题涉及「{item.knowledge_point or '通用'}」，上次你的答案是：{item.user_answer or '未作答'}。请重新思考正确答案。",
            "correct_answer": item.correct_answer,
        })
    return ReviewGenerateResponse(practice_items=practice_items, total=len(practice_items))


@router.post("/daily-practice")
async def get_daily_practice(
    per_kp: int = Query(2, ge=1, le=5),
    max_kp: int = Query(3, ge=1, le=6),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """根据错题本生成"每日练习"：围绕未复习错题的知识点，结合知识库，
    用 AI 生成相关类似题目（而非简单重做原题）。"""
    return await error_book_service.generate_daily_practice(
        db, current_user, per_kp=per_kp, max_kp=max_kp
    )


@router.get("/weekly-plan")
async def get_weekly_plan(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """根据错题本薄弱点，AI 生成个性化一周学习计划（含薄弱点分析）。"""
    return await error_book_service.generate_weekly_plan(db, current_user)


@router.get("/analysis")
async def get_error_analysis(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """错题本薄弱点聚合分析（知识点频次/错误类型/待复习），供学情报告使用。"""
    return error_book_service.get_weak_points(db, current_user.id)


def _to_response(item: ErrorBookItem) -> ErrorItemResponse:
    return ErrorItemResponse(
        id=item.id,
        question_content=item.question_content,
        user_answer=item.user_answer,
        correct_answer=item.correct_answer,
        knowledge_point=item.knowledge_point,
        error_type=item.error_type,
        source=item.source,
        notes=item.notes,
        reviewed=item.reviewed,
        review_count=item.review_count,
        last_reviewed_at=beijing_str(item.last_reviewed_at, "%Y-%m-%d %H:%M"),
        created_at=beijing_str(item.created_at, "%Y-%m-%d %H:%M"),
    )
