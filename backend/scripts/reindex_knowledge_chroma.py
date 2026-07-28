"""把数据库中的 KnowledgePoint（未被向量化的）补齐进 Chroma。

导入知识库时如果元景 embedding 接口被 QPM 限流（429），create_knowledge_point
会跳过 Chroma 索引。本脚本单独补齐，带指数退避，尊重限流。

用法：
    cd backend
    python scripts/reindex_knowledge_chroma.py
"""
import sys
import time
import asyncio
import logging
from typing import Optional

BACKEND_DIR = sys.path.insert(0, "") or None
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.db.database import SessionLocal
from app.services.knowledge_base import (
    get_knowledge_collection,
    build_document_text,
    build_chroma_metadata,
)
from app.core.maas_client import yuanjing_client
from app.models.knowledge_point import KnowledgePoint

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger("reindex")


async def embed_with_backoff(text: str, tries: int = 6) -> Optional[list]:
    delay = 3.0
    for i in range(tries):
        try:
            return await yuanjing_client.get_embedding(text)
        except Exception as e:
            msg = str(e)
            if "429" in msg or "RateLimit" in msg or "限流" in msg:
                wait = delay * (i + 1)
                logger.warning(f"embedding 限流，第{i+1}次重试，等待 {wait:.0f}s: {msg[:60]}")
                time.sleep(wait)
                continue
            logger.error(f"embedding 失败非限流: {msg[:80]}")
            return None
    logger.error("embedding 多次重试仍失败，放弃该条")
    return None


async def main():
    collection = get_knowledge_collection()
    if collection is None:
        logger.error("Chroma 不可用，无法索引。请确认 chromadb 已安装且路径可写。")
        return

    db = SessionLocal()
    try:
        points = db.query(KnowledgePoint).all()
        # 已索引的 id
        try:
            existing_ids = set(collection.get(ids=[p.id for p in points])["ids"])
        except Exception:
            existing_ids = set()
        logger.info(f"知识库共 {len(points)} 条，已索引 {len(existing_ids)} 条")

        done = 0
        for kp in points:
            if kp.id in existing_ids:
                continue
            text = build_document_text(kp)
            emb = await embed_with_backoff(text)
            if emb is None:
                continue
            collection.add(
                documents=[text],
                metadatas=[build_chroma_metadata(kp)],
                ids=[kp.id],
                embeddings=[emb],
            )
            done += 1
            # 控制速率：每条之间至少间隔 2.5s，避免再次触发 QPM
            time.sleep(2.5)
        logger.info(f"重新索引完成：本次新增向量 {done} 条")
    finally:
        db.close()


if __name__ == "__main__":
    asyncio.run(main())
