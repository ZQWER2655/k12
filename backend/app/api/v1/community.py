"""社区模块路由：帖子列表 / 详情 / 发布 / 点赞 / 评论。

范式参照 ``learning.py`` / ``knowledge.py``：``db: Session = Depends(get_db)``，
需要登录的接口用 ``current_user: User = Depends(get_current_user)``。列表与详情
不要求登录（降低前端联调门槛），写操作要求登录。
"""

import asyncio
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.user import User
from app.models.community import CommunityPost, Comment, Like
from app.utils.time import utc_iso
from app.schemas.community import (
    PostCreate,
    PostResponse,
    CommentCreate,
    CommentResponse,
    TagGenerateRequest,
    TagGenerateResponse,
)
from app.api.v1.auth import get_current_user
from app.core.maas_client import yuanjing_client
from app.core.config import settings

router = APIRouter(prefix="/community", tags=["community"])


def _post_to_response(post: CommunityPost, liked_by_me: bool = False) -> PostResponse:
    author = post.author
    author_name = (author.nickname or author.username) if author else "匿名"
    excerpt = post.content if len(post.content) <= 100 else post.content[:100] + "…"
    return PostResponse(
        id=post.id,
        user_id=post.user_id,
        author_name=author_name,
        author_avatar=author.avatar if author else None,
        title=post.title,
        excerpt=excerpt,
        content=post.content,
        category=post.category,
        tags=post.tags or [],
        likes_count=post.likes_count,
        comments_count=post.comments_count,
        liked_by_me=liked_by_me,
        hot=post.likes_count >= 50,
        created_at=utc_iso(post.created_at),
    )


def _comment_to_response(comment: Comment) -> CommentResponse:
    author = comment.author
    author_name = (author.nickname or author.username) if author else "匿名"
    return CommentResponse(
        id=comment.id,
        user_id=comment.user_id,
        author_name=author_name,
        author_avatar=author.avatar if author else None,
        content=comment.content,
        likes_count=comment.likes_count,
        created_at=utc_iso(comment.created_at),
    )


@router.get("/posts", response_model=List[PostResponse])
async def list_posts(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    category: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    query = db.query(CommunityPost)
    if category:
        query = query.filter(CommunityPost.category == category)
    posts = query.order_by(CommunityPost.created_at.desc()).offset(skip).limit(limit).all()
    return [_post_to_response(p) for p in posts]


@router.get("/posts/{post_id}", response_model=PostResponse)
async def get_post(post_id: int, db: Session = Depends(get_db)):
    post = db.query(CommunityPost).filter(CommunityPost.id == post_id).first()
    if not post:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found")
    return _post_to_response(post)


@router.post("/posts", response_model=PostResponse, status_code=status.HTTP_201_CREATED)
async def create_post(
    body: PostCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    post = CommunityPost(
        user_id=current_user.id,
        title=body.title,
        content=body.content,
        category=body.category,
        tags=body.tags,
    )
    db.add(post)
    db.commit()
    db.refresh(post)
    return _post_to_response(post)


@router.post(
    "/posts/generate-tags",
    response_model=TagGenerateResponse,
    summary="AI 生成帖子标签（输入时自动调用，失败降级为空）",
)
async def generate_post_tags(body: TagGenerateRequest):
    """根据标题与正文调用 MaaS 生成 1~3 个用户友好的中文标签。
    失败（网络/超时/解析异常）时优雅降级为空数组，由前端引导手动填写。"""
    prompt = (
        "你是一个 K12 编程学习社区的标签生成助手。请根据下面帖子的标题和内容，"
        "生成最贴切的 1~3 个中文标签。\n"
        "要求：\n"
        "1. 标签要与内容真正相关，不要泛泛而谈；\n"
        "2. 每个标签 2~6 个汉字；\n"
        "3. 优先使用技术术语、学科名称、学习方法类词汇（如 Python学习、算法入门、调试技巧）；\n"
        "4. 如内容只适合 1 个标签就只返回 1 个，不要凑数；\n"
        "5. 每行一个标签，不要带 # 号，不要任何多余文字或序号。\n\n"
        f"标题：{body.title}\n"
        f"正文：{body.content[:300]}"
    )
    try:
        resp = await asyncio.wait_for(
            yuanjing_client.chat_completion(
                messages=[{"role": "user", "content": prompt}],
                model=settings.MAAS_MODEL,
                temperature=0.3,
                max_tokens=128,
            ),
            timeout=10,
        )
        raw = (resp.get("choices", [{}])[0].get("message", {}).get("content", "") or "")
        tags: List[str] = []
        for line in raw.splitlines():
            t = line.strip().lstrip("#").strip()
            t = t.strip("0123456789.、-) （）")
            if t:
                tags.append(t)
            if len(tags) >= 3:
                break
        seen = set()
        cleaned = []
        for t in tags:
            if 2 <= len(t) <= 6 and t not in seen:
                seen.add(t)
                cleaned.append(t)
        return TagGenerateResponse(tags=cleaned[:3])
    except Exception as e:  # noqa: BLE001
        # [P2] 降级：任何异常都返回空标签，绝不让发布流程卡死
        print(f"[community] AI 标签生成失败，降级为空：{e}")
        return TagGenerateResponse(tags=[])


@router.post("/posts/{post_id}/like", response_model=PostResponse)
async def toggle_like(
    post_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    post = db.query(CommunityPost).filter(CommunityPost.id == post_id).first()
    if not post:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found")
    existing = (
        db.query(Like)
        .filter(Like.user_id == current_user.id, Like.post_id == post_id)
        .first()
    )
    if existing:
        db.delete(existing)
        post.likes_count = max(0, post.likes_count - 1)
        now_liked = False
    else:
        db.add(Like(user_id=current_user.id, post_id=post_id))
        post.likes_count += 1
        now_liked = True
    db.commit()
    db.refresh(post)
    return _post_to_response(post, liked_by_me=now_liked)


@router.get("/posts/{post_id}/comments", response_model=List[CommentResponse])
async def list_comments(post_id: int, db: Session = Depends(get_db)):
    post = db.query(CommunityPost).filter(CommunityPost.id == post_id).first()
    if not post:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found")
    comments = (
        db.query(Comment)
        .filter(Comment.post_id == post_id)
        .order_by(Comment.created_at.asc())
        .all()
    )
    return [_comment_to_response(c) for c in comments]


@router.post("/posts/{post_id}/comments", response_model=CommentResponse)
async def add_comment(
    post_id: int,
    body: CommentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    post = db.query(CommunityPost).filter(CommunityPost.id == post_id).first()
    if not post:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found")
    comment = Comment(post_id=post_id, user_id=current_user.id, content=body.content)
    db.add(comment)
    post.comments_count += 1
    db.commit()
    db.refresh(comment)
    return _comment_to_response(comment)
