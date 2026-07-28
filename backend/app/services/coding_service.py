from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
import json
import os
import random
from pathlib import Path

from app.models.user import User
from app.services.code_executor import code_executor
from app.core.maas_client import yuanjing_client
from app.core.config import settings

DATA_DIR = Path(__file__).resolve().parent.parent.parent / "data" / "exercises"

# 学段自适应：不同学段的讲解/提示语气与深度（赛题①学段自适应）
_GRADE_TONE = {
    "primary_low": "面向小学低年级（约 7-9 岁），用最生活化、具象的比喻，短句、鼓励，避免专业术语。",
    "primary_high": "面向小学高年级（约 10-12 岁），可用简单类比逐步引入概念，语言活泼友好。",
    "middle_school": "面向初中生（约 13-15 岁），可引入基本编程概念与少量数学，讲清原理。",
    "high_school": "面向高中生（约 16-18 岁），可用更严谨的表述与稍复杂的逻辑，适度拓展。",
}


def _grade_tone(grade_level: Optional[str]) -> str:
    return _GRADE_TONE.get(grade_level or "", "面向 K12 中小学生，请用适龄、鼓励性的语言。")


def ensure_exercises_data():
    if not DATA_DIR.exists():
        DATA_DIR.mkdir(parents=True, exist_ok=True)
    # 模拟测试假数据已移除，后续对接真实数据源


def get_category(title: str) -> str:
    if "Hello" in title or "打印" in title:
        return "基础"
    elif "和" in title or "积" in title or "平均分" in title or "计算" in title:
        return "运算"
    elif "图" in title or "面积" in title:
        return "图形"
    elif "循环" in title or "遍历" in title or "1到" in title:
        return "循环"
    elif "判断" in title or "猜" in title or "大小" in title:
        return "条件判断"
    elif "排序" in title or "搜索" in title or "算法" in title or "动态规划" in title:
        return "算法"
    elif "函数" in title:
        return "函数"
    elif "字符串" in title:
        return "字符串"
    elif "列表" in title:
        return "列表"
    elif "神经" in title or "网络" in title or "回归" in title or "机器学习" in title:
        return "机器学习"
    elif "斐波那契" in title or "阶乘" in title or "质数" in title:
        return "数学"
    else:
        return "基础"


def load_exercises(grade_level: Optional[str] = None) -> List[Dict[str, Any]]:
    ensure_exercises_data()
    
    exercises = []
    
    if not DATA_DIR.exists():
        return exercises
    
    for json_file in DATA_DIR.glob("*.json"):
        try:
            with open(json_file, "r", encoding="utf-8") as f:
                data = json.load(f)
                exercises.extend(data)
        except Exception as e:
            print(f"Error loading {json_file.name}: {e}")
    
    if grade_level:
        exercises = [e for e in exercises if e["grade_level"] == grade_level]
    
    return exercises


def get_exercise_by_id(exercise_id: str) -> Optional[Dict[str, Any]]:
    exercises = load_exercises()
    return next((e for e in exercises if e["id"] == exercise_id), None)


async def run_code(code: str, stdin: str = "") -> Dict[str, Any]:
    return await code_executor.run_python_code(code, stdin)


async def submit_code(exercise_id: str, code: str) -> Dict[str, Any]:
    exercise = get_exercise_by_id(exercise_id)
    if not exercise:
        return {"success": False, "error": "练习不存在"}
    
    test_cases = exercise["test_cases"]
    return await code_executor.run_test_cases(code, test_cases)


async def get_ai_hint(
    exercise_id: str, code: Optional[str] = "", grade_level: Optional[str] = None,
    reference_code: str = "",
) -> Dict[str, Any]:
    exercise = get_exercise_by_id(exercise_id)
    if not exercise:
        return {"success": False, "error": "练习不存在"}
    # [⑤] 优先调用 MaaS 生成智能提示；失败时降级到题目预设 hints / 代码错误分析
    try:
        prompt = (
            f"你是一位编程辅导老师。{_grade_tone(grade_level)}\n"
            f"题目：{exercise.get('title')}。\n"
            f"题目描述：{exercise.get('description', '')}\n"
        )
        if code:
            prompt += f"学生当前代码：\n{code}\n"
        if reference_code:
            prompt += (
                f"参考标准答案：\n{reference_code}\n"
                "请参考标准答案，针对学生当前代码给出简洁提示，引导学生自己发现问题，"
                "**不要直接给出完整答案或完整实现**，只点出思路方向。\n"
            )
        elif code:
            prompt += "请针对这段代码给出简洁提示，引导学生自己发现问题，不要直接给完整答案。"
        else:
            prompt += "请给学生一个引导性的解题思路提示。"
        resp = await yuanjing_client.chat_completion(
            messages=[{"role": "user", "content": prompt}],
            model=settings.MAAS_MODEL,
            temperature=0.6,
            max_tokens=settings.MAAS_MAX_TOKENS,
        )
        hint = resp["choices"][0]["message"]["content"] or ""
        if hint:
            return {"success": True, "hint": hint, "type": "ai"}
    except Exception as e:
        print(f"AI hint failed: {e}")
    hints = exercise.get("hints", [])
    if code:
        analysis = analyze_code_error(code, exercise)
        if analysis:
            return {"success": True, "hint": analysis, "type": "error_analysis"}
    hint = random.choice(hints) if hints else "继续加油，你可以的！"
    return {"success": True, "hint": hint, "type": "general"}


def analyze_code_error(code: str, exercise: Dict[str, Any]) -> Optional[str]:
    error_patterns = {
        "IndentationError": "代码缩进不正确，请检查缩进是否使用了4个空格",
        "SyntaxError": "语法错误，请检查括号是否匹配，冒号是否遗漏",
        "NameError": "变量未定义，请确保所有使用的变量都已正确声明",
        "TypeError": "类型错误，请检查变量类型是否正确",
        "IndexError": "索引越界，请检查列表索引是否正确",
        "ZeroDivisionError": "除以零错误，请确保分母不为零",
        "print(": "使用print()函数时，记得在字符串外面加上引号",
        "input(": "使用input()函数获取用户输入时，可以用int()或float()转换类型",
        "for ": "使用for循环时，记得在冒号后换行并缩进",
        "if ": "使用if语句时，记得在条件后加上冒号并缩进",
    }
    
    for pattern, message in error_patterns.items():
        if pattern.lower() in code.lower():
            return message
    
    return None


async def get_knowledge_explanation(
    exercise_id: str, grade_level: Optional[str] = None
) -> Dict[str, Any]:
    exercise = get_exercise_by_id(exercise_id)
    if not exercise:
        return {"success": False, "error": "练习不存在"}
    # [⑥] 优先调用 MaaS 生成知识点讲解；失败时降级到动态说明(基于题目真实字段)
    try:
        prompt = (
            f"请详细讲解这道编程题涉及的知识点：{exercise.get('title')}。\n"
            f"题目描述：{exercise.get('description', '')}\n"
            f"分类：{exercise.get('category', '')}\n"
            f"讲解要求：{_grade_tone(grade_level)}\n"
            "请给出概念说明、原理、示例代码和关键要点，使用中文，Markdown 格式。"
        )
        resp = await yuanjing_client.chat_completion(
            messages=[{"role": "user", "content": prompt}],
            model=settings.MAAS_MODEL,
            temperature=0.5,
            max_tokens=settings.MAAS_MAX_TOKENS,
        )
        content = resp["choices"][0]["message"]["content"] or ""
        if content:
            return {
                "success": True,
                "explanation": {
                    "concept": exercise.get("title", "知识点"),
                    "explanation": content,
                    "example": exercise.get("code_template", ""),
                },
            }
    except Exception as e:
        print(f"AI explanation failed: {e}")
    # 降级说明(基于题目真实字段,非伪造)
    default_explanation = {
        "concept": exercise["title"],
        "explanation": f"这是一道关于{exercise['category']}的练习题。{exercise['description']}",
        "example": exercise["code_template"],
    }
    return {"success": True, "explanation": default_explanation}
