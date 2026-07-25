"""Parse 题库 docx files into structured practice questions.

The docx files are parsed directly from word/document.xml (no python-docx
dependency). Each question follows the pattern:

    第N题
    【题型】            # 选择题 / 判断题 / 简答题 / 编程题
    <题干>
    A. ...             # choices only for 选择题
    B. ...
    C. ...
    D. ...
    参考答案：X
    解析：...

This module exposes parse_file(path, grade_key) -> {grade, section, questions[]}.
"""
import re
import html
import zipfile
import os

GRADE_MAP = {
    "小学低年级": "primary_low",
    "小学高年级": "primary_high",
    "初中": "middle_school",
    "高中": "high_school",
}
DIFF_MAP = {"primary_low": 1, "primary_high": 2, "middle_school": 3, "high_school": 4}

# map a docx section header to a topic_layer / subject_area
def _classify_section(section: str):
    s = section or ""
    if "编程" in s or "Python" in s:
        return 2, "编程基础练习"
    if "机器学习" in s or "深度学习" in s or "神经网络" in s:
        return 3, "AI技术练习"
    if "应用" in s or "伦理" in s or "社会" in s or "职业" in s:
        return 4, "AI应用与伦理练习"
    return 1, "AI基础练习"


def _extract_paragraphs(path):
    z = zipfile.ZipFile(path)
    xml = z.read("word/document.xml").decode("utf-8", errors="ignore")
    paras = re.findall(r"<w:p[ >].*?</w:p>", xml, re.S)
    out = []
    for p in paras:
        texts = re.findall(r"<w:t[^>]*>(.*?)</w:t>", p, re.S)
        line = "".join(texts)
        line = re.sub(r"<[^>]+>", "", line)
        line = html.unescape(line)
        line = re.sub(r"\s+", " ", line).strip()
        if line:
            out.append(line)
    return out


def _split_questions(paras):
    """Segment paragraphs into question blocks using '第N题' markers."""
    blocks = []
    cur = None
    for line in paras:
        m = re.match(r"^第\s*(\d+)\s*题\s*$", line)
        if m:
            if cur:
                blocks.append(cur)
            cur = {"num": int(m.group(1)), "lines": []}
        elif cur is not None:
            cur["lines"].append(line)
    if cur:
        blocks.append(cur)
    return blocks


def _parse_block(block):
    lines = block["lines"]
    q = {"num": block["num"], "type": None, "stem": "", "options": [],
         "answer": None, "explanation": None, "raw": lines}

    # first non-empty line should be 【题型】
    idx = 0
    # locate type marker
    type_line = None
    for i, ln in enumerate(lines):
        if ln.startswith("【") and ln.endswith("】"):
            type_line = ln
            idx = i + 1
            break
    if type_line:
        q["type"] = type_line.strip("【】").strip()

    # locate 参考答案 / 解析
    ans_idx = None
    exp_idx = None
    for i, ln in enumerate(lines):
        if ln.startswith("参考答案"):
            ans_idx = i
        elif ln.startswith("解析"):
            exp_idx = i
    if ans_idx is not None:
        # 参考答案：X  or  参考答案：参考答案：X
        raw = lines[ans_idx]
        val = re.sub(r"^参考答案[:：]\s*", "", raw).strip()
        val = re.sub(r"^参考答案[:：]\s*", "", val).strip()  # dedup doubled prefix
        # strip a trailing ``` if present
        val = val.rstrip("`").strip()
        q["answer"] = val
    if exp_idx is not None:
        raw = lines[exp_idx]
        val = re.sub(r"^解析[:：]\s*", "", raw).strip()
        val = val.rstrip("`").strip()
        q["explanation"] = val

    # stem + options are between type marker and 参考答案
    body_end = ans_idx if ans_idx is not None else len(lines)
    body = lines[idx:body_end]
    options = []
    stem_parts = []
    for ln in body:
        if re.match(r"^[A-D][.．、]", ln):
            options.append(ln)
        else:
            stem_parts.append(ln)
    q["stem"] = " ".join(stem_parts).strip()
    q["options"] = options
    return q


def parse_file(path, grade_key):
    grade = GRADE_MAP[grade_key]
    paras = _extract_paragraphs(path)
    # Single walk: track the latest section header, start a new block on '第N题'.
    # Section headers look like "人工智能基础练习题" / "编程基础练习题".
    blocks = []
    cur_sec = None
    cur_block = None
    for line in paras:
        if ("练习" in line) and (not line.startswith("第")) \
                and (not line.startswith("参考")) and (not line.startswith("解析")):
            cur_sec = line
            continue
        m = re.match(r"^第\s*(\d+)\s*题\s*$", line)
        if m:
            if cur_block is not None:
                blocks.append(cur_block)
            cur_block = {"num": int(m.group(1)), "section": cur_sec, "lines": []}
        elif cur_block is not None:
            cur_block["lines"].append(line)
    if cur_block is not None:
        blocks.append(cur_block)

    questions = []
    for b in blocks:
        q = _parse_block(b)
        sec = b["section"]
        tl, sa = _classify_section(sec)
        q["section"] = sec
        q["topic_layer"] = tl
        q["subject_area"] = sa
        q["grade_level"] = grade
        questions.append(q)
    return {"grade": grade, "questions": questions}


if __name__ == "__main__":
    import glob
    files = {
        "题库_小学低年级.docx": "小学低年级",
        "题库_小学高年级.docx": "小学高年级",
        "题库_初中.docx": "初中",
        "题库_高中.docx": "高中",
    }
    base = os.path.dirname(os.path.abspath(__file__))
    summary = {}
    type_counts = {}
    for fn, gk in files.items():
        r = parse_file(os.path.join(base, fn), gk)
        summary[fn] = len(r["questions"])
        print(f"\n===== {fn}  grade={r['grade']}  questions={len(r['questions'])} =====")
        for q in r["questions"][:3]:
            print("  -", f"第{q['num']}题 [{q['type']}] sec={q['section']} tl={q['topic_layer']}")
            print("      stem:", q["stem"][:60])
            print("      opts:", q["options"])
            print("      ans :", q["answer"])
            print("      exp :", (q["explanation"] or "")[:60])
        # type stats
        for q in r["questions"]:
            type_counts[q["type"]] = type_counts.get(q["type"], 0) + 1
    print("\nSUMMARY:", summary)
    print("TYPE COUNTS:", type_counts)
