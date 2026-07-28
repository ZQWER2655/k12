"""错题本智能服务

基于错题本的三大能力：
1. generate_daily_practice —— 由错题知识点出发，结合知识库（KB）语义检索，
   用 AI 生成"相关类似题目"作为每日练习（而非简单重做原题）。
2. generate_weekly_plan —— 基于错题薄弱点，用 AI 生成个性化一周学习计划。
3. get_weak_points —— 聚合错题本薄弱知识点/错误类型，供学情报告与计划使用。

设计原则：KB / MaaS 不可用时优雅降级（模板化输出），不让接口 5xx。
"""
from typing import Dict, List, Any, Optional
from sqlalchemy.orm import Session
from collections import Counter
import json
import logging

from app.models.error_book import ErrorBookItem
from app.models.user import User
from app.core.maas_client import yuanjing_client
from app.core.config import settings
from app.services.knowledge_base import semantic_search, CHROMA_AVAILABLE

logger = logging.getLogger(__name__)

# 学段语气/难度提示（与 coding 模块保持一致的学段自适应思路）
_GRADE_HINT = {
    "primary_low": "面向小学低年级（约 7-9 岁），用最生活化、具象的例子，短句、鼓励，避免抽象术语。",
    "primary_high": "面向小学高年级（约 10-12 岁），可用简单类比逐步引入概念，语言活泼友好。",
    "middle_school": "面向初中生（约 13-15 岁），可引入基本编程概念与少量数学，讲清原理。",
    "high_school": "面向高中生（约 16-18 岁），可用更严谨的表述与稍复杂的逻辑，适度拓展。",
}


def _grade_hint(grade_level: Optional[str]) -> str:
    return _GRADE_HINT.get(grade_level or "", "面向 K12 中小学生，请用适龄、鼓励性的语言。")


def _extract_json_array(text: str) -> Optional[List[Any]]:
    """从模型返回中稳健解析 JSON 数组（兼容 ```json 围栏与多余文字）。"""
    if not text:
        return None
    s = text.strip()
    if s.startswith("```"):
        s = s.split("\n", 1)[1] if "\n" in s else s
        if s.endswith("```"):
            s = s[:-3]
        s = s.strip()
    # 直接尝试
    try:
        val = json.loads(s)
        return val if isinstance(val, list) else None
    except json.JSONDecodeError:
        pass
    # 截取首个 [ 到最后一个 ]
    start = s.find("[")
    end = s.rfind("]")
    if start != -1 and end != -1 and end > start:
        try:
            val = json.loads(s[start:end + 1])
            return val if isinstance(val, list) else None
        except json.JSONDecodeError:
            return None
    return None


def get_weak_points(db: Session, user_id: int, limit: int = 8) -> Dict[str, Any]:
    """聚合错题本薄弱点：按知识点频次、错误类型分布、待复习数量。

    返回结构供学情报告与一周计划共用。
    """
    items = db.query(ErrorBookItem).filter(ErrorBookItem.user_id == user_id).all()
    kp_counter: Counter = Counter()
    type_counter: Counter = Counter()
    source_counter: Counter = Counter()
    unreviewed_kp: Counter = Counter()
    for it in items:
        kp = it.knowledge_point or "未分类"
        kp_counter[kp] += 1
        type_counter[it.error_type or "unknown"] += 1
        source_counter[it.source or "manual"] += 1
        if not it.reviewed:
            unreviewed_kp[kp] += 1

    weak = [
        {"knowledge_point": kp, "total": cnt, "unreviewed": unreviewed_kp.get(kp, 0)}
        for kp, cnt in kp_counter.most_common(limit)
    ]
    return {
        "total_errors": len(items),
        "unreviewed": sum(1 for i in items if not i.reviewed),
        "reviewed": sum(1 for i in items if i.reviewed),
        "weak_points": weak,
        "by_error_type": dict(type_counter),
        "by_source": dict(source_counter),
    }


async def _kb_context(knowledge_point: str, grade_level: Optional[str]) -> str:
    """从知识库检索与知识点相关的内容片段（不可用时返回空）。"""
    if not CHROMA_AVAILABLE:
        return ""
    try:
        results = await semantic_search(knowledge_point, grade_level=grade_level, n_results=2)
        snippets = [r.get("content", "") for r in results if r.get("content")]
        if snippets:
            return "\n---\n".join(s[:300] for s in snippets)
    except Exception as e:  # noqa: BLE001
        logger.warning(f"KB search failed for daily-practice kp={knowledge_point}: {e}")
    return ""


async def generate_daily_practice(
    db: Session,
    user: User,
    per_kp: int = 2,
    max_kp: int = 3,
) -> Dict[str, Any]:
    """根据错题本生成"每日练习"：围绕未复习错题的知识点，结合 KB，AI 生成相似题。

    返回 { practice: [ {knowledge_point, source_question, kb_excerpt, questions:[...]} ],
           knowledge_points: [...], total_questions: int, ai_used: bool, fallback: bool }
    """
    # 取未复习错题，按知识点分组（按出现频次排序，优先攻克高频薄弱点）
    items = db.query(ErrorBookItem).filter(
        ErrorBookItem.user_id == user.id,
        ErrorBookItem.reviewed == False,  # noqa: E712
    ).order_by(ErrorBookItem.created_at.desc()).all()

    if not items:
        return {
            "practice": [],
            "knowledge_points": [],
            "total_questions": 0,
            "ai_used": False,
            "fallback": False,
            "message": "暂无待复习的错题，去闯关或编程练习积累错题吧",
        }

    kp_items: Dict[str, List[ErrorBookItem]] = {}
    for it in items:
        kp = it.knowledge_point or "综合"
        kp_items.setdefault(kp, []).append(it)
    # 高频优先
    ordered_kps = sorted(kp_items.keys(), key=lambda k: -len(kp_items[k]))[:max_kp]

    grade_level = getattr(user, "grade_level", None)
    practice: List[Dict[str, Any]] = []
    total_questions = 0
    ai_used = False
    any_fallback = False

    for kp in ordered_kps:
        group = kp_items[kp]
        source_q = group[0]
        kb_text = await _kb_context(kp, grade_level)
        questions = await _generate_similar_questions(
            knowledge_point=kp,
            source_item=source_q,
            kb_text=kb_text,
            grade_level=grade_level,
            count=per_kp,
        )
        if questions:
            ai_used = True
        else:
            any_fallback = True
            questions = _fallback_questions(source_q)
        total_questions += len(questions)
        practice.append({
            "knowledge_point": kp,
            "source_question": source_q.question_content,
            "kb_excerpt": kb_text[:200] if kb_text else None,
            "questions": questions,
        })

    return {
        "practice": practice,
        "knowledge_points": ordered_kps,
        "total_questions": total_questions,
        "ai_used": ai_used,
        "fallback": any_fallback,
    }


async def _generate_similar_questions(
    knowledge_point: str,
    source_item: ErrorBookItem,
    kb_text: str,
    grade_level: Optional[str],
    count: int = 2,
) -> List[Dict[str, Any]]:
    """调用 AI 围绕知识点生成相似练习题；失败返回 []。"""
    kb_section = f"\n\n知识库参考：\n{kb_text}" if kb_text else ""
    prompt = (
        f"你是一位 K12 出题老师。{_grade_hint(grade_level)}\n\n"
        f"学生在以下题目上出错了：\n"
        f"原题：{source_item.question_content}\n"
        f"学生的错误答案：{source_item.user_answer or '未作答'}\n"
        f"正确答案：{source_item.correct_answer or '略'}\n"
        f"涉及知识点：{knowledge_point}{kb_section}\n\n"
        f"请围绕知识点「{knowledge_point}」出 {count} 道与原题**类似但不相同**的练习题，"
        f"帮助学生巩固该知识点。题型可以是选择题/判断题/填空题，难度适中。\n"
        f"严格只返回一个 JSON 数组，不要任何额外解释或 markdown 围栏。每道题结构如下：\n"
        f'[{{"type": "choice|bool|fill", "question": "题干", '
        f'"options": ["A. ...", "B. ..."], "answer": "正确答案", "explanation": "简明解析"}}]\n'
        f"说明：choice 需提供 options；bool 的 answer 为「正确」或「错误」；fill 的 answer 为填空答案。"
    )
    try:
        resp = await yuanjing_client.chat_completion(
            messages=[{"role": "user", "content": prompt}],
            model=settings.MAAS_MODEL,
            temperature=0.7,
            max_tokens=settings.MAAS_MAX_TOKENS,
        )
        content = resp["choices"][0]["message"]["content"]
        arr = _extract_json_array(content) or []
        questions: List[Dict[str, Any]] = []
        for q in arr:
            if not isinstance(q, dict) or not q.get("question"):
                continue
            questions.append({
                "type": q.get("type", "choice"),
                "question": q.get("question"),
                "options": q.get("options") or [],
                "answer": q.get("answer"),
                "explanation": q.get("explanation"),
            })
        return questions[:count]
    except Exception as e:  # noqa: BLE001
        logger.warning(f"AI similar-question generation failed kp={knowledge_point}: {e}")
        return []


def _fallback_questions(source_item: ErrorBookItem) -> List[Dict[str, Any]]:
    """AI 不可用时的降级：把原题作为巩固题返回（标注为重做）。"""
    return [{
        "type": "review",
        "question": source_item.question_content,
        "options": [],
        "answer": source_item.correct_answer,
        "explanation": source_item.notes,
        "is_original": True,
    }]


async def generate_weekly_plan(db: Session, user: User) -> Dict[str, Any]:
    """基于错题本薄弱点，AI 生成个性化一周学习计划。

    返回 { weak_points, by_error_type, plan_markdown, generated_at, ai_used, fallback }。
    AI 不可用时用规则模板生成计划。
    """
    from datetime import datetime

    analysis = get_weak_points(db, user.id)
    grade_level = getattr(user, "grade_level", None)
    weak = analysis["weak_points"]

    if not weak:
        return {
            **analysis,
            "plan_markdown": "",
            "generated_at": datetime.utcnow().strftime("%Y-%m-%d %H:%M"),
            "ai_used": False,
            "fallback": False,
            "message": "错题本为空，先去闯关或编程练习积累错题，再生成专属学习计划",
        }

    weak_desc = "、".join(
        f"「{w['knowledge_point']}」（错 {w['total']} 题，待复习 {w['unreviewed']}）" for w in weak
    )
    type_desc = "、".join(f"{k} {v} 题" for k, v in analysis["by_error_type"].items())

    prompt = (
        f"你是一位 K12 学习规划师。{_grade_hint(grade_level)}\n\n"
        f"请根据学生的错题本，为其量身定制一个 **7 天** 个性化学习计划。\n\n"
        f"学生错题薄弱点：{weak_desc}\n"
        f"错误类型分布：{type_desc}\n"
        f"错题总数：{analysis['total_errors']}，待复习：{analysis['unreviewed']}\n\n"
        f"要求：\n"
        f"1. 用 Markdown 输出，包含标题与每天的小节（第 1 天 ～ 第 7 天）。\n"
        f"2. 每天聚焦 1-2 个薄弱知识点，给出：复习目标、具体任务（如重做几道错题、做几道相似练习）、"
        f"以及一句鼓励的话。\n"
        f"3. 计划要循序渐进：前 3 天集中攻克最高频薄弱点，中间 2 天巩固，最后 2 天综合检测与回顾。\n"
        f"4. 语言适龄、积极、可执行；不要编造不存在的数据。\n"
    )
    try:
        resp = await yuanjing_client.chat_completion(
            messages=[{"role": "user", "content": prompt}],
            model=settings.MAAS_MODEL,
            temperature=0.7,
            max_tokens=settings.MAAS_MAX_TOKENS,
        )
        plan_md = resp["choices"][0]["message"]["content"] or ""
        if plan_md.strip():
            return {
                **analysis,
                "plan_markdown": plan_md,
                "generated_at": datetime.utcnow().strftime("%Y-%m-%d %H:%M"),
                "ai_used": True,
                "fallback": False,
            }
    except Exception as e:  # noqa: BLE001
        logger.warning(f"AI weekly-plan generation failed: {e}")

    # 规则模板降级
    return {
        **analysis,
        "plan_markdown": _template_weekly_plan(weak),
        "generated_at": datetime.utcnow().strftime("%Y-%m-%d %H:%M"),
        "ai_used": False,
        "fallback": True,
    }


def _template_weekly_plan(weak: List[Dict[str, Any]]) -> str:
    """无 AI 时的一周计划模板（基于真实薄弱点，非编造数据）。"""
    lines = ["# 一周错题攻克计划", ""]
    if not weak:
        return "\n".join(lines + ["暂无薄弱知识点。"])
    days = 7
    for d in range(1, days + 1):
        w = weak[(d - 1) % len(weak)]
        kp = w["knowledge_point"]
        if d <= 3:
            task = f"集中攻克「{kp}」：重做该知识点 {min(w['unreviewed'] or w['total'], 5)} 道错题，再做 2 道相似练习。"
        elif d <= 5:
            task = f"巩固「{kp}」：复习解析，标记已掌握，并做 1-2 道相似题检验。"
        else:
            task = f"综合回顾「{kp}」：自测是否真正掌握，未掌握的加入下周计划。"
        lines.append(f"## 第 {d} 天")
        lines.append(f"- 目标：{kp}")
        lines.append(f"- 任务：{task}")
        lines.append(f"- 加油：坚持就是进步！")
        lines.append("")
    return "\n".join(lines)
