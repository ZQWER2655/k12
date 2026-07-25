"""Parse 知识库 HTML files into structured knowledge points."""
import re, html, json, sys
from html.parser import HTMLParser

GRADE_MAP = {
    "小学低年级": "primary_low",
    "小学高年级": "primary_high",
    "初中": "middle_school",
    "高中": "high_school",
}
DIFF_MAP = {"primary_low": 1, "primary_high": 2, "middle_school": 3, "high_school": 4}


class KBParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.h1 = None
        self.metas = []
        self.desc = None
        self.sections = []            # list of h2 section titles in order
        self.cards = []               # list of dicts
        # state
        self.stack = []               # (tag, classattr)
        self.capture = None           # current text buffer key
        self.buf = []
        self.cur_card = None
        self.cur_section = None
        self.cur_kpsec = None         # which kp-section subtype
        self._h1_cap = False
        self._h2_cap = False
        self._meta_cap = False
        self._desc_cap = False

    def _cls(self, attrs):
        d = dict(attrs)
        return d.get("class", "")

    def handle_starttag(self, tag, attrs):
        cls = self._cls(attrs)
        self.stack.append((tag, cls))
        if tag == "h1":
            self._h1_cap = True; self.buf = []
        elif tag == "h2":
            self._h2_cap = True; self.buf = []
        elif tag == "div" and "meta" in cls.split():
            self._meta_cap = True; self.buf = []
        elif tag == "div" and "section-desc" in cls.split():
            self._desc_cap = True; self.buf = []
        elif tag == "div" and "kp-card" in cls.split():
            self.cur_card = {"title": "", "content": "", "key_points": [],
                             "examples": [], "fun_fact": "", "section": self.cur_section}
        elif self.cur_card is not None:
            classes = cls.split()
            if "kp-title" in classes:
                self.capture = "title"; self.buf = []
            elif "kp-content" in classes:
                self.capture = "content"; self.buf = []
            elif "kp-key-points" in classes:
                self.cur_kpsec = "key_points"
            elif "kp-examples" in classes:
                self.cur_kpsec = "examples"
            elif "kp-fun-fact" in classes:
                self.cur_kpsec = "fun_fact"
            elif tag == "li" and self.cur_kpsec in ("key_points", "examples"):
                self.capture = "li"; self.buf = []
            elif self.cur_kpsec == "fun_fact" and "kp-section-title" not in classes and tag in ("div","p"):
                # fun fact body text (skip the section-title label)
                if self.capture != "funfact_title":
                    self.capture = "fun_fact"; self.buf = []

    def handle_data(self, data):
        if self._h1_cap or self._h2_cap or self._meta_cap or self._desc_cap or self.capture:
            self.buf.append(data)

    def handle_endtag(self, tag):
        cls = self.stack[-1][1] if self.stack else ""
        text = re.sub(r"\s+", " ", "".join(self.buf)).strip()
        if tag == "h1" and self._h1_cap:
            self.h1 = text; self._h1_cap = False; self.buf = []
        elif tag == "h2" and self._h2_cap:
            self.cur_section = text; self.sections.append(text)
            self._h2_cap = False; self.buf = []
        elif tag == "div" and self._meta_cap and "meta" in cls.split():
            if text: self.metas.append(text)
            self._meta_cap = False; self.buf = []
        elif tag == "div" and self._desc_cap and "section-desc" in cls.split():
            self.desc = text; self._desc_cap = False; self.buf = []
        elif self.cur_card is not None:
            classes = cls.split()
            if self.capture == "title" and "kp-title" in classes:
                self.cur_card["title"] = text; self.capture = None; self.buf = []
            elif self.capture == "content" and "kp-content" in classes:
                self.cur_card["content"] = text; self.capture = None; self.buf = []
            elif tag == "li" and self.capture == "li":
                if self.cur_kpsec == "key_points":
                    self.cur_card["key_points"].append(text)
                elif self.cur_kpsec == "examples":
                    self.cur_card["examples"].append(text)
                self.capture = None; self.buf = []
            elif self.capture == "fun_fact" and tag in ("div", "p"):
                # only take if it looks like body (not the label)
                if text and "趣" not in text[:6] and "小知识" not in text[:6]:
                    if not self.cur_card["fun_fact"]:
                        self.cur_card["fun_fact"] = text
                self.capture = None; self.buf = []
            if "kp-key-points" in classes or "kp-examples" in classes or "kp-fun-fact" in classes:
                self.cur_kpsec = None
            if "kp-card" in classes:
                self.cards.append(self.cur_card); self.cur_card = None
        if self.stack:
            self.stack.pop()


def parse_file(path, grade_key):
    raw = open(path, encoding="utf-8", errors="ignore").read()
    p = KBParser()
    p.feed(raw)
    grade = GRADE_MAP[grade_key]
    pts = []
    for c in p.cards:
        if not c["title"]:
            continue
        pts.append({
            "title": c["title"],
            "section": c["section"],
            "content": c["content"],
            "key_points": c["key_points"],
            "examples": c["examples"],
            "fun_fact": c["fun_fact"],
            "grade_level": grade,
        })
    return {"h1": p.h1, "metas": p.metas, "desc": p.desc,
            "sections": p.sections, "grade": grade, "points": pts}


if __name__ == "__main__":
    import glob, os
    files = {
        "知识库_小学低年级.html": "小学低年级",
        "知识库_小学高年级.html": "小学高年级",
        "知识库_初中.html": "初中",
        "知识库_高中.html": "高中",
    }
    base = os.path.dirname(os.path.abspath(__file__))
    summary = {}
    for fn, gk in files.items():
        r = parse_file(os.path.join(base, fn), gk)
        summary[fn] = len(r["points"])
        print(f"\n===== {fn}  grade={r['grade']}  points={len(r['points'])} =====")
        print("sections:", r["sections"])
        for pt in r["points"][:2]:
            print("  -", pt["title"], "| sec:", pt["section"])
            print("    content:", pt["content"][:80])
            print("    key_points:", pt["key_points"][:3])
            print("    examples:", pt["examples"][:3])
            print("    fun_fact:", pt["fun_fact"][:60])
    print("\nSUMMARY:", summary)
