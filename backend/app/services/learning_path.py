from typing import List, Dict, Optional, Any, Set
from sqlalchemy.orm import Session

from app.models.learning_record import LearningRecord
from app.models.knowledge_point import KnowledgePoint
from app.services.knowledge_graph import KnowledgeGraph, get_knowledge_graph
from app.utils.id_generator import generate_id

GRADE_PATH_LIMITS = {
    "primary_low": 10,
    "primary_high": 15,
    "middle_school": 20,
    "high_school": 25,
}

GRADE_LEVEL_ORDER = ["primary_low", "primary_high", "middle_school", "high_school"]


def calculate_stars(score: Optional[float]) -> int:
    if score is None or score < 60:
        return 0
    elif score < 75:
        return 1
    elif score < 90:
        return 2
    else:
        return 3


async def generate_path(db: Session, user_id: str, grade_level: str) -> Dict[str, Any]:
    kg = get_knowledge_graph(db)
    
    sorted_nodes = kg.topological_sort_by_grade(grade_level)
    
    limit = GRADE_PATH_LIMITS.get(grade_level, 15)
    sorted_nodes = sorted_nodes[:limit]
    
    completed_nodes = get_completed_nodes(db, user_id)
    in_progress_nodes = get_in_progress_nodes(db, user_id)
    
    path_nodes = []
    for node_id in sorted_nodes:
        node_info = kg.get_node_info(node_id)
        if not node_info:
            continue
        
        prerequisites = kg.get_prerequisites(node_id)
        all_prereqs_completed = all(p in completed_nodes for p in prerequisites)
        
        record = db.query(LearningRecord).filter(
            LearningRecord.user_id == user_id,
            LearningRecord.knowledge_point_id == node_id
        ).first()
        
        stars = calculate_stars(record.score) if record else 0
        
        if node_id in completed_nodes:
            status = "completed"
        elif node_id in in_progress_nodes:
            status = "in_progress"
        elif all_prereqs_completed:
            status = "available"
        else:
            status = "locked"
        
        path_nodes.append({
            "id": node_id,
            "title": node_info["title"],
            "description": node_info["description"],
            "grade_level": node_info["grade_level"],
            "difficulty": node_info["difficulty"],
            "topic_layer": node_info["topic_layer"],
            "subject_area": node_info["subject_area"],
            "content_type": node_info["content_type"],
            "status": status,
            "stars": stars,
            "score": record.score if record else None,
            "depth": kg.calculate_depth(node_id),
            "prerequisites": prerequisites,
            "children": kg.get_children(node_id),
        })
    
    total_nodes = len(path_nodes)
    completed_count = sum(1 for n in path_nodes if n["status"] == "completed")
    available_count = sum(1 for n in path_nodes if n["status"] == "available")
    
    return {
        "path": path_nodes,
        "total_nodes": total_nodes,
        "completed_count": completed_count,
        "available_count": available_count,
        "progress_percentage": round((completed_count / total_nodes) * 100, 2) if total_nodes > 0 else 0,
        "grade_level": grade_level,
        "grade_limit": limit,
    }


async def update_progress(
    db: Session,
    user_id: str,
    knowledge_point_id: str,
    status: str,
    score: Optional[float] = None,
    duration: Optional[int] = None
) -> LearningRecord:
    existing_record = db.query(LearningRecord).filter(
        LearningRecord.user_id == user_id,
        LearningRecord.knowledge_point_id == knowledge_point_id
    ).first()
    
    kp = db.query(KnowledgePoint).filter(KnowledgePoint.id == knowledge_point_id).first()
    topic = kp.title if kp else "Unknown"
    
    if existing_record:
        existing_record.status = status
        if score is not None:
            existing_record.score = score
        if duration is not None:
            existing_record.duration = duration
        db.commit()
        db.refresh(existing_record)
        return existing_record
    else:
        new_record = LearningRecord(
            id=generate_id(),
            user_id=user_id,
            knowledge_point_id=knowledge_point_id,
            topic=topic,
            status=status,
            score=score,
            duration=duration,
            interaction_type="dialogue"
        )
        db.add(new_record)
        db.commit()
        db.refresh(new_record)
        return new_record


async def get_recommendation(db: Session, user_id: str, grade_level: str) -> List[Dict[str, Any]]:
    kg = get_knowledge_graph(db)
    
    completed_nodes = get_completed_nodes(db, user_id)
    in_progress_nodes = get_in_progress_nodes(db, user_id)
    
    next_nodes = kg.get_next_nodes(completed_nodes)
    
    recommendations = []
    for node_id in next_nodes:
        if node_id in in_progress_nodes:
            continue
        
        node_info = kg.get_node_info(node_id)
        if not node_info:
            continue
        
        if not kg.is_accessible_for_grade(node_id, grade_level):
            continue
        
        recommendations.append({
            "id": node_id,
            "title": node_info["title"],
            "description": node_info["description"],
            "grade_level": node_info["grade_level"],
            "difficulty": node_info["difficulty"],
            "topic_layer": node_info["topic_layer"],
            "subject_area": node_info["subject_area"],
            "content_type": node_info["content_type"],
            "reason": f"前置知识已完成，可以开始学习",
        })
    
    recommendations.sort(key=lambda x: (x["topic_layer"], x["difficulty"]))
    
    return recommendations[:5]


async def get_progress(db: Session, user_id: str, grade_level: str) -> Dict[str, Any]:
    kg = get_knowledge_graph(db)
    
    sorted_nodes = kg.topological_sort_by_grade(grade_level)
    limit = GRADE_PATH_LIMITS.get(grade_level, 15)
    sorted_nodes = sorted_nodes[:limit]
    
    completed_nodes = get_completed_nodes(db, user_id)
    in_progress_nodes = get_in_progress_nodes(db, user_id)
    
    layer_progress = {}
    for i in range(1, 5):
        layer_nodes = [n for n in sorted_nodes if kg.get_node_info(n)["topic_layer"] == i]
        layer_completed = sum(1 for n in layer_nodes if n in completed_nodes)
        layer_progress[f"layer_{i}"] = {
            "total": len(layer_nodes),
            "completed": layer_completed,
            "percentage": round((layer_completed / len(layer_nodes)) * 100, 2) if layer_nodes else 0
        }
    
    total_stars = 0
    for node_id in completed_nodes:
        record = db.query(LearningRecord).filter(
            LearningRecord.user_id == user_id,
            LearningRecord.knowledge_point_id == node_id
        ).first()
        if record:
            total_stars += calculate_stars(record.score)
    
    total_nodes = len(sorted_nodes)
    completed_count = len(completed_nodes)
    in_progress_count = len(in_progress_nodes)
    
    records = db.query(LearningRecord).filter(
        LearningRecord.user_id == user_id
    ).order_by(LearningRecord.created_at.desc()).limit(10).all()
    
    recent_activity = []
    for record in records:
        kp = db.query(KnowledgePoint).filter(KnowledgePoint.id == record.knowledge_point_id).first()
        recent_activity.append({
            "id": record.id,
            "knowledge_point_id": record.knowledge_point_id,
            "title": kp.title if kp else record.topic,
            "status": record.status,
            "score": record.score,
            "stars": calculate_stars(record.score),
            "duration": record.duration,
            "created_at": record.created_at.isoformat() if record.created_at else None
        })
    
    return {
        "total_nodes": total_nodes,
        "completed_count": completed_count,
        "in_progress_count": in_progress_count,
        "locked_count": total_nodes - completed_count - in_progress_count,
        "total_stars": total_stars,
        "progress_percentage": round((completed_count / total_nodes) * 100, 2) if total_nodes > 0 else 0,
        "layer_progress": layer_progress,
        "recent_activity": recent_activity,
    }


async def mark_complete(db: Session, user_id: str, knowledge_point_id: str, score: Optional[float] = None) -> LearningRecord:
    return await update_progress(db, user_id, knowledge_point_id, "completed", score)


def get_completed_nodes(db: Session, user_id: str) -> Set[str]:
    records = db.query(LearningRecord).filter(
        LearningRecord.user_id == user_id,
        LearningRecord.status == "completed"
    ).all()
    return {r.knowledge_point_id for r in records if r.knowledge_point_id}


def get_in_progress_nodes(db: Session, user_id: str) -> Set[str]:
    records = db.query(LearningRecord).filter(
        LearningRecord.user_id == user_id,
        LearningRecord.status == "in_progress"
    ).all()
    return {r.knowledge_point_id for r in records if r.knowledge_point_id}


async def generate_custom_path(
    db: Session,
    user_id: str,
    grade_level: str,
    target_topics: List[str]
) -> Dict[str, Any]:
    kg = get_knowledge_graph(db)
    
    target_node_ids = []
    for topic in target_topics:
        for node_id, info in kg.node_info.items():
            if info["title"] == topic or topic in info.get("tags", []):
                target_node_ids.append(node_id)
                break
    
    all_required_nodes = set(target_node_ids)
    for node_id in target_node_ids:
        ancestors = kg.get_prerequisites(node_id)
        all_required_nodes.update(ancestors)
        for ancestor in ancestors:
            all_required_nodes.update(kg.get_prerequisites(ancestor))
    
    completed_nodes = get_completed_nodes(db, user_id)
    
    path_nodes = []
    for node_id in all_required_nodes:
        node_info = kg.get_node_info(node_id)
        if not node_info:
            continue
        
        if not kg.is_accessible_for_grade(node_id, grade_level):
            continue
        
        prerequisites = kg.get_prerequisites(node_id)
        
        record = db.query(LearningRecord).filter(
            LearningRecord.user_id == user_id,
            LearningRecord.knowledge_point_id == node_id
        ).first()
        
        stars = calculate_stars(record.score) if record else 0
        
        if node_id in completed_nodes:
            status = "completed"
        elif all(p in completed_nodes for p in prerequisites):
            status = "available"
        else:
            status = "locked"
        
        path_nodes.append({
            "id": node_id,
            "title": node_info["title"],
            "description": node_info["description"],
            "grade_level": node_info["grade_level"],
            "difficulty": node_info["difficulty"],
            "topic_layer": node_info["topic_layer"],
            "subject_area": node_info["subject_area"],
            "content_type": node_info["content_type"],
            "status": status,
            "stars": stars,
            "score": record.score if record else None,
            "is_target": node_id in target_node_ids,
        })
    
    path_nodes.sort(key=lambda x: (kg.calculate_depth(x["id"]), x["difficulty"]))
    
    return {
        "path": path_nodes,
        "target_topics": target_topics,
        "total_nodes": len(path_nodes),
        "completed_count": sum(1 for n in path_nodes if n["status"] == "completed"),
    }


async def get_knowledge_graph_data(db: Session, grade_level: str) -> Dict[str, Any]:
    kg = get_knowledge_graph(db)
    
    sorted_nodes = kg.topological_sort_by_grade(grade_level)
    limit = GRADE_PATH_LIMITS.get(grade_level, 15)
    sorted_nodes = sorted_nodes[:limit]
    
    nodes = []
    edges = []
    
    for node_id in sorted_nodes:
        node_info = kg.get_node_info(node_id)
        if node_info:
            nodes.append({
                "id": node_id,
                "title": node_info["title"],
                "topic_layer": node_info["topic_layer"],
                "difficulty": node_info["difficulty"],
                "subject_area": node_info["subject_area"],
                "grade_level": node_info["grade_level"],
            })
    
    for node_id in sorted_nodes:
        children = kg.get_children(node_id)
        for child in children:
            if child in sorted_nodes:
                edges.append({"source": node_id, "target": child})
    
    return {
        "nodes": nodes,
        "edges": edges,
        "total_nodes": len(nodes),
        "total_edges": len(edges),
    }
