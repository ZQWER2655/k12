import json
import logging
import os
from typing import List, Dict, Optional, Any
from sqlalchemy.orm import Session
from sqlalchemy import and_

from app.core.config import settings
from app.db.database import get_db
from app.models.knowledge_point import KnowledgePoint
from app.core.maas_client import yuanjing_client
from app.utils.id_generator import generate_id

logger = logging.getLogger(__name__)

client = None
collection = None
try:
    # ChromaDB is optional: if it cannot be imported or initialized, all
    # vector-search features degrade gracefully and the app still boots.
    import chromadb
    client = chromadb.PersistentClient(path=settings.CHROMA_DB_PATH)
    collection = client.get_or_create_collection(
        name=settings.CHROMA_COLLECTION_NAME,
        metadata={"hnsw:space": "cosine"}
    )
except Exception as e:  # pragma: no cover - chroma is optional at boot
    logger.warning(f"ChromaDB unavailable, knowledge search disabled: {e}")
    client = None
    collection = None

# [⑧] 导出 Chroma 可用性标志,供路由层向前端声明检索服务是否启用
CHROMA_AVAILABLE = collection is not None


def get_knowledge_collection():
    return collection

def build_chroma_metadata(kp: KnowledgePoint) -> dict:
    return {
        "id": kp.id,
        "title": kp.title,
        "grade_level": kp.grade_level,
        "topic_layer": kp.topic_layer,
        "subject_area": kp.subject_area,
        "difficulty": kp.difficulty,
        "content_type": kp.content_type,
        "tags": json.dumps(kp.tags) if kp.tags else "[]",
    }

def build_document_text(kp: KnowledgePoint) -> str:
    parts = [kp.title]
    if kp.description:
        parts.append(kp.description)
    parts.append(kp.content)
    if kp.examples:
        examples = "\n".join(f"- {e}" for e in kp.examples)
        parts.append(f"示例:\n{examples}")
    return "\n\n".join(parts)

async def create_knowledge_point(db: Session, data: Dict[str, Any]) -> KnowledgePoint:
    kp = KnowledgePoint(
        id=generate_id(),
        title=data["title"],
        description=data.get("description"),
        content=data["content"],
        examples=data.get("examples"),
        grade_level=data["grade_level"],
        difficulty=data.get("difficulty", 1),
        topic_layer=data["topic_layer"],
        subject_area=data["subject_area"],
        tags=data.get("tags"),
        prerequisites=data.get("prerequisites"),
        parent_id=data.get("parent_id"),
        content_type=data.get("content_type", "concept"),
    )
    
    db.add(kp)
    db.commit()
    db.refresh(kp)

    if collection is not None:
        try:
            document = build_document_text(kp)
            metadata = build_chroma_metadata(kp)
            embedding = await yuanjing_client.get_embedding(document)
            collection.add(
                documents=[document],
                metadatas=[metadata],
                ids=[kp.id],
                embeddings=[embedding]
            )
        except Exception as e:
            logger.warning(f"Chroma indexing skipped for {kp.id}: {e}")

    return kp

def get_knowledge_point(db: Session, kp_id: str) -> Optional[KnowledgePoint]:
    return db.query(KnowledgePoint).filter(KnowledgePoint.id == kp_id).first()

async def update_knowledge_point(db: Session, kp_id: str, data: Dict[str, Any]) -> Optional[KnowledgePoint]:
    kp = db.query(KnowledgePoint).filter(KnowledgePoint.id == kp_id).first()
    if not kp:
        return None
    
    if "title" in data:
        kp.title = data["title"]
    if "description" in data:
        kp.description = data["description"]
    if "content" in data:
        kp.content = data["content"]
    if "examples" in data:
        kp.examples = data["examples"]
    if "grade_level" in data:
        kp.grade_level = data["grade_level"]
    if "difficulty" in data:
        kp.difficulty = data["difficulty"]
    if "topic_layer" in data:
        kp.topic_layer = data["topic_layer"]
    if "subject_area" in data:
        kp.subject_area = data["subject_area"]
    if "tags" in data:
        kp.tags = data["tags"]
    if "prerequisites" in data:
        kp.prerequisites = data["prerequisites"]
    if "parent_id" in data:
        kp.parent_id = data["parent_id"]
    if "content_type" in data:
        kp.content_type = data["content_type"]
    
    db.commit()
    db.refresh(kp)

    if collection is not None:
        try:
            document = build_document_text(kp)
            metadata = build_chroma_metadata(kp)
            embedding = await yuanjing_client.get_embedding(document)
            collection.update(
                documents=[document],
                metadatas=[metadata],
                ids=[kp.id],
                embeddings=[embedding]
            )
        except Exception as e:
            logger.warning(f"Chroma update skipped for {kp.id}: {e}")

    return kp

def delete_knowledge_point(db: Session, kp_id: str) -> bool:
    kp = db.query(KnowledgePoint).filter(KnowledgePoint.id == kp_id).first()
    if not kp:
        return False
    
    db.delete(kp)
    db.commit()

    if collection is not None:
        try:
            collection.delete(ids=[kp_id])
        except Exception as e:
            logger.warning(f"Chroma delete skipped for {kp_id}: {e}")

    return True

def list_knowledge_points(
    db: Session,
    grade_level: Optional[str] = None,
    topic_layer: Optional[int] = None,
    subject_area: Optional[str] = None,
    content_type: Optional[str] = None,
    limit: int = 20,
    offset: int = 0
) -> List[KnowledgePoint]:
    query = db.query(KnowledgePoint)
    
    filters = []
    if grade_level:
        filters.append(KnowledgePoint.grade_level == grade_level)
    if topic_layer:
        filters.append(KnowledgePoint.topic_layer == topic_layer)
    if subject_area:
        filters.append(KnowledgePoint.subject_area == subject_area)
    if content_type:
        filters.append(KnowledgePoint.content_type == content_type)
    
    if filters:
        query = query.filter(and_(*filters))
    
    return query.order_by(KnowledgePoint.topic_layer, KnowledgePoint.difficulty).offset(offset).limit(limit).all()

def count_knowledge_points(
    db: Session,
    grade_level: Optional[str] = None,
    topic_layer: Optional[int] = None,
    subject_area: Optional[str] = None,
    content_type: Optional[str] = None
) -> int:
    query = db.query(KnowledgePoint)
    
    filters = []
    if grade_level:
        filters.append(KnowledgePoint.grade_level == grade_level)
    if topic_layer:
        filters.append(KnowledgePoint.topic_layer == topic_layer)
    if subject_area:
        filters.append(KnowledgePoint.subject_area == subject_area)
    if content_type:
        filters.append(KnowledgePoint.content_type == content_type)
    
    if filters:
        query = query.filter(and_(*filters))
    
    return query.count()

async def semantic_search(
    query: str,
    grade_level: Optional[str] = None,
    topic_layer: Optional[int] = None,
    subject_area: Optional[str] = None,
    n_results: int = 10
) -> List[Dict[str, Any]]:
    if collection is None:
        return []

    where_clause = {}
    
    if grade_level:
        where_clause["grade_level"] = grade_level
    if topic_layer:
        where_clause["topic_layer"] = topic_layer
    if subject_area:
        where_clause["subject_area"] = subject_area
    
    query_embedding = await yuanjing_client.get_embedding(query)
    
    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=n_results,
        where=where_clause if where_clause else None,
        include=["documents", "metadatas", "distances"]
    )
    
    search_results = [{
        "id": results["ids"][0][i],
        "title": results["metadatas"][0][i]["title"],
        "content": results["documents"][0][i],
        "grade_level": results["metadatas"][0][i]["grade_level"],
        "topic_layer": results["metadatas"][0][i]["topic_layer"],
        "subject_area": results["metadatas"][0][i]["subject_area"],
        "difficulty": results["metadatas"][0][i]["difficulty"],
        "content_type": results["metadatas"][0][i]["content_type"],
        "score": 1 - results["distances"][0][i] if results["distances"] else None
    } for i in range(len(results["ids"][0]))]
    
    return search_results

async def rerank_results(
    query: str,
    results: List[Dict[str, Any]]
) -> List[Dict[str, Any]]:
    if not results:
        return results
    
    documents = [result["content"] for result in results]
    
    reranked = await yuanjing_client.rerank(query, documents)
    
    reranked_results = []
    for item in reranked:
        original_result = results[item["index"]]
        reranked_results.append({
            **original_result,
            "score": item["score"]
        })
    
    return reranked_results

async def batch_import_knowledge_points(db: Session, points: List[Dict[str, Any]]) -> List[KnowledgePoint]:
    created_points = []
    
    for data in points:
        try:
            kp = await create_knowledge_point(db, data)
            created_points.append(kp)
        except Exception as e:
            print(f"Failed to import '{data.get('title', 'unknown')}': {e}")
    
    return created_points

def get_topics(db: Session) -> List[Dict[str, Any]]:
    layers = [
        {
            "id": 1,
            "name": "基础概念",
            "description": "认识人工智能、AI历史与发展、机器学习、深度学习等基础概念",
            "topics": [
                {"id": "ai_basics", "name": "什么是人工智能", "description": "AI的定义和核心概念"},
                {"id": "ai_history", "name": "AI的历史与发展", "description": "AI发展的历程和重要里程碑"},
                {"id": "ml_intro", "name": "机器学习是什么", "description": "机器学习的基本原理和应用"},
                {"id": "dl_intro", "name": "深度学习是什么", "description": "深度学习的概念和神经网络"},
                {"id": "data_algo", "name": "数据与算法", "description": "AI的两大基础支柱"},
                {"id": "ai_capabilities", "name": "AI能做什么", "description": "AI的能力边界和应用场景"},
                {"id": "ai_limits", "name": "AI不能做什么", "description": "AI的局限性和挑战"},
            ]
        },
        {
            "id": 2,
            "name": "编程基础",
            "description": "Python编程、数据结构、基础算法等编程技能",
            "topics": [
                {"id": "python_basic", "name": "Python基础", "description": "变量、数据类型、条件判断、循环"},
                {"id": "functions", "name": "函数", "description": "函数定义、参数、返回值"},
                {"id": "data_structure", "name": "数据结构", "description": "列表、字典等数据组织方式"},
                {"id": "algo_intro", "name": "算法入门", "description": "排序、搜索等基础算法"},
            ]
        },
        {
            "id": 3,
            "name": "AI技术",
            "description": "计算机视觉、自然语言处理、语音识别、推荐系统等AI核心技术",
            "topics": [
                {"id": "computer_vision", "name": "计算机视觉", "description": "图像识别、物体检测、图像生成"},
                {"id": "nlp", "name": "自然语言处理", "description": "文本理解、语言生成、机器翻译"},
                {"id": "speech_recognition", "name": "语音识别", "description": "语音转文字、语音合成"},
                {"id": "recommendation", "name": "推荐系统", "description": "个性化推荐原理"},
                {"id": "nn_basics", "name": "神经网络基础", "description": "神经网络结构和训练"},
            ]
        },
        {
            "id": 4,
            "name": "AI应用与伦理",
            "description": "AI在生活中的应用、未来职业、伦理安全等",
            "topics": [
                {"id": "ai_applications", "name": "AI在生活中的应用", "description": "教育、医疗、交通等领域"},
                {"id": "ai_careers", "name": "AI与未来职业", "description": "AI相关职业发展"},
                {"id": "ai_ethics", "name": "AI伦理与安全", "description": "公平性、隐私保护、安全性"},
                {"id": "ai_society", "name": "AI与社会", "description": "AI对社会的影响"},
                {"id": "ai_bias", "name": "AI偏见问题", "description": "算法偏见和公平性"},
                {"id": "data_privacy", "name": "数据隐私", "description": "个人数据保护"},
            ]
        },
    ]
    
    for layer in layers:
        for topic in layer["topics"]:
            count = count_knowledge_points(db, topic_layer=layer["id"])
            topic["count"] = count
    
    return layers

def get_knowledge_by_topic(db: Session, topic_id: str, limit: int = 20) -> List[KnowledgePoint]:
    topic_mapping = {
        "ai_basics": {"layer": 1, "subjects": ["什么是人工智能"]},
        "ai_history": {"layer": 1, "subjects": ["AI的历史与发展"]},
        "ml_intro": {"layer": 1, "subjects": ["机器学习入门"]},
        "dl_intro": {"layer": 1, "subjects": ["深度学习入门"]},
        "data_algo": {"layer": 1, "subjects": ["数据与算法"]},
        "ai_capabilities": {"layer": 1, "subjects": ["AI的历史与发展"]},
        "ai_limits": {"layer": 1, "subjects": ["数据与算法"]},
        "python_basic": {"layer": 2, "subjects": ["Python基础"]},
        "functions": {"layer": 2, "subjects": ["Python基础"]},
        "data_structure": {"layer": 2, "subjects": ["数据结构"]},
        "algo_intro": {"layer": 2, "subjects": ["算法入门"]},
        "computer_vision": {"layer": 3, "subjects": ["计算机视觉"]},
        "nlp": {"layer": 3, "subjects": ["自然语言处理"]},
        "speech_recognition": {"layer": 3, "subjects": ["语音识别"]},
        "recommendation": {"layer": 3, "subjects": ["推荐系统"]},
        "nn_basics": {"layer": 3, "subjects": ["计算机视觉", "自然语言处理"]},
        "ai_applications": {"layer": 4, "subjects": ["AI在生活中的应用"]},
        "ai_careers": {"layer": 4, "subjects": ["AI与未来职业"]},
        "ai_ethics": {"layer": 4, "subjects": ["AI伦理与安全"]},
        "ai_society": {"layer": 4, "subjects": ["AI与社会"]},
        "ai_bias": {"layer": 4, "subjects": ["AI伦理与安全"]},
        "data_privacy": {"layer": 4, "subjects": ["AI伦理与安全"]},
    }
    
    topic_info = topic_mapping.get(topic_id)
    if not topic_info:
        return []
    
    query = db.query(KnowledgePoint).filter(
        KnowledgePoint.topic_layer == topic_info["layer"],
        KnowledgePoint.subject_area.in_(topic_info["subjects"])
    )
    
    return query.order_by(KnowledgePoint.difficulty).limit(limit).all()
