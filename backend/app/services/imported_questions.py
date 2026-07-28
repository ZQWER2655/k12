"""导入题库 -> 闯关测验 适配层

把 data/knowledge/supplement/supplement_knowledge_points.json 中
content_type == "practice" 的题目（来自用户导入的 docx 题库）解析为
闯关测验可用的题目结构（choice / bool），并按学段分组。

只转换可自动判分的题型：
  - 选择题 -> choice（correct_answer 存字母，如 ["B"]）
  - 判断题 -> bool （correct_answer 为 ["True"] / ["False"]）
简答题 / 编程题无法自动判分，跳过。
"""
import json
import os
import re
import logging
from typing import Any, Dict, List, Optional

logger = logging.getLogger(__name__)

IMPORTED_TOPIC_ID = "imported-bank"

# 相对本文件定位数据文件： backend/app/services/ -> backend/data/...
_DATA_PATH = os.path.normpath(
    os.path.join(
        os.path.dirname(__file__),
        "..", "..", "data", "knowledge", "supplement", "supplement_knowledge_points.json",
    )
)

_OPTION_RE = re.compile(r"^\s*([A-Da-d])[\.\uFF0E、．：:]\s*(.+)$")
_ANSWER_RE = re.compile(r"参考答案[:：]\s*(.+)")
_EXPLAIN_RE = re.compile(r"解析[:：]\s*(.+)", re.S)


def _parse_choice(content: str) -> Optional[Dict[str, Any]]:
    lines = [l.strip() for l in content.split("\n") if l.strip()]
    question_lines: List[str] = []
    options: List[str] = []
    correct_letter = None
    explanation = None

    for line in lines:
        if line.startswith("解析"):
            m = _EXPLAIN_RE.search(line)
            if m:
                explanation = m.group(1).strip()
            continue
        if line.startswith("参考答案"):
            m = _ANSWER_RE.search(line)
            if m:
                am = re.search(r"[A-Da-d]", m.group(1))
                if am:
                    correct_letter = am.group(0).upper()
            continue
        om = _OPTION_RE.match(line)
        if om:
            options.append(om.group(2).strip())
        else:
            if not options:  # 选项出现前的都算题干
                question_lines.append(line)

    if not options or correct_letter is None:
        return None

    return {
        "type": "choice",
        "content": " ".join(question_lines).strip(),
        "options": options,
        "correct_answer": [correct_letter],
        "explanation": explanation,
    }


def _parse_bool(content: str) -> Optional[Dict[str, Any]]:
    lines = [l.strip() for l in content.split("\n") if l.strip()]
    question_lines: List[str] = []
    correct = None
    explanation = None

    for line in lines:
        if line.startswith("解析"):
            m = _EXPLAIN_RE.search(line)
            if m:
                explanation = m.group(1).strip()
            continue
        if line.startswith("参考答案"):
            m = _ANSWER_RE.search(line)
            if m:
                txt = m.group(1).strip()
                if any(k in txt for k in ("正确", "对", "是", "√", "True", "true")):
                    correct = "True"
                elif any(k in txt for k in ("错误", "错", "否", "×", "False", "false")):
                    correct = "False"
            continue
        question_lines.append(line)

    if correct is None:
        return None

    return {
        "type": "bool",
        "content": " ".join(question_lines).strip(),
        "options": None,
        "correct_answer": [correct],
        "explanation": explanation,
    }


class ImportedQuestionBank:
    def __init__(self):
        self._by_grade: Dict[str, List[Dict[str, Any]]] = {}
        self._loaded = False

    def _load(self):
        if self._loaded:
            return
        self._loaded = True
        try:
            with open(_DATA_PATH, "r", encoding="utf-8") as f:
                data = json.load(f)
        except Exception as e:
            logger.warning(f"导入题库文件读取失败: {e}")
            return

        for item in data:
            if item.get("content_type") != "practice":
                continue
            title = item.get("title", "")
            content = item.get("content", "")
            grade = item.get("grade_level")
            if not grade or not content:
                continue

            q = None
            if title.startswith("【选择题】"):
                q = _parse_choice(content)
            elif title.startswith("【判断题】"):
                q = _parse_bool(content)
            # 简答题 / 编程题不入闯关测验

            if not q or not q.get("content"):
                continue

            q["difficulty"] = item.get("difficulty", 1)
            q["score"] = 10
            self._by_grade.setdefault(grade, []).append(q)

        counts = {g: len(v) for g, v in self._by_grade.items()}
        logger.info(f"导入题库解析完成：{counts}")

    def has_questions(self, grade_level: str) -> bool:
        self._load()
        return len(self._by_grade.get(grade_level, [])) > 0

    def get_questions(self, grade_level: str) -> List[Dict[str, Any]]:
        self._load()
        # 返回副本，避免调用方修改缓存
        return [dict(q) for q in self._by_grade.get(grade_level, [])]

    def get_topic(self, grade_level: str) -> Optional[Dict[str, Any]]:
        self._load()
        n = len(self._by_grade.get(grade_level, []))
        if n == 0:
            return None
        levels = max(1, min(5, (n + 4) // 5))
        return {
            "id": IMPORTED_TOPIC_ID,
            "name": "我的题库",
            "description": f"来自你导入题库的真实题目（共 {n} 题）",
            "unlock_stars": 0,
            "levels": levels,
        }


# [题目入库] 把系统补充题库（supplement）按 user_id 物化到用户表，首次访问时调用
def sync_user_questions(db, user_id: str, grade_level: str) -> int:
    from app.models.quiz import UserQuizQuestion  # 延迟导入避免循环

    existing = (
        db.query(UserQuizQuestion)
        .filter_by(user_id=user_id, grade_level=grade_level)
        .first()
    )
    if existing:
        return 0
    bank = ImportedQuestionBank()
    bank._load()
    items = bank._by_grade.get(grade_level, [])
    count = 0
    for i, q in enumerate(items):
        ca = q.get("correct_answer")
        answer = str(ca[0]) if isinstance(ca, list) and ca else (str(ca) if ca is not None else "")
        db.add(
            UserQuizQuestion(
                user_id=user_id,
                grade_level=grade_level,
                level=1,
                type=q.get("type", "choice"),
                question_text=q.get("content", ""),
                options=q.get("options") or [],
                answer=answer,
                explanation=q.get("explanation", ""),
                difficulty=q.get("difficulty", 1),
                order=i + 1,
            )
        )
        count += 1
    db.commit()
    return count


imported_bank = ImportedQuestionBank()
