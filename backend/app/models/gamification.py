"""游戏化模块数据模型：任务 / 商城物品 / 用户任务进度 / 兑换记录。

与 community.py 同样的约定：继承 ``app.db.database.Base``，user_id 用
``Integer, ForeignKey("users.id")``。``code`` 字段是给前端做稳定匹配的
业务标识（与前端 gamification.ts 里的 s1/d1 等对应），主键仍是自增 Integer。
"""

from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    DateTime,
    Boolean,
    ForeignKey,
)
from sqlalchemy.orm import relationship
from datetime import datetime

from app.db.database import Base


class Task(Base):
    __tablename__ = "gamification_tasks"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(20), unique=True, index=True)  # d1 / w1 ...
    title = Column(String(120), nullable=False)
    desc = Column(String(240), nullable=False)
    task_type = Column(String(16), default="daily")  # daily | weekly
    action_type = Column(String(30), default="activity")
    target_count = Column(Integer, default=1)
    reward_stars = Column(Integer, default=0)
    reward_score = Column(Integer, default=0)
    sort_order = Column(Integer, default=0)
    is_active = Column(Boolean, default=True)


class ShopItem(Base):
    __tablename__ = "gamification_shop_items"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(20), unique=True, index=True)  # s1 / s2 ...
    name = Column(String(80), nullable=False)
    desc = Column(String(240), nullable=False)
    cost = Column(Integer, default=0)
    category = Column(String(16), default="feature")  # theme | avatar | feature | physical
    icon_key = Column(String(30), default="gift")  # lucide 图标名，前端映射
    sort_order = Column(Integer, default=0)
    is_active = Column(Boolean, default=True)
    # False=一次性奖励（如实体奖品/证书，仅可兑换一次）；True=消耗品（如时长加成，可重复兑换）
    is_consumable = Column(Boolean, default=False)


class UserTaskProgress(Base):
    __tablename__ = "gamification_user_task_progress"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    task_id = Column(
        Integer,
        ForeignKey("gamification_tasks.id"),
        nullable=False,
        index=True,
    )
    current_count = Column(Integer, default=0)
    completed = Column(Boolean, default=False)
    period = Column(String(16), default="daily")  # daily | weekly
    last_completed_date = Column(String(20), nullable=True)
    last_reset_at = Column(DateTime, nullable=True)  # 惰性重置标记（每日/每周周期边界）
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    task = relationship("Task")


class UserPurchase(Base):
    __tablename__ = "gamification_user_purchases"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    item_id = Column(
        Integer,
        ForeignKey("gamification_shop_items.id"),
        nullable=False,
        index=True,
    )
    purchased_at = Column(DateTime, default=datetime.utcnow)

    item = relationship("ShopItem")
