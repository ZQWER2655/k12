"""Import supplement knowledge points (concepts + practice questions) into the DB.

Reads data/knowledge/supplement/supplement_knowledge_points.json and inserts each
point via app.services.knowledge_base.create_knowledge_point, which also builds the
Chroma vector index inline. Points are deduplicated against the DB by (title, grade_level)
so the script is idempotent and safe to re-run.

Inline embedding may be rate-limited (429); the index is completed later by
build_knowledge_index.py (idempotent, rate-limited).

Usage:
  python import_supplement.py
"""
import asyncio
import json
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).parent))

from dotenv import load_dotenv
load_dotenv(Path(__file__).parent / ".env")

from sqlalchemy import and_
from app.db.database import SessionLocal, init_database
from app.models.knowledge_point import KnowledgePoint
from app.services.knowledge_base import create_knowledge_point

SUPPLEMENT_PATH = Path(__file__).parent / "data" / "knowledge" / "supplement" / "supplement_knowledge_points.json"


async def main():
    init_database()
    db = SessionLocal()
    try:
        points = json.loads(SUPPLEMENT_PATH.read_text(encoding="utf-8"))
        print(f"loaded {len(points)} points from supplement JSON")

        # existing (title, grade_level) set for dedup
        existing = set(
            (kp.title, kp.grade_level)
            for kp in db.query(KnowledgePoint.title, KnowledgePoint.grade_level).all()
        )
        before = db.query(KnowledgePoint).count()
        print(f"DB points before: {before}  (existing title+grade keys: {len(existing)})")

        imported = skipped = failed = 0
        for i, data in enumerate(points):
            key = (data["title"], data["grade_level"])
            if key in existing:
                skipped += 1
                continue
            try:
                await create_knowledge_point(db, data)
                existing.add(key)
                imported += 1
            except Exception as e:
                failed += 1
                print(f"  FAILED [{i}] {data.get('title')}: {e}")
            if (i + 1) % 20 == 0:
                print(f"  progress {i+1}/{len(points)} imported={imported} skipped={skipped} failed={failed}")

        after = db.query(KnowledgePoint).count()
        print(f"DONE  imported={imported} skipped={skipped} failed={failed}")
        print(f"DB points after: {after}  (delta={after - before})")
    finally:
        db.close()


if __name__ == "__main__":
    asyncio.run(main())
