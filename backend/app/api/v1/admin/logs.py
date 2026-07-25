"""日志中心接口。

检索 / 查看 / 清理由全局异常中间件写入的服务端错误日志。
"""
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.admin_log import AdminErrorLog

from .deps import require_admin

router = APIRouter(prefix="/logs", tags=["admin-logs"], dependencies=[Depends(require_admin)])


def _serialize(log: AdminErrorLog) -> dict:
    return {
        "id": log.id,
        "created_at": log.created_at.isoformat() if log.created_at else None,
        "user_id": log.user_id,
        "username": log.username,
        "method": log.method,
        "path": log.path,
        "status_code": log.status_code,
        "error_type": log.error_type,
        "summary": log.summary,
        "traceback": log.traceback,
    }


@router.get("")
async def list_logs(
    db: Session = Depends(get_db),
    q: Optional[str] = Query(None),
    status_code: Optional[int] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
):
    query = db.query(AdminErrorLog)
    if q:
        like = f"%{q}%"
        query = query.filter(or_(
            AdminErrorLog.path.ilike(like),
            AdminErrorLog.summary.ilike(like),
            AdminErrorLog.error_type.ilike(like),
            AdminErrorLog.username.ilike(like),
        ))
    if status_code is not None:
        query = query.filter(AdminErrorLog.status_code == status_code)

    total = query.count()
    items = (
        query.order_by(AdminErrorLog.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return {
        "items": [_serialize(x) for x in items],
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size,
    }


@router.get("/stats")
async def log_stats(db: Session = Depends(get_db)):
    total = db.query(AdminErrorLog).count()
    today = db.query(AdminErrorLog).filter(
        AdminErrorLog.created_at >= datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    ).count()
    return {"total": total, "today": today}


@router.get("/{log_id}")
async def get_log(log_id: int, db: Session = Depends(get_db)):
    log = db.query(AdminErrorLog).filter(AdminErrorLog.id == log_id).first()
    if log is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="日志不存在")
    return _serialize(log)


@router.delete("/{log_id}")
async def delete_log(log_id: int, db: Session = Depends(get_db)):
    log = db.query(AdminErrorLog).filter(AdminErrorLog.id == log_id).first()
    if log is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="日志不存在")
    db.delete(log)
    db.commit()
    return {"success": True}


@router.post("/clear")
async def clear_logs(db: Session = Depends(get_db)):
    deleted = db.query(AdminErrorLog).delete()
    db.commit()
    return {"success": True, "deleted": deleted}
