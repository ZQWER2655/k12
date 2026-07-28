from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import (
    verify_password,
    get_password_hash,
    create_access_token,
    get_current_user,
)
from app.models.user import User
from app.utils.time import utc_iso
from app.schemas.schemas import (
    UserCreate,
    UserLogin,
    UserResponse,
    UserUpdate,
)

router = APIRouter(prefix="/auth", tags=["auth"])


class AuthResponse(UserResponse):
    access_token: str
    token_type: str


@router.post("/register", response_model=AuthResponse)
async def register(user_data: UserCreate, db: Session = Depends(get_db)):
    existing_user = db.query(User).filter(
        (User.username == user_data.username)
    ).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="该用户名已存在，请重新输入",
        )

    if user_data.email:
        existing_email = db.query(User).filter(
            User.email == user_data.email
        ).first()
        if existing_email:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="该邮箱已被注册",
            )

    hashed_password = get_password_hash(user_data.password)
    user = User(
        username=user_data.username,
        email=user_data.email,
        hashed_password=hashed_password,
        grade_level=user_data.grade_level,
        nickname=user_data.nickname,
        learning_style=user_data.learning_style or "visual",
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    access_token = create_access_token(data={"sub": user.id})

    return AuthResponse(
        id=user.id,
        username=user.username,
        email=user.email,
        grade_level=user.grade_level,
        avatar=user.avatar,
        nickname=user.nickname,
        learning_style=user.learning_style,
        total_score=user.total_score,
        streak_days=user.streak_days,
        created_at=utc_iso(user.created_at),
        updated_at=utc_iso(user.updated_at),
        access_token=access_token,
        token_type="bearer",
    )


@router.post("/login", response_model=AuthResponse)
async def login(user_data: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == user_data.username).first()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="用户名不存在，请先注册",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not verify_password(user_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="密码错误，请重新输入",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token = create_access_token(data={"sub": user.id})

    return AuthResponse(
        id=user.id,
        username=user.username,
        email=user.email,
        grade_level=user.grade_level,
        avatar=user.avatar,
        nickname=user.nickname,
        learning_style=user.learning_style,
        total_score=user.total_score,
        streak_days=user.streak_days,
        created_at=utc_iso(user.created_at),
        updated_at=utc_iso(user.updated_at),
        access_token=access_token,
        token_type="bearer",
    )


@router.get("/me", response_model=UserResponse)
async def get_current_user_info(current_user: User = Depends(get_current_user)):
    return current_user


@router.put("/profile", response_model=UserResponse)
async def update_profile(
    profile_data: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if profile_data.nickname is not None:
        current_user.nickname = profile_data.nickname
    if profile_data.grade_level is not None:
        current_user.grade_level = profile_data.grade_level
    if profile_data.avatar is not None:
        current_user.avatar = profile_data.avatar
    if profile_data.learning_style is not None:
        current_user.learning_style = profile_data.learning_style
    if profile_data.email is not None:
        existing_email = db.query(User).filter(
            User.email == profile_data.email
        ).first()
        if existing_email and existing_email.id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="该邮箱已被注册",
            )
        current_user.email = profile_data.email
    if profile_data.password is not None:
        current_user.hashed_password = get_password_hash(profile_data.password)

    db.commit()
    db.refresh(current_user)

    return current_user