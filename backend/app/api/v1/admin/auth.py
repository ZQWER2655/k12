"""管理后台登录与账户信息。

管理员使用独立登录入口（与用户端隔离），登录成功后返回 JWT。前端将该 token
保存在独立的 localStorage key 下，从而使后台会话与用户端会话互不干扰。
"""
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import create_access_token, verify_password
from app.models.user import User

from .deps import require_admin

router = APIRouter(tags=["admin-auth"])


class AdminLoginRequest(BaseModel):
    username: str
    password: str


class AdminProfile(BaseModel):
    id: int
    username: str
    nickname: str | None = None
    email: str | None = None
    avatar: str | None = None
    role: str


class AdminLoginResponse(AdminProfile):
    access_token: str
    token_type: str = "bearer"


def _to_profile(user: User) -> dict:
    return {
        "id": user.id,
        "username": user.username,
        "nickname": getattr(user, "nickname", None),
        "email": getattr(user, "email", None),
        "avatar": getattr(user, "avatar", None),
        "role": getattr(user, "role", "student"),
    }


@router.post("/login", response_model=AdminLoginResponse)
async def admin_login(payload: AdminLoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == payload.username).first()
    if user is None or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="账号或密码错误",
        )
    if getattr(user, "role", None) != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="该账号无管理员权限",
        )
    access_token = create_access_token(data={"sub": user.id})
    return {**_to_profile(user), "access_token": access_token, "token_type": "bearer"}


@router.get("/me", response_model=AdminProfile)
async def admin_me(current_user: User = Depends(require_admin)):
    return _to_profile(current_user)
