"""导入知识库与题库到 K12 项目

- 知识库 HTML（知识库_*_AI与编程.html）
    → KnowledgePoint 表 + Chroma 向量库（可被 /knowledge/* 检索）
- 题库 DOCX（题库_*_AI与编程.docx）
    → 选择题/判断题：写入 backend/data/knowledge/supplement/supplement_knowledge_points.json
       （被 quiz 闯关游戏的「我的题库」主题消费）
    → 简答题/编程题：写入 KnowledgePoint（content_type=practice），可被知识库检索

用法：
    cd backend
    python scripts/import_knowledge_bank.py
"""
import os
import sys
import json
import asyncio
import logging
import re

# 让脚本能 import app 包
BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BACKEND_DIR)

from lxml import html as lh
import docx

from app.db.database import SessionLocal
from app.services.knowledge_base import create_knowledge_point, build_document_text
from app.models.knowledge_point import KnowledgePoint

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger("import_kb")

SRC_DIR = r"C:\Users\LENOVO\WorkBuddy\2026-07-23-19-08-16\output"
SUPPLEMENT_PATH = os.path.join(
    BACKEND_DIR, "data", "knowledge", "supplement", "supplement_knowledge_points.json"
)

GRADE_MAP = {
    "小学低年级": "primary_low",
    "小学高年级": "primary_high",
    "初中": "middle_school",
    "高中": "high_school",
}

# ---------------------------------------------------------------------------
# 通用：文件名 → 学段
# ---------------------------------------------------------------------------
def grade_from_filename(name: str) -> str:
    for cn, code in GRADE_MAP.items():
        if cn in name:
            return code
    return "middle_school"


def layer_and_subject(subject: str):
    """学科标题 → (topic_layer, subject_area)。"""
    if "编程" in subject:
        return 2, subject
    return 1, subject  # 人工智能基础/技术/前沿 都归为基础概念层


# ---------------------------------------------------------------------------
# 1) 知识库 HTML → KnowledgePoint
# ---------------------------------------------------------------------------
_KP_TITLE_RE = re.compile(r"^\s*\d+\.\s*(.*)$")
_OPTION_RE = re.compile(r"^\s*([A-Da-d])[\.\uFF0E、．：:]\s*(.+)$")


def parse_knowledge_html(path: str, grade: str):
    with open(path, "r", encoding="utf-8") as f:
        doc = lh.fromstring(f.read())

    points = []
    current_subject = None
    current_layer = 1

    # 按文档顺序遍历 subject-title 与 kp-card
    nodes = doc.xpath("//h2[@class='subject-title'] | //div[@class='kp-card']")
    for node in nodes:
        if node.tag == "h2":
            current_subject = node.text_content().strip()
            current_layer, _ = layer_and_subject(current_subject)
            continue
        if node.tag == "div" and node.get("class") == "kp-card":
            title_el = node.xpath(".//div[@class='kp-title']")
            if not title_el:
                continue
            raw_title = title_el[0].text_content().strip()
            m = _KP_TITLE_RE.match(raw_title)
            title = m.group(1).strip() if m else raw_title

            content_el = node.xpath(".//div[@class='kp-content']")
            content_parts = []
            if content_el:
                for p in content_el[0].xpath(".//p | .//pre"):
                    txt = p.text_content().strip()
                    if txt:
                        content_parts.append(txt)
            content = "\n\n".join(content_parts)

            # 生活实例 / 关键要点
            examples = []
            for li in node.xpath(".//div[contains(@class,'kp-examples')]//li"):
                t = li.text_content().strip()
                if t:
                    examples.append(t)
            key_points = []
            for li in node.xpath(".//div[contains(@class,'kp-key-points')]//li"):
                t = li.text_content().strip()
                if t:
                    key_points.append(t)

            description = content_parts[0][:120] if content_parts else title
            tags = [current_subject, grade]

            points.append({
                "title": title,
                "description": description,
                "content": content,
                "examples": examples or None,
                "grade_level": grade,
                "difficulty": current_layer,
                "topic_layer": current_layer,
                "subject_area": current_subject,
                "tags": tags,
                "content_type": "concept",
                "prerequisites": key_points or None,
            })
    return points


# ---------------------------------------------------------------------------
# 2) 题库 DOCX → 选择/判断(补充JSON) + 简答/编程(知识库practice)
# ---------------------------------------------------------------------------
_SEP_RE = re.compile(r"^─+$")
_HEAD_RE = re.compile(r"^第\s*(\d+)\s*题\s*$")
_TYPE_RE = re.compile(r"^【\s*(选择题|判断题|简答题|编程题)\s*】\s*$")
_REF_RE = re.compile(r"^参考答案[:：]\s*(.+)$")
_EXPL_RE = re.compile(r"^解析[:：]\s*(.+)$")


def parse_question_bank_docx(path: str, grade: str):
    d = docx.Document(path)
    paras = [p.text for p in d.paragraphs]

    choice_items = []   # → supplement JSON
    practice_points = []  # → KnowledgePoint (practice)

    current_subject = None
    current_layer = 1
    q = None  # 当前题目缓冲

    def finalize(q):
        if not q or not q.get("stem"):
            return
        qtype = q["type"]
        stem = q["stem"].strip()
        options = q["options"]
        answer = q["answer"]
        explanation = q.get("explanation", "").strip()

        if qtype == "选择题" and options and answer:
            content = stem + "\n" + "\n".join(options) + f"\n参考答案：{answer}\n解析：{explanation}"
            choice_items.append({
                "title": f"【选择题】{stem}",
                "content": content,
                "grade_level": grade,
                "difficulty": q["difficulty"],
                "topic_layer": current_layer,
                "subject_area": current_subject or "人工智能基础",
                "content_type": "practice",
                "tags": [current_subject or "", grade],
            })
        elif qtype == "判断题" and answer:
            content = stem + f"\n参考答案：{answer}\n解析：{explanation}"
            choice_items.append({
                "title": f"【判断题】{stem}",
                "content": content,
                "grade_level": grade,
                "difficulty": q["difficulty"],
                "topic_layer": current_layer,
                "subject_area": current_subject or "人工智能基础",
                "content_type": "practice",
                "tags": [current_subject or "", grade],
            })
        elif qtype in ("简答题", "编程题"):
            full = stem
            if options:
                full += "\n" + "\n".join(options)
            if answer:
                full += f"\n参考答案：{answer}"
            if explanation:
                full += f"\n解析：{explanation}"
            practice_points.append({
                "title": stem[:60],
                "description": f"{qtype}（{current_subject or ''}）",
                "content": full,
                "examples": None,
                "grade_level": grade,
                "difficulty": q["difficulty"],
                "topic_layer": current_layer,
                "subject_area": current_subject or "人工智能基础",
                "tags": [current_subject or "", grade, qtype],
                "content_type": "practice",
                "prerequisites": None,
            })

    idx_in_subject = 0
    for raw in paras:
        line = raw.strip()
        if not line:
            continue
        # Heading 1 = 学科
        # python-docx 的 Heading 1 没有单独暴露，用文本特征判断
        if line.endswith("练习题") or line in ("人工智能基础", "编程基础", "人工智能技术", "人工智能前沿", "编程进阶"):
            if line.endswith("练习题"):
                line = line[:-3]
            current_subject = line
            current_layer, _ = layer_and_subject(line)
            idx_in_subject = 0
            continue
        if _SEP_RE.match(line):
            continue
        mh = _HEAD_RE.match(line)
        if mh:
            finalize(q)
            idx_in_subject += 1
            q = {
                "type": None,
                "stem": "",
                "options": [],
                "answer": None,
                "explanation": "",
                "difficulty": 1 + (idx_in_subject % 3),
            }
            continue
        if q is None:
            continue
        mt = _TYPE_RE.match(line)
        if mt:
            q["type"] = mt.group(1)
            continue
        mr = _REF_RE.match(line)
        if mr:
            val = mr.group(1).strip()
            if q["type"] == "选择题":
                lm = re.search(r"[A-Da-d]", val)
                q["answer"] = lm.group(0).upper() if lm else None
            else:
                if any(k in val for k in ("正确", "对", "是", "√")):
                    q["answer"] = "正确"
                elif any(k in val for k in ("错误", "错", "否", "×")):
                    q["answer"] = "错误"
            continue
        me = _EXPL_RE.match(line)
        if me:
            q["explanation"] = me.group(1).strip()
            continue
        # 其余：选项 or 题干
        om = _OPTION_RE.match(line)
        if om and q["type"] == "选择题":
            q["options"].append(f"{om.group(1)}. {om.group(2).strip()}")
        else:
            if not q["stem"]:
                q["stem"] = line
            else:
                q["stem"] += " " + line
    finalize(q)

    return choice_items, practice_points


# ---------------------------------------------------------------------------
# 写入
# ---------------------------------------------------------------------------
async def import_all(db):
    # 1) 知识库 HTML
    kb_files = [f for f in os.listdir(SRC_DIR) if f.startswith("知识库_") and f.endswith(".html")]
    total_kp = 0
    for f in sorted(kb_files):
        grade = grade_from_filename(f)
        pts = parse_knowledge_html(os.path.join(SRC_DIR, f), grade)
        for data in pts:
            exists = db.query(KnowledgePoint).filter(
                KnowledgePoint.grade_level == data["grade_level"],
                KnowledgePoint.title == data["title"],
                KnowledgePoint.subject_area == data["subject_area"],
            ).first()
            if exists:
                logger.info(f"跳过已存在知识点: [{grade}] {data['title']}")
                continue
            await create_knowledge_point(db, data)
            total_kp += 1
        logger.info(f"知识库 {f}: 解析 {len(pts)} 条，新增 {total_kp}（累计）")

    # 2) 题库 DOCX
    qb_files = [f for f in os.listdir(SRC_DIR) if f.startswith("题库_") and f.endswith(".docx")]
    all_choice = []
    all_practice = []
    for f in sorted(qb_files):
        grade = grade_from_filename(f)
        choice_items, practice_points = parse_question_bank_docx(os.path.join(SRC_DIR, f), grade)
        all_choice.extend(choice_items)
        for data in practice_points:
            exists = db.query(KnowledgePoint).filter(
                KnowledgePoint.grade_level == data["grade_level"],
                KnowledgePoint.title == data["title"],
                KnowledgePoint.subject_area == data["subject_area"],
            ).first()
            if exists:
                continue
            await create_knowledge_point(db, data)
            all_practice.append(data)
        logger.info(f"题库 {f}: 选择/判断 {len(choice_items)} 题，简答/编程 {len(practice_points)} 题")

    # 3) 合并写入 supplement JSON（选择题/判断题 用于闯关游戏「我的题库」）
    os.makedirs(os.path.dirname(SUPPLEMENT_PATH), exist_ok=True)
    existing = []
    if os.path.exists(SUPPLEMENT_PATH):
        try:
            with open(SUPPLEMENT_PATH, "r", encoding="utf-8") as fh:
                existing = json.load(fh)
        except Exception:
            existing = []
    seen = {(e.get("grade_level"), e.get("title")) for e in existing}
    added = 0
    for item in all_choice:
        key = (item["grade_level"], item["title"])
        if key in seen:
            continue
        existing.append(item)
        seen.add(key)
        added += 1
    with open(SUPPLEMENT_PATH, "w", encoding="utf-8") as fh:
        json.dump(existing, fh, ensure_ascii=False, indent=2)
    logger.info(f"supplement_knowledge_points.json: 现有 {len(existing)} 条，本次新增 {added} 条选择题/判断题")

    return total_kp, len(all_choice), len(all_practice), added


async def main():
    db = SessionLocal()
    try:
        kp, choice, practice, added = await import_all(db)
        logger.info(
            f"完成：知识库新增 {kp} 条；题库选择/判断 {choice} 题（写入补充JSON {added} 条）；"
            f"简答/编程写入知识库 {practice} 条。"
        )
    finally:
        db.close()


if __name__ == "__main__":
    asyncio.run(main())
