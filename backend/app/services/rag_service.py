import json
import asyncio
from typing import List, Dict, Optional, Any
from sqlalchemy.orm import Session

from app.core.config import settings
from app.services.knowledge_base import semantic_search, rerank_results, get_knowledge_point
from app.services.llm_service import generate_response
from app.core.cache import KnowledgeCache

GRADE_LEVEL_MAP = {
    "primary_low": ["primary_low"],
    "primary_high": ["primary_low", "primary_high"],
    "middle_school": ["primary_low", "primary_high", "middle_school"],
    "high_school": ["primary_low", "primary_high", "middle_school", "high_school"],
}

async def rewrite_query(query: str, chat_history: Optional[List[Dict[str, str]]] = None) -> str:
    context = ""
    if chat_history:
        context = "\n".join([f"{msg['role']}: {msg['content']}" for msg in chat_history[-5:]])
    
    prompt = f"""
你是一个查询重写助手。请将用户的问题重写为更清晰、更适合知识库检索的形式。

用户问题: {query}

对话历史:
{context}

请输出重写后的查询，不要包含任何解释或额外内容。
"""
    
    try:
        response = await generate_response(prompt)
        return response.strip()
    except Exception:
        return query

async def retrieve_context(
    query: str,
    grade_level: Optional[str] = None,
    n_results: int = 5,
    chat_history: Optional[List[Dict[str, str]]] = None
) -> Dict[str, Any]:
    cache_key_parts = [query, grade_level] if grade_level else [query]
    cached_result = await KnowledgeCache.get_query_result(query, cache_key_parts)
    
    if cached_result:
        return cached_result
    
    rewritten_query = await rewrite_query(query, chat_history)
    
    allowed_grades = GRADE_LEVEL_MAP.get(grade_level, GRADE_LEVEL_MAP["middle_school"])
    
    all_results = []
    
    for grade in allowed_grades:
        results = await semantic_search(
            query=rewritten_query,
            grade_level=grade,
            n_results=n_results
        )
        all_results.extend(results)
    
    all_results.sort(key=lambda x: x.get("score", 0), reverse=True)
    
    filtered_results = all_results[:n_results * 2]
    
    reranked_results = await rerank_results(rewritten_query, filtered_results)
    
    final_results = reranked_results[:n_results]
    
    context_parts = []
    sources = []
    
    for result in final_results:
        source_info = {
            "id": result["id"],
            "title": result["title"],
            "score": result["score"],
            "topic_layer": result["topic_layer"],
            "subject_area": result["subject_area"],
            "grade_level": result["grade_level"]
        }
        sources.append(source_info)
        
        context_part = f"""
【{result['title']}】
{result['content']}
"""
        context_parts.append(context_part)
    
    context = "\n\n".join(context_parts)
    
    result = {
        "query": query,
        "rewritten_query": rewritten_query,
        "context": context,
        "sources": sources,
        "context_length": len(context)
    }
    
    await KnowledgeCache.set_query_result(query, result, cache_key_parts)
    
    return result

async def build_rag_prompt(
    query: str,
    grade_level: str,
    chat_history: Optional[List[Dict[str, str]]] = None
) -> Dict[str, Any]:
    retrieval_result = await retrieve_context(query, grade_level, 5, chat_history)
    
    role_descriptions = {
        "primary_low": "你是一只可爱的小螃蟹🦀，名叫小AI。你要用简单、有趣的语言给小学低年级的学生讲解知识，多用比喻和例子，语气亲切活泼。",
        "primary_high": "你是一个聪明的机器人🤖，名叫AI助手。你要用生动、易懂的语言给小学高年级的学生讲解知识，结合实际应用，语气友好热情。",
        "middle_school": "你是一位科学导师🔬，名叫AI导师。你要用专业但不晦涩的语言给初中生讲解知识，注重逻辑和原理，语气严谨耐心。",
        "high_school": "你是一位博学的教授🎓，名叫AI教授。你要用深入、系统的语言给高中生讲解知识，注重理论和实践结合，语气专业沉稳。",
    }
    
    role_desc = role_descriptions.get(grade_level, role_descriptions["middle_school"])
    
    system_prompt = f"""
{role_desc}

你是一个AI教学助手，需要根据提供的知识库内容回答学生的问题。

## 知识库内容:
{retrieval_result['context']}

## 回答规则:
1. 优先使用知识库中的内容进行回答
2. 如果知识库中没有相关内容，可以用你自己的知识回答，但要说明这不是来自知识库
3. 回答要适合学生的学段，语言要通俗易懂
4. 回答要结构化，有逻辑，可以使用列表、例子等方式
5. 不要编造事实，如果你不确定，可以说"我不确定"

## 当前问题:
{query}
"""
    
    return {
        "system_prompt": system_prompt,
        "sources": retrieval_result["sources"],
        "context_length": retrieval_result["context_length"]
    }

async def generate_answer(
    query: str,
    grade_level: str,
    chat_history: Optional[List[Dict[str, str]]] = None
) -> Dict[str, Any]:
    rag_data = await build_rag_prompt(query, grade_level, chat_history)
    
    if rag_data["context_length"] == 0:
        # 模拟测试假数据已移除，后续对接真实数据源
        return {
            "answer": "",
            "sources": [],
            "context_length": 0,
            "success": True,
            "from_knowledge_base": False
        }
    
    try:
        answer = await generate_response(rag_data["system_prompt"])
        
        return {
            "answer": answer,
            "sources": rag_data["sources"],
            "context_length": rag_data["context_length"],
            "success": True,
            "from_knowledge_base": True
        }
    except Exception as e:
        # 模拟测试假数据已移除，后续对接真实数据源
        return {
            "answer": "",
            "sources": [],
            "context_length": 0,
            "success": True,
            "from_knowledge_base": False
        }

async def get_recommendations(
    db: Session,
    user_id: str,
    topic: Optional[str] = None,
    grade_level: str = "middle_school",
    limit: int = 5
) -> List[Dict[str, Any]]:
    from app.models.learning_record import LearningRecord
    
    records = db.query(LearningRecord).filter(
        LearningRecord.user_id == user_id
    ).order_by(LearningRecord.created_at.desc()).limit(10).all()
    
    recent_topics = list(set([r.topic for r in records if r.topic]))
    
    if topic:
        search_query = topic
    elif recent_topics:
        search_query = " ".join(recent_topics)
    else:
        search_query = "AI基础知识"
    
    allowed_grades = GRADE_LEVEL_MAP.get(grade_level, GRADE_LEVEL_MAP["middle_school"])
    
    all_results = []
    
    for grade in allowed_grades:
        results = await semantic_search(
            query=search_query,
            grade_level=grade,
            n_results=limit * 2
        )
        all_results.extend(results)
    
    all_results.sort(key=lambda x: x.get("score", 0), reverse=True)
    
    recommendations = []
    added_ids = set()
    
    for result in all_results:
        if result["id"] in added_ids:
            continue
        
        kp = get_knowledge_point(db, result["id"])
        if kp:
            recommendations.append({
                "id": kp.id,
                "title": kp.title,
                "description": kp.description,
                "grade_level": kp.grade_level,
                "difficulty": kp.difficulty,
                "topic_layer": kp.topic_layer,
                "subject_area": kp.subject_area,
                "tags": kp.tags,
                "content_type": kp.content_type,
                "match_score": result["score"]
            })
            added_ids.add(kp.id)
        
        if len(recommendations) >= limit:
            break
    
    return recommendations
