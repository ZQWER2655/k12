from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

class Question(BaseModel):
    id: Optional[str] = None
    type: str = Field(..., description="题目类型: choice/fill/match")
    content: str = Field(..., description="题目内容")
    options: Optional[List[Any]] = None
    correct_answer: Any = Field(..., description="正确答案")
    explanation: Optional[str] = None
    score: Optional[int] = 10
    order: Optional[int] = 1

class Quiz(BaseModel):
    id: Optional[str] = None
    title: str
    topic: str
    grade_level: str
    difficulty: Optional[int] = 1
    questions_count: Optional[int] = 5
    time_limit: Optional[int] = 300
    is_active: Optional[bool] = True
    questions: Optional[List[Question]] = None

class QuizGenerateRequest(BaseModel):
    topic_id: str = Field(..., description="主题ID")
    num_questions: Optional[int] = 5

class SubmitAnswerRequest(BaseModel):
    question_id: str = Field(..., description="题目ID")
    answer: Any = Field(..., description="用户答案")
    quiz_id: Optional[str] = None

class AnswerResult(BaseModel):
    question_id: str
    is_correct: bool
    correct_answer: Any
    user_answer: Any
    explanation: Optional[str]
    points: int
    combo: int

class QuizSubmitRequest(BaseModel):
    quiz_id: Optional[str] = None
    answers: List[Dict[str, Any]] = Field(..., description="题目答案列表")
    time_used: Optional[int] = 0

class QuizResultResponse(BaseModel):
    quiz_id: Optional[str]
    score: int
    total_score: int
    stars: int
    correct_count: int
    total_count: int
    combo: int
    max_combo: int
    is_passed: bool
    points_earned: int
    results: List[AnswerResult]

class Topic(BaseModel):
    id: str
    name: str
    description: str
    unlock_stars: int
    completed: Optional[bool] = False
    unlocked: Optional[bool] = True
    best_stars: Optional[int] = 0
    levels: Optional[int] = 5

class TopicListResponse(BaseModel):
    topics: List[Topic]
    user_stars: int

class UserProgressResponse(BaseModel):
    total_points: int
    total_stars: int
    total_quizzes: int
    total_correct: int
    total_answered: int
    max_combo: int
    daily_streak: int

class LeaderboardItem(BaseModel):
    username: str
    total_points: int
    total_stars: int
    total_score: int = 0
    weekly_score: int = 0  # [每周积分榜修复] 本周赚取积分（榜单排序与展示用，兑换不影响）
    rank: int

class LeaderboardResponse(BaseModel):
    leaderboard: List[LeaderboardItem]