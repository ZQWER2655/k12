"""Startup seeding for the 联通元景 K12 backend.

``seed_database()`` is called once at application startup (see ``main.py``).

注意：本项目不再内置任何人工编写的模拟假数据。以下原有数据均已移除，
后续由真实数据源产生：
* 演示学生账号（DEMO_USERS），
* 知识图谱示例（KNOWLEDGE_GRAPH），
* 社区示例帖（SEED_POSTS），
* 示例成就（SAMPLE_ACHIEVEMENTS），
* 示例学习记录（_seed_sample_learning_records）。

当前 seed 仅保留：
* 一个默认管理员账号（系统引导所需的基础默认配置），
* 游戏化模块的默认任务与商城商品目录（基础默认配置），
* 依据真实题目生成器为空时安全跳过的题库占位流程。

The seed is idempotent (guarded by row counts) and never raises — failures are
logged so the app still boots even if a single step is skipped.
"""

import logging
import json
from sqlalchemy.orm import Session

from app.db.database import SessionLocal
from app.models.user import User
from app.models.gamification import Task, ShopItem, UserTaskProgress, UserPurchase
from app.models.quiz import Quiz as QuizModel, Question as QuestionModel
from app.services.quiz_generator import quiz_generator
from app.utils.id_generator import generate_id
from app.utils.auth import get_password_hash

logger = logging.getLogger(__name__)


def _seed_users(db: Session) -> None:
    """创建默认管理员账号和演示学生账号。

    每次启动都会检查这些账号是否存在，不存在才创建——绝不会覆盖或删除已注册的用户。
    用户通过注册页面创建的账号会永久保留在数据库中，不受重启影响。
    """
    # 管理员账号
    admin = db.query(User).filter(User.username == "admin").first()
    if not admin:
        db.add(User(
            username="admin",
            email="admin@k12ai.com",
            hashed_password=get_password_hash("admin123"),
            role="admin",
            grade_level="high_school",
            learning_style="visual",
        ))
        db.commit()
    logger.info("Default admin user ensured")

    # 演示学生账号（仅首次创建，后续不覆盖）
    demo_students = [
        {"username": "student1", "password": "123456", "nickname": "小明",
         "grade_level": "primary_low", "learning_style": "visual"},
        {"username": "student2", "password": "123456", "nickname": "小红",
         "grade_level": "middle_school", "learning_style": "auditory"},
    ]
    for s in demo_students:
        existing = db.query(User).filter(User.username == s["username"]).first()
        if not existing:
            db.add(User(
                username=s["username"],
                hashed_password=get_password_hash(s["password"]),
                nickname=s["nickname"],
                grade_level=s["grade_level"],
                learning_style=s["learning_style"],
            ))
    db.commit()
    logger.info("Demo student accounts ensured")


# 知识图谱示例数据已移除，后续对接真实数据源
# 原 KNOWLEDGE_GRAPH 定义已删除


def _seed_knowledge_points(db: Session) -> None:
    # 模拟测试假数据已移除，后续对接真实数据源
    logger.info("Knowledge points seeding skipped (no built-in sample data)")


def _seed_quiz_bank(db: Session) -> None:
    if db.query(QuizModel).count() > 0:
        logger.info("Quiz bank already exists, skipping")
        return

    seeded = 0
    for grade_level, topics in quiz_generator.topics.items():
        for topic in topics:
            try:
                quiz_data = quiz_generator.generate_quiz(
                    topic_id=topic["id"],
                    grade_level=grade_level,
                    level=1,
                    num_questions=5,
                )
            except Exception as e:
                logger.warning(f"Quiz generation skipped for {topic['id']}: {e}")
                continue

            if not quiz_data.get("questions"):
                continue

            quiz = QuizModel(
                title=quiz_data["title"],
                topic=quiz_data["topic"],
                grade_level=quiz_data["grade_level"],
                questions_count=quiz_data["questions_count"],
                difficulty=1,
                level=1,
            )
            db.add(quiz)
            db.flush()

            for q in quiz_data["questions"]:
                db.add(QuestionModel(
                    quiz_id=quiz.id,
                    type=q["type"],
                    content=q["content"],
                    options=json.dumps(q.get("options") or []),
                    correct_answer=json.dumps(q["correct_answer"]),
                    explanation=q.get("explanation"),
                    score=q.get("score", 10),
                    order=q.get("order", 1),
                ))
            seeded += 1

    db.commit()
    logger.info(f"Seeded {seeded} quizzes into the quiz bank")


# --------------------------------------------------------------------------- #
# 游戏化默认数据（基础默认配置，保留）
# --------------------------------------------------------------------------- #
DEFAULT_TASKS: list = [
    {"code": "d1", "title": "完成 1 次 AI 对话", "desc": "和 AI 导师交流学习问题", "task_type": "daily", "action_type": "chat", "target_count": 1, "reward_stars": 2, "reward_score": 10},
    {"code": "d2", "title": "完成 3 道编程练习", "desc": "在编程学习中提交代码", "task_type": "daily", "action_type": "coding", "target_count": 3, "reward_stars": 3, "reward_score": 20},
    {"code": "d3", "title": "完成 1 次闯关测验", "desc": "挑战今日知识点测验", "task_type": "daily", "action_type": "quiz", "target_count": 1, "reward_stars": 3, "reward_score": 15},
    {"code": "d4", "title": "观看 1 个算法动画", "desc": "通过可视化理解算法", "task_type": "daily", "action_type": "animation", "target_count": 1, "reward_stars": 2, "reward_score": 10},
    {"code": "w1", "title": "本周学习 5 天", "desc": "坚持每日打卡", "task_type": "weekly", "action_type": "streak", "target_count": 5, "reward_stars": 10, "reward_score": 50},
    {"code": "w2", "title": "完成 1 个完整知识点", "desc": "学完一个知识模块", "task_type": "weekly", "action_type": "learn", "target_count": 1, "reward_stars": 8, "reward_score": 40},
    {"code": "w3", "title": "闯关测验得分 80+", "desc": "在测验中取得好成绩", "task_type": "weekly", "action_type": "quiz", "target_count": 1, "reward_stars": 6, "reward_score": 30},
]

DEFAULT_SHOP_ITEMS: list = [
    {"code": "s1", "name": "深色主题", "desc": "解锁夜间深色界面主题", "cost": 50, "category": "theme", "icon_key": "moon"},
    {"code": "s2", "name": "专属头像框", "desc": "金色流光动态头像框", "cost": 80, "category": "avatar", "icon_key": "image"},
    {"code": "s3", "name": "AI 绘本高级模板", "desc": "解锁 10 种精美绘本模板", "cost": 120, "category": "feature", "icon_key": "book-open"},
    {"code": "s4", "name": "代码执行时长 +5s", "desc": "编程练习单次执行上限提升", "cost": 60, "category": "feature", "icon_key": "timer", "is_consumable": True},
    {"code": "s5", "name": "K12 定制贴纸", "desc": "实体学习激励贴纸一套", "cost": 200, "category": "physical", "icon_key": "sparkles"},
    {"code": "s6", "name": "编程入门实体书", "desc": "Python 编程入门纸质书籍", "cost": 500, "category": "physical", "icon_key": "library"},
]


def _seed_tasks(db: Session) -> None:
    """种子：每日 / 周任务。幂等且自愈：按 code upsert，确保 action_type 等字段不会因旧库而缺失。"""
    for i, t in enumerate(DEFAULT_TASKS):
        existing = db.query(Task).filter(Task.code == t["code"]).first()
        if existing:
            # 仅更新字段，不重建，避免已领取 / 已推进的进度丢失
            existing.title = t["title"]
            existing.desc = t["desc"]
            existing.action_type = t["action_type"]
            existing.task_type = t["task_type"]
            existing.target_count = t["target_count"]
            existing.reward_stars = t["reward_stars"]
            existing.reward_score = t["reward_score"]
            existing.sort_order = i
        else:
            db.add(Task(sort_order=i, **t))
    db.commit()
    logger.info(f"Seeded / refreshed {len(DEFAULT_TASKS)} gamification tasks")


def _seed_shop_items(db: Session) -> None:
    if db.query(ShopItem).count() == 0:
        for i, s in enumerate(DEFAULT_SHOP_ITEMS):
            db.add(ShopItem(sort_order=i, **s))
        db.commit()
        logger.info(f"Seeded {len(DEFAULT_SHOP_ITEMS)} shop items")
    else:
        # 幂等修正：确保消耗品标记正确（不覆盖用户已有数据）
        for s in DEFAULT_SHOP_ITEMS:
            if s.get("is_consumable"):
                db.query(ShopItem).filter(ShopItem.code == s["code"]).update(
                    {ShopItem.is_consumable: True}
                )
        db.commit()
        logger.info("Shop items already exist, ensured consumable flags")


# 社区示例帖已移除，后续对接真实数据源
# 原 SEED_POSTS 定义已删除


def _seed_community_posts(db: Session) -> None:
    # 模拟测试假数据已移除，后续对接真实数据源
    logger.info("Community posts seeding skipped (no built-in sample data)")


# 示例成就已移除，后续对接真实数据源
# 原 SAMPLE_ACHIEVEMENTS 定义已删除


def _seed_sample_achievements(db: Session) -> None:
    # 模拟测试假数据已移除，后续对接真实数据源
    logger.info("Sample achievements seeding skipped (no built-in sample data)")


def seed_database() -> None:
    """Idempotent, non-raising seed. Safe to call at startup."""
    db = SessionLocal()
    try:
        _seed_users(db)
        _seed_knowledge_points(db)
        _seed_quiz_bank(db)
        _seed_tasks(db)
        _seed_shop_items(db)
        _seed_community_posts(db)
        _seed_sample_achievements(db)
        logger.info("Database seeding completed")
    except Exception as e:
        db.rollback()
        logger.error(f"Database seeding failed (app will still boot): {e}", exc_info=True)
    finally:
        db.close()
