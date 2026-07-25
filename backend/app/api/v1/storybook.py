from fastapi import APIRouter, Depends, HTTPException, Query
from typing import List, Optional
from pydantic import BaseModel
from sqlalchemy.orm import Session
import uuid

from app.db.database import get_db
from app.models.storybook import Storybook, StoryPage
from app.models.user import User
from app.services.story_generator import story_generator
from app.api.v1.auth import get_current_user

router = APIRouter(prefix="/storybook", tags=["storybook"])


class GenerateRequest(BaseModel):
    topic: str
    grade_level: Optional[str] = "primary_low"
    num_pages: Optional[int] = 8


class TTSRequest(BaseModel):
    page_numbers: Optional[List[int]] = None


def _serialize_page(p: StoryPage) -> dict:
    return {
        "page": p.page_number,
        "text": p.text,
        "audio_url": p.audio_url,
        "image_url": p.image_url,
        "scene_description": p.scene_description,
    }


def _serialize_storybook(sb: Storybook, pages: List[StoryPage]) -> dict:
    return {
        "id": sb.id,
        "title": sb.title,
        "topic": sb.topic,
        "grade_level": sb.grade_level,
        "is_shared": sb.is_shared,
        "created_at": sb.created_at.isoformat() if sb.created_at else None,
        "pages": [_serialize_page(p) for p in pages],
    }


@router.post("/generate")
async def generate_storybook(
    request: GenerateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # [④] 真实调用 MaaS 生成绘本并落库 storybooks / story_pages
    story = await story_generator.generate_story(
        topic=request.topic,
        grade_level=request.grade_level,
        num_pages=request.num_pages or 8,
    )
    sb_id = str(uuid.uuid4())
    sb = Storybook(
        id=sb_id,
        user_id=str(current_user.id),
        title=story["title"],
        topic=request.topic,
        grade_level=request.grade_level,
    )
    db.add(sb)
    db.flush()
    for i, page in enumerate(story["pages"]):
        db.add(
            StoryPage(
                id=str(uuid.uuid4()),
                storybook_id=sb_id,
                page_number=str(i + 1),
                text=page["text"],
                scene_description=page.get("scene_description"),
                image_url=page.get("image_url"),
            )
        )
    db.commit()

    pages = (
        db.query(StoryPage)
        .filter(StoryPage.storybook_id == sb_id)
        .order_by(StoryPage.page_number)
        .all()
    )
    return {"success": True, "storybook": _serialize_storybook(sb, pages)}


@router.get("/list")
async def get_storybook_list(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    page: int = Query(1, ge=1),
    size: int = Query(10, ge=1, le=50),
):
    # [①] 真实分页查询当前用户的绘本列表
    query = db.query(Storybook).filter(Storybook.user_id == str(current_user.id))
    total = query.count()
    items = (
        query.order_by(Storybook.created_at.desc())
        .offset((page - 1) * size)
        .limit(size)
        .all()
    )
    storybooks = [
        {
            "id": s.id,
            "title": s.title,
            "topic": s.topic,
            "grade_level": s.grade_level,
            "is_shared": s.is_shared,
            "created_at": s.created_at.isoformat() if s.created_at else None,
        }
        for s in items
    ]
    return {
        "success": True,
        "storybooks": storybooks,
        "total": total,
        "page": page,
        "size": size,
    }


@router.get("/{story_id}")
async def get_storybook(
    story_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # [②] 真实读取绘本详情与分页内容
    sb = db.query(Storybook).filter(Storybook.id == story_id).first()
    if not sb:
        raise HTTPException(status_code=404, detail="绘本不存在")
    pages = (
        db.query(StoryPage)
        .filter(StoryPage.storybook_id == story_id)
        .order_by(StoryPage.page_number)
        .all()
    )
    return {"success": True, "storybook": _serialize_storybook(sb, pages)}


@router.post("/{story_id}/tts")
async def generate_tts(
    story_id: str,
    request: TTSRequest = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # [③] 真实读取绘本并为指定页生成语音（持久化 audio_url）
    sb = db.query(Storybook).filter(Storybook.id == story_id).first()
    if not sb:
        raise HTTPException(status_code=404, detail="绘本不存在")
    pages = (
        db.query(StoryPage)
        .filter(StoryPage.storybook_id == story_id)
        .order_by(StoryPage.page_number)
        .all()
    )
    page_numbers = (
        request.page_numbers
        if request
        else [int(p.page_number) for p in pages]
    )
    for p in pages:
        if int(p.page_number) in page_numbers:
            p.audio_url = await story_generator.generate_tts(p.text)
            db.add(p)
    db.commit()
    refreshed = (
        db.query(StoryPage)
        .filter(StoryPage.storybook_id == story_id)
        .order_by(StoryPage.page_number)
        .all()
    )
    return {"success": True, "storybook": _serialize_storybook(sb, refreshed)}
