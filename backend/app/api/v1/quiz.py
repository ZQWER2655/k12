from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.orm.attributes import flag_modified
from sqlalchemy import or_
from datetime import datetime, timedelta
import uuid
import json
import random
import logging

logger = logging.getLogger(__name__)

from app.db.database import get_db
from app.models.user import User
from app.models.quiz import Quiz as QuizModel, Question as QuestionModel, QuizResult as QuizResultModel, UserProgress as UserProgressModel, QuizQuestion, UserQuizQuestion
from app.models.error_book import ErrorBookItem
from app.models.learning_record import LearningRecord
from app.schemas.quiz import (
    Quiz,
    Question,
    QuizGenerateRequest,
    SubmitAnswerRequest,
    AnswerResult,
    QuizSubmitRequest,
    QuizResultResponse,
    TopicListResponse,
    UserProgressResponse,
    LeaderboardResponse,
)
from app.services.quiz_generator import quiz_generator, seed_all_quiz_questions, map_to_quiz_question
from app.api.v1.auth import get_current_user
from app.services.gamification_service import advance_task_progress
from app.api.v1.admin.deps import require_admin
from app.core.time_utils import weekly_boundary

router = APIRouter(prefix="/quiz", tags=["quiz"])


def _answer_to_text(answer, q_data: dict) -> str:
    """把各种题型的答案（索引/字母/布尔/匹配）转换成错题库中可读的文本。"""
    qtype = (q_data or {}).get("type")
    options = (q_data or {}).get("options") or []
    try:
        # 选择题：前端提交的是选项索引（数字），转成「B. 选项文本」
        if qtype == "choice":
            def one(a):
                idx = None
                if isinstance(a, bool):
                    return str(a)
                if isinstance(a, int):
                    idx = a
                elif isinstance(a, str) and a.isdigit():
                    idx = int(a)
                elif isinstance(a, str) and len(a) == 1 and a.upper().isalpha():
                    idx = ord(a.upper()) - 65
                if idx is not None:
                    letter = chr(65 + idx) if 0 <= idx < 26 else str(idx)
                    if 0 <= idx < len(options):
                        return f"{letter}. {options[idx]}"
                    return letter
                return str(a)
            if isinstance(answer, list):
                return "，".join(one(a) for a in answer)
            return one(answer)

        if qtype == "bool":
            def b(a):
                s = str(a).strip().lower()
                if s in ("true", "1", "对", "正确", "是"):
                    return "对"
                if s in ("false", "0", "错", "错误", "否"):
                    return "错"
                return str(a)
            if isinstance(answer, list):
                return "，".join(b(a) for a in answer)
            return b(answer)

        if qtype == "match":
            if isinstance(answer, list):
                return "；".join(
                    f"{m.get('item')}→{m.get('match')}" for m in answer if isinstance(m, dict)
                )
            return str(answer)

        # fill / 其他
        if isinstance(answer, list):
            return "，".join(str(a) for a in answer)
        return str(answer) if answer is not None else "未作答"
    except Exception:
        return str(answer)


async def get_user_progress(db: Session, user_id: str) -> UserProgressModel:
    progress = db.query(UserProgressModel).filter(UserProgressModel.user_id == user_id).first()
    if not progress:
        progress = UserProgressModel(
            user_id=user_id,
            total_points=0,
            total_stars=0,
            total_quizzes=0,
            total_correct=0,
            total_answered=0,
            max_combo=0,
            completed_topics=[],
            unlocked_topics=[],
            unlocked_levels={},
            daily_streak=0,
            last_active_date=str(datetime.utcnow().date()),
        )
        db.add(progress)
        db.commit()
        db.refresh(progress)
    return progress


async def update_user_progress(db: Session, user_id: str, stars: int, points: int, correct: int, total: int, combo: int, topic: str = None, level: int = None):
    progress = await get_user_progress(db, user_id)

    progress.total_stars += stars
    progress.total_points += points
    # [奖励统一] 同步写入统一积分账户 User.total_score
    user_row = db.query(User).filter_by(id=user_id).first()
    if user_row:
        # [每周积分榜修复] 跨周先归零本周赚取积分，再累加（兑换不影响 weekly_score）
        _b = weekly_boundary()
        if user_row.weekly_reset_at is None or user_row.weekly_reset_at < _b:
            user_row.weekly_score = 0
            user_row.weekly_reset_at = _b
        user_row.total_score = (user_row.total_score or 0) + points
        user_row.weekly_score = (user_row.weekly_score or 0) + points
    progress.total_correct += correct
    progress.total_answered += total
    progress.max_combo = max(progress.max_combo, combo)

    today = str(datetime.utcnow().date())
    if progress.last_active_date != today:
        yesterday = str((datetime.utcnow() - timedelta(days=1)).date())
        if progress.last_active_date == yesterday:
            progress.daily_streak += 1
        else:
            progress.daily_streak = 1
        progress.last_active_date = today

    progress.total_quizzes = (progress.total_quizzes or 0) + 1

    if topic and level:
        if not isinstance(progress.unlocked_levels, dict):
            progress.unlocked_levels = {}
        current_max = progress.unlocked_levels.get(topic, 0)
        if level > current_max:
            progress.unlocked_levels[topic] = level + 1
            # JSON 列的原地修改需显式标记，否则不会持久化
            flag_modified(progress, "unlocked_levels")

    db.commit()
    db.refresh(progress)
    return progress


@router.get("/topics", response_model=TopicListResponse)
async def get_topics(
    grade: str = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    grade_level = grade or current_user.grade_level
    topics = quiz_generator.get_topics(grade_level)
    progress = await get_user_progress(db, current_user.id)
    user_stars = progress.total_stars

    results = []
    for topic in topics:
        try:
            unlocked = user_stars >= topic["unlock_stars"]

            best_stars = 0
            completed = False
            if topic["id"] in (progress.completed_topics or []):
                completed = True
                # Guard the join in case quiz/result data is partially missing.
                try:
                    for r in db.query(QuizResultModel).filter(
                        QuizResultModel.user_id == current_user.id,
                        QuizResultModel.quiz.has(topic=topic["id"])
                    ).all():
                        best_stars = max(best_stars, r.stars or 0)
                except Exception:
                    best_stars = 0

            results.append({
                "id": topic["id"],
                "name": topic["name"],
                "description": topic["description"],
                "unlock_stars": topic["unlock_stars"],
                "completed": completed,
                "unlocked": unlocked,
                "best_stars": best_stars,
                "levels": topic.get("levels", 5),
            })
        except Exception as e:
            logger.warning(f"Failed to build topic {topic.get('id')}: {e}")
            # Empty-data fallback: still return the topic so the UI never blanks.
            results.append({
                "id": topic["id"],
                "name": topic["name"],
                "description": topic["description"],
                "unlock_stars": topic.get("unlock_stars", 0),
                "completed": False,
                "unlocked": True,
                "best_stars": 0,
                "levels": topic.get("levels", 5),
            })

    return {"topics": results, "user_stars": user_stars}


@router.get("/topics/{topic_id}/levels")
async def get_topic_levels(
    topic_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    progress = await get_user_progress(db, current_user.id)
    topic = next((t for t in quiz_generator.get_topics(current_user.grade_level) if t["id"] == topic_id), None)

    if not topic:
        raise HTTPException(status_code=404, detail="主题不存在")

    if progress.total_stars < topic["unlock_stars"]:
        raise HTTPException(status_code=403, detail="需要更多星星解锁此主题")

    levels_count = topic.get("levels", 5)
    unlocked_levels = progress.unlocked_levels or {}
    current_unlocked = unlocked_levels.get(topic_id, 1)

    levels = []
    for level in range(1, levels_count + 1):
        level_progress = db.query(QuizResultModel).filter(
            QuizResultModel.user_id == current_user.id,
            QuizResultModel.quiz.has(topic=topic_id),
            QuizResultModel.quiz.has(level=level)
        ).order_by(QuizResultModel.created_at.desc()).first()

        levels.append({
            "level": level,
            "unlocked": level <= current_unlocked,
            "best_stars": level_progress.stars if level_progress else 0,
            "completed": level_progress.is_passed if level_progress else False,
            "time_limit": 300 - (level - 1) * 30,
            "question_count": 5 + (level - 1),
        })

    return {"levels": levels, "topic": {"id": topic_id, "name": topic["name"], "description": topic["description"]}}


# [题目入库] 运行时读库：公共库优先，空则懒生成；我的题库查用户表
async def get_quiz_questions(db, topic_id, level, user_id, grade_level, num_questions):
    topic = quiz_generator.get_topic(topic_id, grade_level)
    topic_name = topic["name"] if topic else topic_id
    if topic_id == "imported-bank":
        # 「我的题库」：首次访问把系统补充库物化到该用户表（按 user_id 隔离）
        from app.services.imported_questions import sync_user_questions

        sync_user_questions(db, user_id, grade_level)
        qs = db.query(UserQuizQuestion).filter_by(user_id=user_id, grade_level=grade_level).all()
        if not qs:
            return None
        selected = random.sample(qs, min(num_questions, len(qs)))
        questions = [q.to_dict() for q in selected]
    else:
        qs = (
            db.query(QuizQuestion)
            .filter_by(topic_id=topic_id, grade_level=grade_level, level=level)
            .all()
        )
        if not qs:
            # 懒生成兜底（预填充未完成时仍可用）
            qs_data, src = await quiz_generator.generate_quiz_with_kb(
                topic_id,
                topic_name,
                topic["description"] if topic else "",
                grade_level,
                level,
                num_questions,
            )
            if qs_data:
                new_objs = [
                    map_to_quiz_question(q, topic_id, grade_level, level, src)
                    for q in qs_data
                ]
                db.add_all(new_objs)
                db.commit()
                for o in new_objs:
                    db.refresh(o)
                questions = [o.to_dict() for o in new_objs]
                return {
                    "title": f"{topic_name} - 第{level}关",
                    "topic": topic_id,
                    "grade_level": grade_level,
                    "questions_count": len(questions),
                    "questions": questions,
                }
            questions = []
        questions = [q.to_dict() for q in qs]

    return {
        "title": f"{topic_name} - 第{level}关",
        "topic": topic_id,
        "grade_level": grade_level,
        "questions_count": len(questions),
        "questions": questions,
    }


@router.post("/generate", response_model=Quiz)
async def generate_quiz(
    request: QuizGenerateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    progress = await get_user_progress(db, current_user.id)

    topic_id = request.topic_id
    level = 1
    if "_level_" in topic_id:
        parts = topic_id.split("_level_")
        topic_id = parts[0]
        level = int(parts[1])

    topic = next((t for t in quiz_generator.get_topics(current_user.grade_level) if t["id"] == topic_id), None)

    if not topic:
        raise HTTPException(status_code=404, detail="主题不存在")

    if progress.total_stars < topic["unlock_stars"]:
        raise HTTPException(status_code=403, detail="需要更多星星解锁此主题")

    unlocked_levels = progress.unlocked_levels or {}
    current_unlocked = unlocked_levels.get(topic_id, 1)
    if level > current_unlocked:
        raise HTTPException(status_code=403, detail="此关卡尚未解锁")

    quiz_data = await get_quiz_questions(
        db, topic_id, level, current_user.id, current_user.grade_level, request.num_questions
    )
    if not quiz_data or quiz_data["questions_count"] == 0:
        raise HTTPException(status_code=404, detail="暂无可生成的题目，请稍后再试")

    quiz = QuizModel(
        title=quiz_data["title"],
        topic=quiz_data["topic"],
        grade_level=quiz_data["grade_level"],
        questions_count=quiz_data["questions_count"],
        difficulty=level,
        level=level,
    )
    db.add(quiz)
    db.commit()
    db.refresh(quiz)

    for q_data in quiz_data["questions"]:
        question = QuestionModel(
            quiz_id=quiz.id,
            type=q_data["type"],
            content=q_data["content"],
            options=json.dumps(q_data.get("options") or []),
            correct_answer=json.dumps(q_data["correct_answer"]),
            explanation=q_data.get("explanation"),
            score=q_data.get("score", 10),
            order=q_data.get("order", 1),
        )
        db.add(question)

    db.commit()

    questions = []
    for q in quiz.questions:
        questions.append(Question(
            id=q.id,
            type=q.type,
            content=q.content,
            options=json.loads(q.options) if q.options else None,
            correct_answer=json.loads(q.correct_answer),
            explanation=q.explanation,
            score=q.score,
            order=q.order,
        ))

    return Quiz(
        id=quiz.id,
        title=quiz.title,
        topic=quiz.topic,
        grade_level=quiz.grade_level,
        difficulty=quiz.difficulty,
        questions_count=quiz.questions_count,
        questions=questions,
    )


@router.post("/generate/ai", response_model=Quiz)
async def generate_quiz_with_ai(
    request: QuizGenerateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    progress = await get_user_progress(db, current_user.id)

    topic_id = request.topic_id
    level = 1
    if "_level_" in topic_id:
        parts = topic_id.split("_level_")
        topic_id = parts[0]
        level = int(parts[1])

    topic = next((t for t in quiz_generator.get_topics(current_user.grade_level) if t["id"] == topic_id), None)

    if not topic:
        raise HTTPException(status_code=404, detail="主题不存在")

    if progress.total_stars < topic["unlock_stars"]:
        raise HTTPException(status_code=403, detail="需要更多星星解锁此主题")

    quiz_data = await quiz_generator.generate_quiz_with_ai(topic_id, current_user.grade_level, level, request.num_questions)

    quiz = QuizModel(
        title=quiz_data["title"],
        topic=quiz_data["topic"],
        grade_level=quiz_data["grade_level"],
        questions_count=quiz_data["questions_count"],
        difficulty=level,
        level=level,
    )
    db.add(quiz)
    db.commit()
    db.refresh(quiz)

    for q_data in quiz_data["questions"]:
        question = QuestionModel(
            quiz_id=quiz.id,
            type=q_data["type"],
            content=q_data["content"],
            options=json.dumps(q_data.get("options") or []),
            correct_answer=json.dumps(q_data["correct_answer"]),
            explanation=q_data.get("explanation"),
            score=q_data.get("score", 10),
            order=q_data.get("order", 1),
        )
        db.add(question)

    db.commit()

    questions = []
    for q in quiz.questions:
        questions.append(Question(
            id=q.id,
            type=q.type,
            content=q.content,
            options=json.loads(q.options) if q.options else None,
            correct_answer=json.loads(q.correct_answer),
            explanation=q.explanation,
            score=q.score,
            order=q.order,
        ))

    return Quiz(
        id=quiz.id,
        title=quiz.title,
        topic=quiz.topic,
        grade_level=quiz.grade_level,
        difficulty=quiz.difficulty,
        questions_count=quiz.questions_count,
        questions=questions,
    )


@router.post("/answer")
async def submit_answer(
    request: SubmitAnswerRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    question = db.query(QuestionModel).filter(QuestionModel.id == request.question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="题目不存在")

    quiz = db.query(QuizModel).filter(QuizModel.id == question.quiz_id).first()
    if not quiz:
        raise HTTPException(status_code=404, detail="测验不存在")

    question_data = {
        "type": question.type,
        "correct_answer": json.loads(question.correct_answer),
        "explanation": question.explanation,
        "score": question.score,
    }

    is_correct = quiz_generator.validate_answer(question_data, request.answer)
    points = quiz_generator.calculate_points(is_correct, 1)

    return AnswerResult(
        question_id=request.question_id,
        is_correct=is_correct,
        correct_answer=question_data["correct_answer"],
        user_answer=request.answer,
        explanation=question_data["explanation"],
        points=points,
        combo=1 if is_correct else 0,
    )


@router.post("/submit", response_model=QuizResultResponse)
async def submit_quiz(
    request: QuizSubmitRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not request.answers:
        raise HTTPException(status_code=400, detail="没有提交任何答案")

    quiz = None
    topic_id = None
    level = 1
    if request.quiz_id:
        quiz = db.query(QuizModel).filter(QuizModel.id == request.quiz_id).first()
        if not quiz:
            raise HTTPException(status_code=404, detail="测验不存在")
        topic_id = quiz.topic
        level = quiz.level or 1

    score = 0
    total_score = 0
    correct_count = 0
    combo = 0
    max_combo = 0
    points_earned = 0
    results = []

    question_map = {}
    if quiz:
        for q in quiz.questions:
            try:
                opts = json.loads(q.options) if q.options else []
            except Exception:
                opts = q.options if isinstance(q.options, list) else []
            question_map[q.id] = {
                "type": q.type,
                "content": q.content,
                "options": opts,
                "correct_answer": json.loads(q.correct_answer) if isinstance(q.correct_answer, str) else q.correct_answer,
                "explanation": q.explanation,
                "score": q.score,
            }
            total_score += q.score

    wrong_items = []  # 收集错题，稍后写入错题库

    for ans in request.answers:
        question_id = ans.get("question_id")
        user_answer = ans.get("answer")

        if question_id not in question_map:
            continue

        q_data = question_map[question_id]
        is_correct = quiz_generator.validate_answer(q_data, user_answer)

        if is_correct:
            combo += 1
            max_combo = max(max_combo, combo)
            score += q_data["score"]
            correct_count += 1
            points = quiz_generator.calculate_points(True, combo)
            points_earned += points
        else:
            combo = 0
            points = 0
            wrong_items.append((q_data, user_answer))

        results.append(AnswerResult(
            question_id=question_id,
            is_correct=is_correct,
            correct_answer=q_data["correct_answer"],
            user_answer=user_answer,
            explanation=q_data["explanation"],
            points=points,
            combo=combo,
        ))

    stars = quiz_generator.calculate_stars(score, total_score)
    is_passed = stars >= 1
    total_count = len(request.answers)

    # 1) 保存测验结果（注意：level 存于 Quiz 表，QuizResult 无该列，切勿传入）
    result = QuizResultModel(
        user_id=current_user.id,
        quiz_id=quiz.id if quiz else None,
        score=score,
        total_score=total_score,
        stars=stars,
        correct_count=correct_count,
        total_count=total_count,
        combo=combo,
        max_combo=max_combo,
        answers=json.dumps(request.answers),
        is_passed=is_passed,
    )
    db.add(result)
    db.commit()

    topic_name = quiz.title.split(" - ")[0] if quiz and quiz.title else (topic_id or "测验")

    # 2) 错题自动进入错题库
    try:
        for q_data, user_answer in wrong_items:
            db.add(ErrorBookItem(
                user_id=current_user.id,
                question_content=q_data.get("content") or "题目",
                user_answer=_answer_to_text(user_answer, q_data),
                correct_answer=_answer_to_text(q_data.get("correct_answer"), q_data),
                knowledge_point=topic_name,
                error_type="unknown",
                source="quiz",
                notes=q_data.get("explanation"),
            ))
        if wrong_items:
            db.commit()
    except Exception as e:
        db.rollback()
        logger.warning(f"写入错题库失败: {e}")

    # 3) 生成学习记录，供学情报告统计（趋势/雷达/成就）
    try:
        percentage = round((score / total_score) * 100, 2) if total_score else 0.0
        db.add(LearningRecord(
            id=str(uuid.uuid4()),
            user_id=current_user.id,
            knowledge_point_id=None,
            topic=topic_name,
            status="completed",
            score=percentage,
            duration=max(1, round((request.time_used or 0) / 60)),
            interaction_type="quiz",
        ))
        db.commit()
    except Exception as e:
        db.rollback()
        logger.warning(f"写入学习记录失败: {e}")

    # 4) 更新星星/积分/连击/关卡解锁
    await update_user_progress(db, current_user.id, stars, points_earned, correct_count, total_count, max_combo, topic_id, level)

    if quiz and is_passed:
        progress = await get_user_progress(db, current_user.id)
        completed = progress.completed_topics or []
        if quiz.topic not in completed:
            completed.append(quiz.topic)
            progress.completed_topics = completed
            flag_modified(progress, "completed_topics")
            db.commit()

    # [任务推进] 完成一次测验 → 推进 d3/w3(quiz) 进度（仅进度，发奖在领取时）
    advance_task_progress(db, current_user.id, "quiz")

    return QuizResultResponse(
        quiz_id=quiz.id if quiz else None,
        score=score,
        total_score=total_score,
        stars=stars,
        correct_count=correct_count,
        total_count=len(request.answers),
        combo=combo,
        max_combo=max_combo,
        is_passed=is_passed,
        points_earned=points_earned,
        results=results,
    )


@router.get("/progress", response_model=UserProgressResponse)
async def get_user_progress_endpoint(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    progress = await get_user_progress(db, current_user.id)
    return UserProgressResponse(
        total_points=progress.total_points,
        total_stars=progress.total_stars,
        total_quizzes=progress.total_quizzes,
        total_correct=progress.total_correct,
        total_answered=progress.total_answered,
        max_combo=progress.max_combo,
        daily_streak=progress.daily_streak,
    )


@router.get("/leaderboard", response_model=LeaderboardResponse)
async def get_leaderboard(
    db: Session = Depends(get_db),
    limit: int = 10
):
    # [每周积分榜修复] 惰性每周重置：跨过本周一 00:00 才把 weekly_score 归零，不动 total_score
    boundary = weekly_boundary()
    try:
        needs_reset = (
            db.query(User)
            .filter(or_(User.weekly_reset_at == None, User.weekly_reset_at < boundary))
            .first()
            is not None
        )
        if needs_reset:
            db.query(User).filter(
                or_(User.weekly_reset_at == None, User.weekly_reset_at < boundary)
            ).update(
                {User.weekly_score: 0, User.weekly_reset_at: boundary},
                synchronize_session=False,
            )
            db.commit()
    except Exception:
        db.rollback()

    # [每周积分榜修复] 排行榜按本周赚取积分 weekly_score 排序（兑换不影响）
    users = (
        db.query(User)
        .order_by(User.weekly_score.desc())
        .limit(limit)
        .all()
    )

    leaderboard = []
    for i, u in enumerate(users, 1):
        prog = db.query(UserProgressModel).filter_by(user_id=u.id).first()
        leaderboard.append({
            "username": u.username,
            "total_points": prog.total_points if prog else 0,
            "total_stars": prog.total_stars if prog else 0,
            "weekly_score": u.weekly_score or 0,  # [每周积分榜修复] 榜单使用本周赚取积分
            "total_score": u.total_score or 0,  # 保留可用积分供其他用途
            "rank": i,
        })

    return {"leaderboard": leaderboard}


@router.post("/admin/seed-questions")
async def admin_seed_questions(
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    # [题目入库] 批量预生成全部固定主题题目，每关容错，已有则跳过
    generated = await seed_all_quiz_questions(db)
    return {"ok": True, "generated": generated}