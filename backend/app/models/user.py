from sqlalchemy import Column, String, DateTime, Enum, JSON, Integer
from datetime import datetime
from app.db.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, autoincrement=True)
    username = Column(String, unique=True, index=True, nullable=False)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String, nullable=False)
    avatar = Column(String)
    nickname = Column(String(50))
    role = Column(Enum("student", "teacher", "admin"), default="student")
    grade_level = Column(Enum("primary_low", "primary_high", "middle_school", "high_school"), nullable=False)
    learning_style = Column(Enum("visual", "auditory", "kinesthetic", "reading"), default="visual")
    total_score = Column(Integer, default=0)
    # [每周积分榜修复] 本周赚取积分：仅加积分时增长，兑换不影响；每周一惰性重置
    weekly_score = Column(Integer, default=0)
    weekly_reset_at = Column(DateTime, nullable=True)
    streak_days = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
