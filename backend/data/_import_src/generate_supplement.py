"""Generate supplement knowledge points JSON from the recovered 8 source files.

Combines:
  - 4 知识库 HTML files  -> content_type='concept'  (foundational concepts)
  - 4 题库 docx files    -> content_type='practice'  (real exam questions + answers)

Output: ../../data/knowledge/supplement/supplement_knowledge_points.json

The resulting list matches the KnowledgePoint import schema used by
app.services.knowledge_base.create_knowledge_point / batch_import_knowledge_points.

Usage:
  python generate_supplement.py
"""
import os
import json

import _parse_html as html_parser
import _parse_docx as docx_parser

GRADE_LABEL = {
    "primary_low": "小学低年级",
    "primary_high": "小学高年级",
    "middle_school": "初中",
    "high_school": "高中",
}
DIFF_MAP = {"primary_low": 1, "primary_high": 2, "middle_school": 3, "high_school": 4}

HTML_FILES = {
    "知识库_小学低年级.html": "小学低年级",
    "知识库_小学高年级.html": "小学高年级",
    "知识库_初中.html": "初中",
    "知识库_高中.html": "高中",
}
DOCX_FILES = {
    "题库_小学低年级.docx": "小学低年级",
    "题库_小学高年级.docx": "小学高年级",
    "题库_初中.docx": "初中",
    "题库_高中.docx": "高中",
}


def concept_to_kp(c, grade):
    """Map a parsed HTML concept card into a KnowledgePoint dict."""
    parts = [c["content"]]
    if c["key_points"]:
        parts.append("关键点:\n" + "\n".join(f"- {kp}" for kp in c["key_points"]))
    if c["examples"]:
        parts.append("示例:\n" + "\n".join(f"- {e}" for e in c["examples"]))
    if c["fun_fact"]:
        parts.append("趣味知识: " + c["fun_fact"])
    content = "\n\n".join(p for p in parts if p).strip()
    section = c.get("section") or ""
    return {
        "title": c["title"],
        "description": section or (c["fun_fact"][:40] if c["fun_fact"] else None),
        "content": content or c["title"],
        "examples": c["examples"] or None,
        "grade_level": grade,
        "difficulty": DIFF_MAP[grade],
        "topic_layer": 1,
        "subject_area": section or "AI基础概念",
        "tags": [GRADE_LABEL[grade], "概念", section] if section else [GRADE_LABEL[grade], "概念"],
        "content_type": "concept",
    }


def question_to_kp(q, grade):
    """Map a parsed docx question into a KnowledgePoint dict."""
    lines = [q["stem"]]
    if q["options"]:
        lines.append("\n".join(q["options"]))
    if q["answer"]:
        lines.append(f"参考答案：{q['answer']}")
    if q["explanation"]:
        lines.append(f"解析：{q['explanation']}")
    content = "\n".join(lines).strip()
    return {
        "title": f"【{q['type']}】{q['stem'][:40]}",
        "description": f"题型：{q['type']} | 年级：{GRADE_LABEL[grade]}",
        "content": content,
        "examples": None,
        "grade_level": grade,
        "difficulty": DIFF_MAP[grade],
        "topic_layer": q["topic_layer"],
        "subject_area": q["subject_area"],
        "tags": [q["type"], "练习题", GRADE_LABEL[grade]],
        "content_type": "practice",
    }


def main():
    base = os.path.dirname(os.path.abspath(__file__))
    points = []
    stats = {"concept": 0, "practice": 0}

    # HTML concepts
    for fn, gk in HTML_FILES.items():
        r = html_parser.parse_file(os.path.join(base, fn), gk)
        for c in r["points"]:
            if not c["title"]:
                continue
            points.append(concept_to_kp(c, r["grade"]))
            stats["concept"] += 1

    # docx practice questions
    for fn, gk in DOCX_FILES.items():
        r = docx_parser.parse_file(os.path.join(base, fn), gk)
        for q in r["questions"]:
            if not q["stem"]:
                continue
            points.append(question_to_kp(q, r["grade"]))
            stats["practice"] += 1

    # intra-set dedup by (title, grade_level)
    seen = set()
    deduped = []
    skipped = 0
    for p in points:
        key = (p["title"], p["grade_level"])
        if key in seen:
            skipped += 1
            continue
        seen.add(key)
        deduped.append(p)

    out_dir = os.path.normpath(os.path.join(base, "..", "..", "data", "knowledge", "supplement"))
    os.makedirs(out_dir, exist_ok=True)
    out_path = os.path.join(out_dir, "supplement_knowledge_points.json")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(deduped, f, ensure_ascii=False, indent=2)

    print(f"generated={len(deduped)} (concept={stats['concept']}, practice={stats['practice']}), intra-set dups skipped={skipped}")
    print(f"written -> {out_path}")


if __name__ == "__main__":
    main()
