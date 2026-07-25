from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
import json
import logging
import os
from pathlib import Path

from app.core.config import settings
from app.core.maas_client import yuanjing_client
from app.db.database import get_db
from app.models.user import User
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

@router.post("/submit", response_model=SubmitCodeResponse)
async def submit_code_endpoint(
    request: SubmitCodeRequest,
    current_user: User = Depends(get_current_user)
):
    exercise = get_exercise_by_id(request.exercise_id)
    
    if not exercise:
        raise HTTPException(status_code=404, detail="练习不存在")
    
    test_cases = exercise["test_cases"]
    result = await code_executor.run_test_cases(request.code, test_cases)
    
    import random
    encouragement = random.choice(encouragements) if result["all_passed"] else None
    
    return {
        "success": result["all_passed"],
        "total_cases": result["total_cases"],
        "passed_cases": result["passed_cases"],
        "failed_cases": result["failed_cases"],
        "results": result["results"],
        "all_passed": result["all_passed"],
        "encouragement": encouragement
    }

@router.post("/hint")
async def get_hint_endpoint(
    request: HintRequest,
    current_user: User = Depends(get_current_user)
):
    result = await get_ai_hint(
        request.exercise_id, request.code,
        grade_level=getattr(current_user, "grade_level", None),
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
        "3. 严格返回如下 JSON 结构：\n"
        "{\n"
        '  "title": "题目标题",\n'
        '  "description": "题目描述",\n'
        '  "difficulty": "简单|中等|困难",\n'
        '  "starter_code": "Python 起始代码字符串",\n'
        '  "test_cases": [{"input": "...", "expected": "...", "hidden": false}],\n'
        '  "hints": ["提示1", "提示2"]\n'
        "}\n"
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
