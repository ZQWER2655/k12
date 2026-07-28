"""补建 / 修复 ChromaDB 向量索引。

用途：
  init_knowledge.py 会一次性快速导入并建索引，但元景 embedding 接口有 QPM 限流，
  快速批量调用时容易被 429 拦下，导致部分知识点没有建成向量索引。
  本脚本会对比 SQLite 中的知识点与 Chroma 已索引的 id，只对「缺失的」知识点
  限速补建（幂等，可反复运行直到 missing=0）。

用法：
  source venv/Scripts/activate
  python build_knowledge_index.py

前置：
  1. 已运行过 init_knowledge.py（知识点已导入 SQLite）
  2. .env 中已配置 YUANJING_API_KEY
"""
import asyncio
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).parent))

from dotenv import load_dotenv
load_dotenv(Path(__file__).parent / ".env")

from app.db.database import SessionLocal, init_database
from app.models.knowledge_point import KnowledgePoint
from app.services.knowledge_base import (
    get_knowledge_collection,
    build_document_text,
    build_chroma_metadata,
)
from app.core.maas_client import yuanjing_client

INTERVAL = 4.0       # 每次调用间隔秒数（限速，规避 QPM 限流）
MAX_RETRY = 5        # 429 重试次数
BACKOFF = 15.0       # 429 后额外等待秒数（线性退避）


async def embed_with_retry(text: str):
    for attempt in range(MAX_RETRY):
        try:
            return await yuanjing_client.get_embedding(text)
        except Exception as e:
            msg = str(e)
            if "429" in msg or "QPM" in msg or "5001" in msg:
                wait = BACKOFF * (attempt + 1)
                print(f"  429 rate-limited, wait {wait}s (attempt {attempt+1}/{MAX_RETRY})")
                await asyncio.sleep(wait)
            else:
                raise
    raise RuntimeError("embedding failed after retries")


async def main():
    init_database()
    collection = get_knowledge_collection()
    if collection is None:
        print("FATAL: chroma collection unavailable")
        sys.exit(1)

    db = SessionLocal()
    try:
        points = db.query(KnowledgePoint).all()
        existing = set(collection.get(include=[])["ids"])
        missing = [p for p in points if str(p.id) not in existing]
        print(f"total={len(points)} indexed={len(existing)} missing={len(missing)}")

        ok = fail = 0
        for i, kp in enumerate(missing):
            try:
                document = build_document_text(kp)
                metadata = build_chroma_metadata(kp)
                emb = await embed_with_retry(document)
                collection.add(
                    documents=[document],
                    metadatas=[metadata],
                    ids=[str(kp.id)],
                    embeddings=[emb],
                )
                ok += 1
                print(f"[{i+1}/{len(missing)}] indexed: {kp.title}")
            except Exception as e:
                fail += 1
                print(f"[{i+1}/{len(missing)}] FAILED {kp.title}: {e}")
            await asyncio.sleep(INTERVAL)

        print(f"DONE ok={ok} fail={fail} final_count={collection.count()}")
    finally:
        db.close()


if __name__ == "__main__":
    asyncio.run(main())
