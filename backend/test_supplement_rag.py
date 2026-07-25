"""Verify RAG retrieval recalls the newly-supplemented knowledge (concepts + practice).

Targets queries that should ONLY be answerable by the newly imported supplement
content (docx practice questions + HTML concepts) and checks that semantic_search
returns the expected new points.

Usage:
  python test_supplement_rag.py
"""
import asyncio
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).parent))

from dotenv import load_dotenv
load_dotenv(Path(__file__).parent / ".env")

from app.services.knowledge_base import semantic_search


async def safe_search(query, grade, n=5, attempts=8):
    """semantic_search calls the embedding API, which is QPM-rate-limited (429).
    Retry with backoff so the verification isn't flaky under throttling."""
    last = None
    for i in range(attempts):
        try:
            return await semantic_search(query, grade_level=grade, n_results=n)
        except Exception as e:  # noqa: BLE001 - tolerate any transient 429 form
            msg = str(e)
            if "429" in msg or "QPM" in msg or "RateLimit" in type(e).__name__:
                wait = 15 * (i + 1)
                print(f"   (429 rate-limited, wait {wait}s, retry {i+1}/{attempts})")
                await asyncio.sleep(wait)
                last = e
                continue
            raise
    raise RuntimeError(f"embedding still rate-limited after {attempts} retries: {query}") from last



# (query, grade_filter, expected_substring_in_top_results)
TESTS = [
    ("弱人工智能和强人工智能有什么区别？请出题", "primary_high", "弱AI"),
    ("什么是过拟合和欠拟合", "middle_school", "过拟合"),
    ("用 for 循环输出 1 到 10 的偶数，怎么写 Python", "primary_high", "偶数"),
    ("激活函数的作用是什么", "high_school", "激活函数"),
    ("用 Python 写一个栈（Stack）类", "high_school", "Stack"),
    ("刷脸解锁手机是人工智能的应用吗", "primary_low", "刷脸"),
    ("监督学习、无监督学习、强化学习有什么区别", "primary_high", "监督学习"),
    ("怎么用 Python 找出列表里的最大值和最小值", "middle_school", "max"),
]


async def main():
    all_ok = True
    for q, grade, expect in TESTS:
        res = await safe_search(q, grade, n=5)
        found = False
        practice_in_top = False
        print(f"\nQ[{grade}] {q}")
        for r in res:
            tag = f"{r['content_type']:>9} score={r['score']:.3f}" if r.get("score") is not None else r["content_type"]
            print(f"   - {tag} | {r['title'][:50]}")
            if expect.lower() in r["content"].lower():
                found = True
            if r["content_type"] == "practice":
                practice_in_top = True
        ok = found
        all_ok = all_ok and ok
        print(f"   => expected substring '{expect}' present: {found}  | practice recalled: {practice_in_top}")
        await asyncio.sleep(12)  # ease off the embedding QPM budget between queries

    print("\n" + ("ALL TESTS PASSED" if all_ok else "SOME TESTS FAILED"))


if __name__ == "__main__":
    asyncio.run(main())
