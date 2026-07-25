"""社区模块 Pydantic Schema。

沿用 ``user.py`` 风格：``class Config: from_attributes = True``。响应里的
``author_name`` / ``excerpt`` / ``liked_by_me`` 是路由里计算后显式传入的，不依赖
ORM 属性，所以路由统一用 ``PostResponse(**kwargs)`` 构造。
"""

from typing import Optional
from datetime import datetime
from pydantic import BaseModel, Field


class PostCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    content: str = Field(..., min_length=1)
    category: str = Field("share", pattern="^(share|question|showcase)$")
    tags: list[str] = []


class CommentCreate(BaseModel):
    content: str = Field(..., min_length=1)


class CommentResponse(BaseModel):
    id: int
    user_id: int
    author_name: str
    author_avatar: Optional[str] = None
    content: str
    likes_count: int
    created_at: datetime

    class Config:
        from_attributes = True


class PostResponse(BaseModel):
    id: int
    user_id: int
    author_name: str
    author_avatar: Optional[str] = None
    title: str
    excerpt: str
    content: str
    category: str
    tags: list[str]
    likes_count: int
    comments_count: int
    liked_by_me: bool = False
    hot: bool = False
    created_at: datetime

    class Config:
        from_attributes = True


class TagGenerateRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    content: str = Field(..., min_length=1)


class TagGenerateResponse(BaseModel):
    tags: list[str]
