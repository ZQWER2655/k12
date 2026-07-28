from typing import List, Dict, Any, Set
from sqlalchemy.orm import Session
from datetime import datetime, timedelta

from app.models.learning_record import LearningRecord
from app.models.knowledge_point import KnowledgePoint
from app.services.knowledge_graph import get_knowledge_graph


async def recommend_next(db: Session, user_id: str, grade_level: str) -> List[Dict[str, Any]]:
    kg = get_knowledge_graph(db)
    
    completed_nodes = {
        r.knowledge_point_id for r in db.query(LearningRecord).filter(
            LearningRecord.user_id == user_id,
            LearningRecord.status == "completed"
        ).all()
        if r.knowledge_point_id
    }
    
    in_progress_nodes = {
        r.knowledge_point_id for r in db.query(LearningRecord).filter(
            LearningRecord.user_id == user_id,
            LearningRecord.status == "in_progress"
        ).all()
        if r.knowledge_point_id
    }
    
    recommendations = []
    for node_id in kg.graph:
        if node_id in completed_nodes or node_id in in_progress_nodes:
            continue
        
        prerequisites = kg.get_prerequisites(node_id)
        if not prerequisites or all(p in completed_nodes for p in prerequisites):
            node_info = kg.get_node_info(node_id)
            if node_info and kg.is_accessible_for_grade(node_id, grade_level):
                recommendations.append({
                    "id": node_id,
                    "title": node_info["title"],
                    "description": node_info["description"],
                    "grade_level": node_info["grade_level"],
                    "difficulty": node_info["difficulty"],
                    "topic_layer": node_info["topic_layer"],
                    "subject_area": node_info["subject_area"],
                    "content_type": node_info["content_type"],
                    "reason": "前置知识已完成，可以开始学习",
                    "type": "next",
                })
    
    recommendations.sort(key=lambda x: (x["topic_layer"], x["difficulty"]))
    return recommendations[:5]


async def recommend_review(db: Session, user_id: str) -> List[Dict[str, Any]]:
    two_weeks_ago = datetime.utcnow() - timedelta(days=14)
    
    records = db.query(LearningRecord).filter(
        LearningRecord.user_id == user_id,
        LearningRecord.status == "completed",
        LearningRecord.created_at < two_weeks_ago
    ).order_by(LearningRecord.score.asc()).all()
    
    recommendations = []
    for record in records:
        kp = db.query(KnowledgePoint).filter(KnowledgePoint.id == record.knowledge_point_id).first()
        if kp:
            reason = "学习时间较早，建议复习"
            if record.score and record.score < 80:
                reason = f"掌握程度较低({record.score}分)，建议复习"
            
            recommendations.append({
                "id": kp.id,
                "title": kp.title,
                "description": kp.description,
                "grade_level": kp.grade_level,
                "difficulty": kp.difficulty,
                "topic_layer": kp.topic_layer,
                "subject_area": kp.subject_area,
                "content_type": kp.content_type,
                "reason": reason,
                "score": record.score,
                "type": "review",
            })
    
    return recommendations[:5]


async def recommend_challenge(db: Session, user_id: str, grade_level: str) -> List[Dict[str, Any]]:
    kg = get_knowledge_graph(db)
    
    completed_records = db.query(LearningRecord).filter(
        LearningRecord.user_id == user_id,
        LearningRecord.status == "completed"
    ).all()
    
    high_score_nodes = {
        r.knowledge_point_id for r in completed_records
        if r.score and r.score >= 85 and r.knowledge_point_id
    }
    
    recommendations = []
    for node_id in high_score_nodes:
        children = kg.get_children(node_id)
        for child_id in children:
            child_info = kg.get_node_info(child_id)
            if child_info and kg.is_accessible_for_grade(child_id, grade_level):
                if child_id not in {r.knowledge_point_id for r in completed_records}:
                    recommendations.append({
                        "id": child_id,
                        "title": child_info["title"],
                        "description": child_info["description"],
                        "grade_level": child_info["grade_level"],
                        "difficulty": child_info["difficulty"],
                        "topic_layer": child_info["topic_layer"],
                        "subject_area": child_info["subject_area"],
                        "content_type": child_info["content_type"],
                        "reason": f"相关知识点掌握良好，尝试挑战进阶内容",
                        "type": "challenge",
                    })
    
    recommendations.sort(key=lambda x: x["difficulty"], reverse=True)
    return recommendations[:3]


async def get_personalized_recommendations(db: Session, user_id: str, grade_level: str) -> Dict[str, Any]:
    next_recommendations = await recommend_next(db, user_id, grade_level)
    review_recommendations = await recommend_review(db, user_id)
    challenge_recommendations = await recommend_challenge(db, user_id, grade_level)
    
    return {
        "next": next_recommendations,
        "review": review_recommendations,
        "challenge": challenge_recommendations,
    }
