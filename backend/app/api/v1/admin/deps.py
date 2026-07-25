"""管理后台鉴权依赖。

复用既有 JWT 体系（app.core.security.get_current_user），在其之上校验
`role == 'admin'`。未登录 → 401；已登录但非管理员 → 403。
"""
from fastapi import Depends, HTTPException, status

from app.core.security import get_current_user
from app.models.user import User


async def require_admin(current_user: User = Depends(get_current_user)) -> User:
    if getattr(current_user, "role", None) != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="需要管理员权限",
        )
    return current_user
