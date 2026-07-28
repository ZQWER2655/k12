from sqlalchemy import create_engine, text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from app.core.config import settings

engine = create_engine(
    settings.DATABASE_URL,
    connect_args={"check_same_thread": False} if "sqlite" in settings.DATABASE_URL else {},
    pool_pre_ping=True,
    pool_recycle=3600,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def init_database():
    # Ensure every model module is imported so all tables are registered on
    # this single Base.metadata before create_all runs (regardless of which
    # routers happened to be imported first).
    from app.models.user import User  # noqa: F401
    from app.models.models import (  # noqa: F401
        Conversation,
        Message,
        CodingExercise,
        Achievement,
    )
    from app.models.learning_record import LearningRecord  # noqa: F401
    from app.models.knowledge_point import KnowledgePoint  # noqa: F401
    from app.models.teaching_material import TeachingMaterial  # noqa: F401
    from app.models.quiz import Quiz, Question, QuizResult, UserProgress, QuizQuestion, UserQuizQuestion  # noqa: F401
    from app.models.storybook import Storybook, StoryPage  # noqa: F401
    from app.models.error_book import ErrorBookItem  # noqa: F401
    from app.models.community import CommunityPost, Comment, Like  # noqa: F401
    from app.models.gamification import (  # noqa: F401
        Task,
        ShopItem,
        UserTaskProgress,
        UserPurchase,
    )
    from app.models.admin_log import AdminErrorLog  # noqa: F401

    try:
        Base.metadata.create_all(bind=engine)
    except Exception as e:
        if "already exists" in str(e):
            pass
        else:
            raise

    # 幂等迁移：为任务进度表补充 last_reset_at 列（SQLite 下 create_all 不会给已有表加列）
    try:
        with engine.connect() as conn:
            conn.execute(
                text(
                    "ALTER TABLE gamification_user_task_progress ADD COLUMN last_reset_at DATETIME"
                )
            )
            conn.commit()
    except Exception:
        pass  # 列已存在则忽略

    # 幂等迁移：为商品表补充 is_consumable 列（SQLite 下 create_all 不会给已有表加列）
    try:
        with engine.connect() as conn:
            conn.execute(
                text(
                    "ALTER TABLE gamification_shop_items ADD COLUMN is_consumable BOOLEAN DEFAULT 0"
                )
            )
            conn.commit()
    except Exception:
        pass  # 列已存在则忽略

    # 幂等迁移：为用户表补充 weekly_score / weekly_reset_at 列（每周积分榜修复）
    try:
        with engine.connect() as conn:
            conn.execute(
                text(
                    "ALTER TABLE users ADD COLUMN weekly_score INTEGER DEFAULT 0"
                )
            )
            conn.commit()
    except Exception:
        pass  # 列已存在则忽略
    try:
        with engine.connect() as conn:
            conn.execute(
                text(
                    "ALTER TABLE users ADD COLUMN weekly_reset_at DATETIME"
                )
            )
            conn.commit()
    except Exception:
        pass  # 列已存在则忽略
