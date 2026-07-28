from typing import Dict, List, Any, Optional
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from collections import Counter
from app.models.learning_record import LearningRecord
from app.models.knowledge_point import KnowledgePoint
from app.models.error_book import ErrorBookItem

DIFFICULTY_WEIGHTS = {"easy": 1, "medium": 2, "hard": 3}
TOPIC_AREAS = ["基础概念", "编程基础", "AI技术", "AI应用与伦理"]

async def analyze_user_pattern(db: Session, user_id: str) -> Dict[str, Any]:
    records = db.query(LearningRecord).filter(
        LearningRecord.user_id == user_id
    ).all()
    
    if not records:
        return {
            "learning_style": "visual",
            "preferred_interaction": "dialogue",
            "average_score": 0,
            "total_duration": 0,
            "activity_level": "low",
            "topics": {},
        }
    
    interaction_counts = {}
    topic_scores = {}
    topic_durations = {}
    total_duration = 0
    total_score = 0
    score_count = 0
    
    for record in records:
        interaction_type = record.interaction_type
        interaction_counts[interaction_type] = interaction_counts.get(interaction_type, 0) + 1
        
        kp = None
        if record.knowledge_point_id:
            kp = db.query(KnowledgePoint).filter(
                KnowledgePoint.id == record.knowledge_point_id
            ).first()
        
        topic = kp.subject_area if kp else (record.topic or "其他")
        topic = topic[:20]
        
        if record.score:
            topic_scores[topic] = topic_scores.get(topic, [])
            topic_scores[topic].append(record.score)
            total_score += record.score
            score_count += 1
        
        if record.duration:
            topic_durations[topic] = topic_durations.get(topic, 0) + record.duration
            total_duration += record.duration
    
    preferred_interaction = max(interaction_counts, key=interaction_counts.get)
    
    avg_score = total_score / score_count if score_count > 0 else 0
    
    activity_level = "low"
    if len(records) >= 10:
        activity_level = "medium"
    if len(records) >= 30:
        activity_level = "high"
    
    learning_style_map = {
        "dialogue": "auditory",
        "quiz": "kinesthetic",
        "coding": "kinesthetic",
        "reading": "reading",
    }
    
    learning_style = learning_style_map.get(preferred_interaction, "visual")
    
    topic_mastery = {}
    for topic, scores in topic_scores.items():
        avg_topic_score = sum(scores) / len(scores)
        topic_mastery[topic] = {
            "average_score": round(avg_topic_score, 2),
            "attempts": len(scores),
            "duration": topic_durations.get(topic, 0),
        }
    
    return {
        "learning_style": learning_style,
        "preferred_interaction": preferred_interaction,
        "average_score": round(avg_score, 2),
        "total_duration": total_duration,
        "activity_level": activity_level,
        "topics": topic_mastery,
        "interaction_breakdown": interaction_counts,
    }

async def identify_weak_points(db: Session, user_id: str) -> List[Dict[str, Any]]:
    records = db.query(LearningRecord).filter(
        LearningRecord.user_id == user_id,
        LearningRecord.score.isnot(None)
    ).all()
    
    topic_scores = {}
    for record in records:
        kp = None
        if record.knowledge_point_id:
            kp = db.query(KnowledgePoint).filter(
                KnowledgePoint.id == record.knowledge_point_id
            ).first()
        
        topic = kp.subject_area if kp else (record.topic or "其他")
        
        if topic not in topic_scores:
            topic_scores[topic] = []
        topic_scores[topic].append(record.score)
    
    weak_points = []
    for topic, scores in topic_scores.items():
        avg_score = sum(scores) / len(scores)
        if avg_score < 70:
            weak_points.append({
                "topic": topic,
                "average_score": round(avg_score, 2),
                "attempts": len(scores),
                "level": "weak" if avg_score < 50 else "needs_review",
            })
    
    weak_points.sort(key=lambda x: x["average_score"])
    
    return weak_points[:5]

async def generate_report(db: Session, user_id: str, period: str = "week") -> Dict[str, Any]:
    now = datetime.utcnow()
    
    if period == "week":
        start_date = now - timedelta(days=7)
    elif period == "month":
        start_date = now - timedelta(days=30)
    else:
        start_date = now - timedelta(days=7)
    
    period_records = db.query(LearningRecord).filter(
        LearningRecord.user_id == user_id,
        LearningRecord.created_at >= start_date
    ).all()
    
    total_records = db.query(LearningRecord).filter(
        LearningRecord.user_id == user_id
    ).all()
    
    daily_stats = {}
    for i in range(7):
        date = (now - timedelta(days=i)).date()
        daily_stats[date.isoformat()] = {"count": 0, "duration": 0, "score": 0}
    
    for record in period_records:
        date_key = record.created_at.date().isoformat() if record.created_at else ""
        if date_key in daily_stats:
            daily_stats[date_key]["count"] += 1
            if record.duration:
                daily_stats[date_key]["duration"] += record.duration
            if record.score:
                daily_stats[date_key]["score"] += record.score
    
    trend_data = []
    for date_key in sorted(daily_stats.keys()):
        stats = daily_stats[date_key]
        avg_score = stats["score"] / stats["count"] if stats["count"] > 0 else 0
        trend_data.append({
            "date": date_key,
            "count": stats["count"],
            "duration": stats["duration"],
            "avg_score": round(avg_score, 2),
        })
    
    completed_count = sum(1 for r in total_records if r.status == "completed")
    in_progress_count = sum(1 for r in total_records if r.status == "in_progress")
    
    topic_progress = {}
    for record in total_records:
        kp = None
        if record.knowledge_point_id:
            kp = db.query(KnowledgePoint).filter(
                KnowledgePoint.id == record.knowledge_point_id
            ).first()
        topic = kp.subject_area if kp else (record.topic or "其他")
        
        if topic not in topic_progress:
            topic_progress[topic] = {"completed": 0, "total": 0}
        
        topic_progress[topic]["total"] += 1
        if record.status == "completed":
            topic_progress[topic]["completed"] += 1
    
    radar_data = []
    for topic, progress in topic_progress.items():
        percentage = (progress["completed"] / progress["total"]) * 100 if progress["total"] > 0 else 0
        radar_data.append({
            "topic": topic,
            "value": round(percentage, 2),
        })
    
    avg_score_all = 0
    score_count = 0
    for record in total_records:
        if record.score:
            avg_score_all += record.score
            score_count += 1
    avg_score_all = avg_score_all / score_count if score_count > 0 else 0
    
    achievements = calculate_achievements(total_records, period_records)

    error_book_summary = _error_book_summary(db, user_id)

    return {
        "period": period,
        "start_date": start_date.isoformat(),
        "end_date": now.isoformat(),
        "total_learning_days": sum(1 for stats in daily_stats.values() if stats["count"] > 0),
        "total_completed": completed_count,
        "total_in_progress": in_progress_count,
        "total_records": len(total_records),
        "period_records": len(period_records),
        "average_score": round(avg_score_all, 2),
        "total_duration": sum(r.duration or 0 for r in total_records),
        "period_duration": sum(r.duration or 0 for r in period_records),
        "trend_data": trend_data,
        "topic_progress": radar_data,
        "achievements": achievements,
        "error_book": error_book_summary,
    }


def _error_book_summary(db: Session, user_id: str) -> Dict[str, Any]:
    """汇总错题本：薄弱知识点、错误类型分布、待复习数量，供学情报告展示。"""
    items = db.query(ErrorBookItem).filter(ErrorBookItem.user_id == user_id).all()
    kp_counter: Counter = Counter()
    type_counter: Counter = Counter()
    unreviewed_kp: Counter = Counter()
    for it in items:
        kp = it.knowledge_point or "未分类"
        kp_counter[kp] += 1
        type_counter[it.error_type or "unknown"] += 1
        if not it.reviewed:
            unreviewed_kp[kp] += 1
    weak_points = [
        {"knowledge_point": kp, "total": cnt, "unreviewed": unreviewed_kp.get(kp, 0)}
        for kp, cnt in kp_counter.most_common(5)
    ]
    return {
        "total_errors": len(items),
        "unreviewed": sum(1 for i in items if not i.reviewed),
        "weak_points": weak_points,
        "by_error_type": dict(type_counter),
    }

def calculate_achievements(all_records: List[LearningRecord], period_records: List[LearningRecord]) -> List[Dict[str, Any]]:
    achievements = []
    
    completed_count = sum(1 for r in all_records if r.status == "completed")
    if completed_count >= 10:
        achievements.append({"id": "first_steps", "name": "初学者", "description": "完成10个知识点", "icon": "🌱"})
    if completed_count >= 50:
        achievements.append({"id": "knowledge_seeker", "name": "求知者", "description": "完成50个知识点", "icon": "📚"})
    if completed_count >= 100:
        achievements.append({"id": "expert", "name": "专家", "description": "完成100个知识点", "icon": "🏆"})
    
    days_with_activity = len(set(r.created_at.date() for r in all_records if r.created_at))
    if days_with_activity >= 7:
        achievements.append({"id": "consistent", "name": "持之以恒", "description": "连续学习7天", "icon": "🔥"})
    if days_with_activity >= 30:
        achievements.append({"id": "month_streak", "name": "月度达人", "description": "连续学习30天", "icon": "⭐"})
    
    avg_score = 0
    score_count = 0
    for r in all_records:
        if r.score:
            avg_score += r.score
            score_count += 1
    avg_score = avg_score / score_count if score_count > 0 else 0
    
    if avg_score >= 90:
        achievements.append({"id": "excellent", "name": "卓越表现", "description": "平均分数达到90分", "icon": "💎"})
    if avg_score >= 80:
        achievements.append({"id": "great", "name": "优秀学员", "description": "平均分数达到80分", "icon": "✨"})
    
    interaction_types = set(r.interaction_type for r in all_records)
    if len(interaction_types) >= 3:
        achievements.append({"id": "versatile", "name": "全能学习者", "description": "尝试过3种以上学习方式", "icon": "🎯"})
    
    coding_count = sum(1 for r in all_records if r.interaction_type == "coding")
    if coding_count >= 5:
        achievements.append({"id": "coder", "name": "小小程序员", "description": "完成5次编程练习", "icon": "💻"})
    
    quiz_count = sum(1 for r in all_records if r.interaction_type == "quiz")
    if quiz_count >= 10:
        achievements.append({"id": "quiz_master", "name": "答题高手", "description": "完成10次测验", "icon": "🎮"})
    
    return achievements
