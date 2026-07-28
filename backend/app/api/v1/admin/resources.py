"""通用资源 CRUD（基于 SQLAlchemy 列自省）。

所有业务资源共用同一套「分页 / 搜索 / 排序 / 增 / 改 / 删 / 详情」逻辑，避免为
每张表重复手写接口。各资源仅在下方 REGISTRY 中登记模型与少量差异化配置。

- 序列化：遍历模型列，datetime 转 ISO 字符串；可按 exclude_read 屏蔽敏感字段。
- 写入：仅接受真实存在的列；主键与 created_at/updated_at 默认只读；按列类型做值转换。
- 钩子：transform_write 可在写库前改写数据（如 users 的明文密码转哈希）。
"""
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date, datetime
from typing import Any, Callable, Optional

from fastapi import APIRouter, Body, Depends, HTTPException, Query, status
from sqlalchemy import String, Text, inspect, or_
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_password_hash
from app.models.user import User

# 业务模型
from app.models.models import Conversation, Message, CodingExercise, Achievement
from app.models.knowledge_point import KnowledgePoint
from app.models.teaching_material import TeachingMaterial
from app.models.quiz import Quiz, Question, QuizResult
from app.models.storybook import Storybook, StoryPage
from app.models.learning_record import LearningRecord
from app.models.error_book import ErrorBookItem
from app.models.community import CommunityPost, Comment, Like
from app.models.gamification import Task, ShopItem

from .deps import require_admin

router = APIRouter(dependencies=[Depends(require_admin)])


# ---------------------------------------------------------------------------
# 资源配置
# ---------------------------------------------------------------------------
def _hash_user_password(data: dict, is_create: bool) -> dict:
    """users 资源：明文 password → hashed_password。"""
    data = dict(data)
    pwd = data.pop("password", None)
    if pwd:
        data["hashed_password"] = get_password_hash(str(pwd))
    return data


@dataclass
class ResourceConfig:
    name: str
    label: str
    model: Any
    order_default: str = "id"
    order_desc: bool = True
    search_fields: Optional[list[str]] = None  # None => 自动取字符串列
    exclude_read: list[str] = field(default_factory=list)
    transform_write: Optional[Callable[[dict, bool], dict]] = None


REGISTRY: dict[str, ResourceConfig] = {}


def _register(cfg: ResourceConfig) -> None:
    REGISTRY[cfg.name] = cfg


_register(ResourceConfig("users", "用户管理", User, exclude_read=["hashed_password"],
                         transform_write=_hash_user_password))
_register(ResourceConfig("conversations", "对话记录", Conversation))
_register(ResourceConfig("messages", "对话消息", Message))
_register(ResourceConfig("knowledge_points", "知识点/课程", KnowledgePoint))
_register(ResourceConfig("teaching_materials", "教学材料", TeachingMaterial))
_register(ResourceConfig("coding_exercises", "编程练习", CodingExercise))
_register(ResourceConfig("quizzes", "闯关测验", Quiz))
_register(ResourceConfig("questions", "测验题目", Question))
_register(ResourceConfig("quiz_results", "测验成绩", QuizResult))
_register(ResourceConfig("storybooks", "AI 绘本", Storybook))
_register(ResourceConfig("story_pages", "绘本分页", StoryPage))
_register(ResourceConfig("learning_records", "学习记录", LearningRecord))
_register(ResourceConfig("error_book_items", "错题本", ErrorBookItem))
_register(ResourceConfig("community_posts", "社区帖子", CommunityPost))
_register(ResourceConfig("community_comments", "社区评论", Comment))
_register(ResourceConfig("community_likes", "社区点赞", Like))
_register(ResourceConfig("tasks", "游戏化任务", Task))
_register(ResourceConfig("shop_items", "积分商城", ShopItem))
_register(ResourceConfig("achievements", "成就", Achievement))


# ---------------------------------------------------------------------------
# 工具函数
# ---------------------------------------------------------------------------
def _get_cfg(resource: str) -> ResourceConfig:
    cfg = REGISTRY.get(resource)
    if cfg is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="资源不存在")
    return cfg


def _columns(model) -> dict[str, Any]:
    return {c.key: c for c in inspect(model).columns}


def _pk_name(model) -> str:
    pks = inspect(model).primary_key
    return pks[0].name if pks else "id"


def _string_columns(model) -> list[str]:
    cols = []
    for c in inspect(model).columns:
        if isinstance(c.type, (String, Text)):
            cols.append(c.key)
    return cols


def _serialize(obj, cfg: ResourceConfig) -> dict:
    result = {}
    for c in inspect(obj.__class__).columns:
        if c.key in cfg.exclude_read:
            continue
        val = getattr(obj, c.key, None)
        if isinstance(val, (datetime, date)):
            val = val.isoformat()
        result[c.key] = val
    return result


def _coerce(value: Any, column) -> Any:
    if value is None:
        return None
    try:
        py_type = column.type.python_type
    except (NotImplementedError, AttributeError):
        return value
    try:
        if py_type in (datetime,):
            if isinstance(value, datetime):
                return value
            s = str(value).replace("Z", "+00:00")
            return datetime.fromisoformat(s)
        if py_type in (date,):
            if isinstance(value, date):
                return value
            return date.fromisoformat(str(value)[:10])
        if py_type is bool:
            if isinstance(value, bool):
                return value
            return str(value).lower() in ("1", "true", "yes", "on")
        if py_type in (int,) and not isinstance(value, bool):
            return int(value)
        if py_type is float:
            return float(value)
    except (ValueError, TypeError):
        return value
    return value


def _apply_write(obj, data: dict, cfg: ResourceConfig, is_create: bool) -> None:
    cols = _columns(cfg.model)
    pk = _pk_name(cfg.model)
    readonly = {pk, "created_at", "updated_at"}
    payload = cfg.transform_write(data, is_create) if cfg.transform_write else dict(data)
    for key, value in payload.items():
        if key in readonly or key not in cols:
            continue
        setattr(obj, key, _coerce(value, cols[key]))


def _schema(cfg: ResourceConfig) -> dict:
    """返回资源的列元信息，供前端参考。"""
    fields = []
    pk = _pk_name(cfg.model)
    for c in inspect(cfg.model).columns:
        if c.key in cfg.exclude_read:
            continue
        try:
            type_name = c.type.python_type.__name__
        except (NotImplementedError, AttributeError):
            type_name = "str"
        fields.append({
            "name": c.key,
            "type": type_name,
            "nullable": bool(c.nullable),
            "primary_key": c.key == pk,
            "readonly": c.key in {pk, "created_at", "updated_at"},
        })
    return {"name": cfg.name, "label": cfg.label, "primary_key": pk, "fields": fields}


# ---------------------------------------------------------------------------
# 路由
# ---------------------------------------------------------------------------
@router.get("/resources")
async def list_resources():
    return [{"name": c.name, "label": c.label} for c in REGISTRY.values()]


@router.get("/resources/{resource}/schema")
async def get_schema(resource: str):
    return _schema(_get_cfg(resource))


@router.get("/resources/{resource}")
async def list_items(
    resource: str,
    db: Session = Depends(get_db),
    q: Optional[str] = Query(None, description="关键字搜索"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    sort: Optional[str] = Query(None),
    order: str = Query("desc", pattern="^(asc|desc)$"),
):
    cfg = _get_cfg(resource)
    cols = _columns(cfg.model)
    query = db.query(cfg.model)

    # 搜索
    if q:
        search_fields = cfg.search_fields or _string_columns(cfg.model)
        conds = [cols[f].ilike(f"%{q}%") for f in search_fields if f in cols]
        if conds:
            query = query.filter(or_(*conds))

    total = query.count()

    # 排序
    sort_col = sort if (sort and sort in cols) else cfg.order_default
    if sort_col not in cols:
        sort_col = _pk_name(cfg.model)
    is_desc = (order == "desc") if sort else cfg.order_desc
    if sort:
        is_desc = order == "desc"
    column = cols[sort_col]
    query = query.order_by(column.desc() if is_desc else column.asc())

    # 分页
    items = query.offset((page - 1) * page_size).limit(page_size).all()
    pages = (total + page_size - 1) // page_size

    return {
        "items": [_serialize(o, cfg) for o in items],
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": pages,
    }


@router.get("/resources/{resource}/{item_id}")
async def get_item(resource: str, item_id: str, db: Session = Depends(get_db)):
    cfg = _get_cfg(resource)
    pk = _pk_name(cfg.model)
    obj = db.query(cfg.model).filter(_columns(cfg.model)[pk] == item_id).first()
    if obj is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="记录不存在")
    return _serialize(obj, cfg)


@router.post("/resources/{resource}", status_code=status.HTTP_201_CREATED)
async def create_item(resource: str, data: dict = Body(...), db: Session = Depends(get_db)):
    cfg = _get_cfg(resource)
    obj = cfg.model()
    _apply_write(obj, data, cfg, is_create=True)
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return _serialize(obj, cfg)


@router.put("/resources/{resource}/{item_id}")
async def update_item(
    resource: str, item_id: str, data: dict = Body(...), db: Session = Depends(get_db)
):
    cfg = _get_cfg(resource)
    pk = _pk_name(cfg.model)
    obj = db.query(cfg.model).filter(_columns(cfg.model)[pk] == item_id).first()
    if obj is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="记录不存在")
    _apply_write(obj, data, cfg, is_create=False)
    db.commit()
    db.refresh(obj)
    return _serialize(obj, cfg)


@router.delete("/resources/{resource}/{item_id}")
async def delete_item(resource: str, item_id: str, db: Session = Depends(get_db)):
    cfg = _get_cfg(resource)
    pk = _pk_name(cfg.model)
    obj = db.query(cfg.model).filter(_columns(cfg.model)[pk] == item_id).first()
    if obj is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="记录不存在")
    db.delete(obj)
    db.commit()
    return {"success": True}
