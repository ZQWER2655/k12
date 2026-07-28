from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
import json
import logging
import os
import asyncio
import uuid
from datetime import datetime
from pathlib import Path
from typing import Dict
from pydantic import BaseModel

from app.core.config import settings
from app.core.maas_client import yuanjing_client
from app.db.database import get_db
from app.services.gamification_service import advance_task_progress
from app.models.user import User
from app.models.error_book import ErrorBookItem
from app.models.learning_record import LearningRecord
from app.schemas.coding import (
    RunCodeRequest,
    RunCodeResponse,
    Exercise,
    SubmitCodeRequest,
    SubmitCodeResponse,
    HintRequest,
    GenerateProblemRequest,
    GenerateProblemResponse,
    ExerciseDetail,
)
from app.services.code_executor import code_executor
from app.services.coding_service import (
    load_exercises,
    get_exercise_by_id,
    run_code,
    submit_code,
    get_ai_hint,
    get_knowledge_explanation,
    ensure_exercises_data,
)
from app.services.knowledge_base import semantic_search, CHROMA_AVAILABLE
from app.api.v1.auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/code", tags=["coding"])

encouragements = [
    "太棒了！你成功完成了这道题！🎉",
    "做得好！继续保持！💪",
    "优秀！你的代码逻辑非常清晰！✨",
    "完美！你已经掌握了这个知识点！🌟",
    "恭喜你！挑战成功！🎊",
]

@router.on_event("startup")
async def startup_event():
    ensure_exercises_data()

@router.post("/run", response_model=RunCodeResponse)
async def run_code_endpoint(
    request: RunCodeRequest,
    current_user: User = Depends(get_current_user)
):
    result = await run_code(request.code, request.stdin)
    return result


class SendInputRequest(BaseModel):
    session_id: str
    input: str


@router.post("/run-interactive", response_model=None)
async def run_interactive_endpoint(req: dict):
    """交互式运行代码（PyCharm 终端模式）：启动进程并返回初始输出或等待输入状态。

    请求体：{ "code": "print('hi'); name=input('>'); print(name)" }
    """
    if not isinstance(req, dict) or "code" not in req or not isinstance(req.get("code"), str):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="code 字段缺失或类型错误")
    try:
        res = await code_executor.run_interactive(req["code"])
        return res
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"交互运行失败：{str(e)}")


@router.post("/send-input", response_model=None)
async def send_input_endpoint(req: SendInputRequest):
    """向正在等待 input() 的交互式进程发送用户输入。"""
    try:
        res = code_executor.send_input(req.session_id, req.input)
        return res
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"发送输入失败：{str(e)}")


@router.post("/kill-session", response_model=None)
async def kill_session_endpoint(session: Dict[str, str]):
    """强制终止一个交互式会话的进程。请求体：{ "session_id": "...." }"""
    session_id = session.get("session_id")
    if not session_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="session_id 缺失")
    try:
        code_executor.kill_session(session_id)
        return {"success": True}
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"终止会话失败：{str(e)}")


@router.get("/exercises")
async def get_exercises(
    grade_level: str = Query(None, description="学段筛选")
):
    if grade_level:
        exercises = load_exercises(grade_level)
    else:
        exercises = load_exercises(None)
    
    return {"exercises": exercises}

@router.get("/exercises/{exercise_id}", response_model=ExerciseDetail)
async def get_exercise(
    exercise_id: str
):
    exercise = get_exercise_by_id(exercise_id)
    
    if not exercise:
        raise HTTPException(status_code=404, detail="练习不存在")
    
    return {"exercise": exercise}

async def _summarize_code_error(
    code: str,
    exercise: dict,
    failed_results: list,
    reference_code: str = "",
    all_passed: bool = False,
    user=None,
) -> str:
    """调用 LLM 生成对学生的 AI 评价。
    - 未通过：指出核心问题，可参考标准答案说明正确思路方向。
    - 已通过：基于标准答案给一句鼓励 + 简短要点点评（不剧透完整答案）。
    """
    ctx_cases = []
    for r in failed_results[:2]:
        case_info = f"- 用例#{r.get('case_index', '?')}: "
        if not r.get('hidden'):
            case_info += f"输入={r.get('input', '')}, 期望={r.get('expected', '')}, "
        case_info += f"实际输出={r.get('actual', '')[:200]}"
        if r.get('error'):
            case_info += f", 错误={r.get('error', '')[:200]}"
        ctx_cases.append(case_info)

    if all_passed:
        system_prompt = (
            "你是一位鼓励型 K12 编程辅导老师。"
            "学生提交的代码已通过测试。请用**一句话**、小学生也能听懂的中文，"
            "肯定学生的完成，并点出这道题最核心的解题思路亮点（不要复述完整代码）。"
        )
        user_prompt = (
            f"题目：{exercise.get('title', '编程练习')}\n"
            f"描述：{exercise.get('description', '')[:300]}\n\n"
            f"学生代码（前500字）：\n{code[:500]}\n\n"
        )
        if reference_code:
            user_prompt += f"参考标准答案（前500字）：\n{reference_code[:500]}\n\n"
        user_prompt += "请用一句话鼓励并点出解题亮点："
    else:
        system_prompt = (
            "你是一位耐心的 K12 编程辅导老师。"
            "学生提交了代码但测试用例没全通过。"
            "请用**一句话**、小学生也能听懂的中文，指出代码最核心的问题是什么。"
            "不要给完整解决方案，不要贴代码，不要解释技术细节。"
        )
        user_prompt = (
            f"题目：{exercise.get('title', '编程练习')}\n"
            f"描述：{exercise.get('description', '')[:300]}\n\n"
            f"学生代码（前500字）：\n{code[:500]}\n\n"
            f"失败的测试用例：\n" + "\n".join(ctx_cases) + "\n\n"
        )
        if reference_code:
            user_prompt += (
                f"参考标准答案（前500字）：\n{reference_code[:500]}\n\n"
                "可参考标准答案判断学生大概差在哪里，但**只点出问题方向，不直接给答案**。\n"
            )
        user_prompt += "请用一句话总结错误原因："

    try:
        response = await yuanjing_client.chat_completion(
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            model=settings.MAAS_MODEL,
            temperature=0.3,       # 低温度，稳定输出
            max_tokens=150,        # 一句话足够
        )
        summary = response["choices"][0]["message"]["content"].strip()
        # 清理可能的 markdown 围栏
        if summary.startswith("```"):
            summary = summary.split("\n", 1)[1] if "\n" in summary else summary[3:]
            if summary.endswith("```"):
                summary = summary[:-3]
            summary = summary.strip()
        return summary or ("完成得不错，继续保持！" if all_passed else "代码输出与预期不符，请检查逻辑后重试。")
    except Exception as e:  # noqa: BLE001
        logger.warning(f"AI 评价生成失败: {e}")
        return "完成得不错，继续保持！" if all_passed else "代码输出与预期不符，请检查逻辑后重试。"


@router.post("/submit", response_model=SubmitCodeResponse)
async def submit_code_endpoint(
    request: SubmitCodeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    exercise = get_exercise_by_id(request.exercise_id)

    if not exercise:
        raise HTTPException(status_code=404, detail="练习不存在")

    # 优先使用前端传来的 AI 题目 test_cases；未传则 fallback 到原习题
    # run_test_cases 内部使用 dict 的 .get()，而 request.test_cases 是 Pydantic 对象，需 model_dump 转换
    tc_data = [tc.model_dump() for tc in request.test_cases] if request.test_cases else None
    test_cases = tc_data if tc_data else exercise["test_cases"]
    result = await code_executor.run_test_cases(request.code, test_cases)

    import random

    # [AI 复核] 当判题系统判定“未完全通过”时，调 LLM 做一次整体复核：
    # 有时学生输出仅差空格/换行/格式等“纯格式差异”，但逻辑完全正确（判题死板导致误判），
    # 此时让 AI 判断“逻辑是否正确”，若正确则视为通过（不覆盖逐用例 results，仅改总判定）。
    if not result["all_passed"]:
        try:
            review_prompt = (
                "你是编程判题复核老师。下面是一道编程题，学生提交了一份代码，"
                "并运行了若干测试用例，有些用例被判为不通过。\n"
                f"题目：{exercise.get('title', '编程练习')}\n"
                f"描述：{exercise.get('description', '')[:300]}\n\n"
                f"学生代码（前800字）：\n{request.code[:800]}\n\n"
            )
            if request.reference_code:
                review_prompt += (
                    f"参考标准答案（前800字）：\n{request.reference_code[:800]}\n\n"
                    "复核时可参考标准答案判断学生代码是否等价正确，但仅依据逻辑判定 correct。\n"
                )
            review_prompt += (
                "判题系统的逐用例结果（actual 为实际输出，expected 为期望输出）：\n"
            )
            for r in result["results"][:3]:
                if not r.get("hidden"):
                    review_prompt += (
                        f"- 用例#{r['case_index']}: 输入={r.get('input', '')}, "
                        f"期望={r.get('expected', '')}, 实际={r.get('actual', '')[:200]}\n"
                    )
                else:
                    review_prompt += (
                        f"- 用例#{r['case_index']}: (隐藏用例) 实际={r.get('actual', '')[:200]}\n"
                    )
            review_prompt += (
                "\n请判断：学生的代码逻辑是否正确？"
                "仅因空格/换行/格式/输出顺序等非逻辑差异被判不通过的情况，应判定为正确。\n"
                "请用 JSON 格式回复，例如：{\"correct\": true, \"reason\": \"输出多了末尾换行，逻辑一致\"}"
            )
            review_resp = await yuanjing_client.chat_completion(
                messages=[{"role": "user", "content": review_prompt}],
                model=settings.MAAS_MODEL,
                temperature=0.0,
                max_tokens=120,
            )
            review_text = review_resp["choices"][0]["message"]["content"].strip()
            review = json.loads(review_text)
            if review.get("correct") is True:
                result["all_passed"] = True
                # 不覆盖 results，保留判题细节供前端/学情使用
        except Exception as e:  # noqa: BLE001
            logger.warning(f"AI 判题复核失败，维持原判题结果: {e}")

    encouragement = random.choice(encouragements) if result["all_passed"] else None

    if result["all_passed"]:
        # [任务推进] 通过一次编程练习 → 推进 d2(coding) 进度（仅进度，发奖在领取时）
        advance_task_progress(db, int(current_user.id), "coding")

    # [错题本] 未全部通过 → 记录/更新编程错题；并始终生成学习记录（供学情报告/检索）
    try:
        _record_coding_outcome(db, current_user, exercise, request.code, result, request.duration or 0)
    except Exception as e:  # noqa: BLE001
        db.rollback()
        logger.warning(f"编程结果落库失败: {e}")

    # [AI 评价] 无论通过与否，都基于「用户代码 + 标准答案」生成一句 AI 评价
    reference_code = request.reference_code or ""
    ai_review = None
    try:
        failed = [r for r in result.get("results", []) if not r.get("passed")]
        ai_review = await _summarize_code_error(
            code=request.code,
            exercise=exercise,
            failed_results=failed,
            reference_code=reference_code,
            all_passed=result["all_passed"],
            user=current_user,
        )
    except Exception as e:  # noqa: BLE001
        logger.warning(f"AI 评价生成失败，降级为空: {e}")

    error_summary = ai_review if not result["all_passed"] else None

    return {
        "success": result["all_passed"],
        "total_cases": result["total_cases"],
        "passed_cases": result["passed_cases"],
        "failed_cases": result["failed_cases"],
        "results": result["results"],
        "all_passed": result["all_passed"],
        "encouragement": encouragement,
        "ai_review": ai_review,          # ← 新增：AI 评价（通过/未通过都有）
        "error_summary": error_summary,  # 兼容保留
    }

def _record_coding_outcome(db: Session, user: User, exercise: dict, code: str, result: dict, duration_seconds: int = 0) -> None:
    """把一次编程提交写入学习记录；未全部通过时写入/更新编程错题。

    - LearningRecord：每次提交都记录（供学情报告与学习记录检索）。
    - ErrorBookItem：仅在未全部通过时记录；同一练习的未复习编程错题去重（更新而非重复插入）。
    """
    user_id = int(user.id)
    title = exercise.get("title", "编程练习")
    description = exercise.get("description", "")
    category = exercise.get("category") or "编程"
    total = result.get("total_cases", 0) or 0
    passed = result.get("passed_cases", 0) or 0
    all_passed = bool(result.get("all_passed"))
    score_pct = round((passed / total) * 100, 2) if total else 0.0

    # 1) 学习记录（每次提交都记，供学情报告 / 学习记录检索）
    db.add(LearningRecord(
        id=str(uuid.uuid4()),
        user_id=user_id,
        knowledge_point_id=None,
        topic=str(title),
        status="completed" if all_passed else "in_progress",
        score=score_pct,
        duration=max(1, round(duration_seconds / 60)),
        interaction_type="coding",
    ))

    # 2) 错题本（仅未全部通过时）
    if not all_passed:
        failed = next((r for r in result.get("results", []) if not r.get("passed")), None)
        expected = failed.get("expected") if failed else None
        actual = failed.get("actual") if failed else None
        err = (failed.get("error") or "") if failed else ""

        question_content = f"【编程】{title}：{description}".strip("： ")
        user_answer = (code or "")[:2000]
        correct_answer = f"预期输出：{expected}" if expected not in (None, "", "***") else None
        notes_parts = [f"测试通过 {passed}/{total}"]
        if actual not in (None, ""):
            notes_parts.append(f"实际输出：{str(actual)[:200]}")
        if err:
            notes_parts.append(f"错误信息：{err[:200]}")
        notes = "；".join(notes_parts)

        # 去重：同一练习的未复习编程错题，更新而非重复插入
        existing = db.query(ErrorBookItem).filter(
            ErrorBookItem.user_id == user_id,
            ErrorBookItem.source == "coding",
            ErrorBookItem.reviewed == False,  # noqa: E712
            ErrorBookItem.question_content == question_content,
        ).first()
        if existing:
            existing.user_answer = user_answer
            existing.correct_answer = correct_answer
            existing.notes = notes
            existing.created_at = datetime.utcnow()
        else:
            db.add(ErrorBookItem(
                user_id=user_id,
                question_content=question_content,
                user_answer=user_answer,
                correct_answer=correct_answer,
                knowledge_point=category,
                error_type="method",
                source="coding",
                notes=notes,
            ))

    db.commit()


@router.post("/hint")
async def get_hint_endpoint(
    request: HintRequest,
    current_user: User = Depends(get_current_user)
):
    result = await get_ai_hint(
        request.exercise_id, request.code,
        grade_level=getattr(current_user, "grade_level", None),
        reference_code=request.reference_code or "",
    )
    
    if not result["success"]:
        raise HTTPException(status_code=404, detail=result["error"])
    
    return {"hint": result["hint"], "type": result["type"]}

@router.get("/explanation/{exercise_id}")
async def get_explanation_endpoint(
    exercise_id: str,
    current_user: User = Depends(get_current_user)
):
    result = await get_knowledge_explanation(
        exercise_id, grade_level=getattr(current_user, "grade_level", None),
    )
    
    if not result["success"]:
        raise HTTPException(status_code=404, detail=result["error"])
    
    return {"explanation": result["explanation"]}


# ============ AI 生成题目（fix-coding-generate） ============

GRADE_AGE_HINT = {
    "primary_low": "目标学生为小学低年级（约 7-9 岁），请用最生活化、具象的例子，避免抽象术语。",
    "primary_high": "目标学生为小学高年级（约 10-12 岁），可用简单类比，逐步引入概念。",
    "middle_school": "目标学生为初中生（约 13-15 岁），可引入基本编程概念与少量数学。",
    "high_school": "目标学生为高中生（约 16-18 岁），可使用更严谨的描述与稍复杂的逻辑。",
}


def build_age_hint(user):
    """④ 根据用户的学段（grade_level）给出年龄/学段调整提示。"""
    gl = getattr(user, "grade_level", None)
    return GRADE_AGE_HINT.get(
        gl,
        "目标用户为 K12 阶段中小学生，请用适龄、鼓励性的语言。",
    )


def _parse_problem_json(content: str):
    """从模型返回中稳健解析出题目 JSON（兼容 ```json 围栏与多余文字）。"""
    text = (content or "").strip()
    if text.startswith("```"):
        # 去掉首行 ```json / ```
        text = text.split("\n", 1)[1] if "\n" in text else text
        if text.endswith("```"):
            text = text[: -3]
        text = text.strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        start = text.find("{")
        end = text.rfind("}")
        if start != -1 and end != -1 and end > start:
            try:
                return json.loads(text[start : end + 1])
            except json.JSONDecodeError:
                return None
        return None


@router.post("/generate-problem", response_model=GenerateProblemResponse)
async def generate_problem_endpoint(
    request: GenerateProblemRequest,
    current_user: User = Depends(get_current_user),
):
    """① 根据知识点（编程练习）生成一道适龄、结合知识库的原创编程题。"""
    # ⑤ 结合知识库语义检索（Chroma 未就绪时优雅降级）
    knowledge_context = ""
    knowledge_used = False
    if CHROMA_AVAILABLE:
        try:
            results = await semantic_search(
                request.knowledge_point_name,
                grade_level=getattr(current_user, "grade_level", None),
                n_results=3,
            )
            snippets = [r.get("content", "") for r in results if r.get("content")]
            if snippets:
                knowledge_context = "\n\n相关知识点参考：\n" + "\n---\n".join(snippets)
                knowledge_used = True
        except Exception as e:  # noqa: BLE001
            logger.warning(f"knowledge search failed for generate-problem: {e}")
            knowledge_context = ""
    else:
        logger.info("CHROMA_AVAILABLE is False, generate-problem runs without knowledge base.")

    age_hint = build_age_hint(current_user)

    system_prompt = (
        "你是一位资深 K12 编程教育专家，擅长根据知识点为学生生成原创、有趣且适龄的编程练习题。"
        "请严格只输出一个 JSON 对象，不要包含任何额外解释或 markdown 代码围栏。"
    )
    user_prompt = (
        f"请围绕以下知识点生成一道编程练习题：\n"
        f"知识点名称：{request.knowledge_point_name}\n"
        f"知识点ID：{request.knowledge_point_id}\n\n"
        f"④ 年龄/学段调整：{age_hint}\n"
        f"{knowledge_context}\n\n"
        "要求：\n"
        "1. 题目难度与学生学段匹配，语言鼓励、友好、通俗易懂。\n"
        "2. 包含清晰的题目描述、难度（简单/中等/困难）、可直接运行的 starter_code（Python）、"
        "3-5 个测试用例（每个含 input 与 expected，并标注是否为隐藏用例 hidden）、以及 1-3 条提示。\n"
        "3. starter_code 仅作为学生开始时的占位模板（可含待填空行），**不要**在其中写出完整答案。\n"
        "4. 另外必须提供 reference_code：这是该题目的**完整、可直接运行且正确答案**的参考实现代码"
        "（不是模板，是真正的解题代码），供 AI 辅导时参考。\n"
        "5. 严格返回如下 JSON 结构：\n"
        "{\n"
        '  "title": "题目标题",\n'
        '  "description": "题目描述",\n'
        '  "difficulty": "简单|中等|困难",\n'
        '  "starter_code": "Python 起始代码字符串（占位模板）",\n'
        '  "reference_code": "Python 完整正确答案代码",\n'
        '  "test_cases": [{"input": "...", "expected": "...", "hidden": false}],\n'
        '  "hints": ["提示1", "提示2"]\n'
        "}\n"
        "注意：只输出 JSON，不要任何额外解释或 markdown 围栏。"
    )

    try:
        response = await yuanjing_client.chat_completion(
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            model=settings.MAAS_MODEL,
            temperature=0.8,
            max_tokens=settings.MAAS_MAX_TOKENS,
        )
    except Exception as e:  # noqa: BLE001
        logger.error(f"generate-problem LLM failed: {e}")
        raise HTTPException(status_code=502, detail="题目生成服务暂时不可用，请稍后重试")

    content = response["choices"][0]["message"]["content"]
    problem = _parse_problem_json(content)
    if problem is None:
        raise HTTPException(status_code=502, detail="题目生成结果解析失败，请重试")

    return GenerateProblemResponse(
        knowledge_point_id=request.knowledge_point_id,
        knowledge_point_name=request.knowledge_point_name,
        problem=problem,
        age_hint=age_hint,
        knowledge_used=knowledge_used,
    )
