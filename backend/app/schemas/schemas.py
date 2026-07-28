from pydantic import BaseModel, EmailStr, Field
from datetime import datetime
from typing import Optional, List, Dict


class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: Optional[EmailStr] = None
    password: str = Field(..., min_length=6)
    grade_level: str = Field(..., pattern="^(primary_low|primary_high|middle_school|high_school)$")
    nickname: Optional[str] = None
    learning_style: Optional[str] = Field("visual", pattern="^(visual|auditory|kinesthetic|reading)$")


class UserLogin(BaseModel):
    username: str
    password: str


class UserResponse(BaseModel):
    id: int
    username: str
    email: Optional[str] = None
    grade_level: str
    avatar: Optional[str] = None
    nickname: Optional[str] = None
    learning_style: str
    total_score: int
    streak_days: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    avatar: Optional[str] = None
    nickname: Optional[str] = None
    grade_level: Optional[str] = Field(None, pattern="^(primary_low|primary_high|middle_school|high_school)$")
    learning_style: Optional[str] = Field(None, pattern="^(visual|auditory|kinesthetic|reading)$")
    password: Optional[str] = Field(None, min_length=6)


class ConversationCreate(BaseModel):
    title: Optional[str] = None
    grade_level: str = Field(..., pattern="^(primary_low|primary_high|middle_school|high_school)$")


class ConversationResponse(BaseModel):
    id: int
    user_id: int
    title: Optional[str] = None
    grade_level: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class MessageCreate(BaseModel):
    role: str = Field(..., pattern="^(user|assistant|system)$")
    content: str
    msg_metadata: Optional[Dict] = None


class MessageResponse(BaseModel):
    id: int
    conversation_id: int
    role: str
    content: str
    msg_metadata: Optional[Dict] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class KnowledgePointResponse(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    grade_level: str
    category: Optional[str] = None
    difficulty: int
    parent_id: Optional[int] = None
    sort_order: Optional[int] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class KnowledgePointDetail(KnowledgePointResponse):
    content: Optional[str] = None
    examples: Optional[str] = None


class LearningRecordCreate(BaseModel):
    knowledge_point_id: Optional[int] = None
    interaction_type: str = Field(..., pattern="^(dialogue|quiz|coding|reading|animation)$")
    score: Optional[int] = None
    duration_seconds: Optional[int] = None
    completed: Optional[bool] = False


class LearningRecordResponse(BaseModel):
    id: int
    user_id: int
    knowledge_point_id: Optional[int] = None
    interaction_type: str
    score: Optional[int] = None
    duration_seconds: Optional[int] = None
    completed: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class CodingExerciseResponse(BaseModel):
    id: int
    title: str
    grade_level: str
    difficulty: int
    description: Optional[str] = None
    starter_code: Optional[str] = None
    solution: Optional[str] = None
    test_cases: Optional[List[Dict]] = None
    hints: Optional[List[Dict]] = None
    category: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class CodeSubmission(BaseModel):
    exercise_id: int
    code: str


class QuizQuestionResponse(BaseModel):
    id: int
    grade_level: str
    topic: Optional[str] = None
    question_type: str
    question_text: str
    options: Optional[List[Dict]] = None
    correct_answer: Optional[str] = None
    explanation: Optional[str] = None
    difficulty: int
    created_at: datetime

    model_config = {"from_attributes": True}


class QuizAnswer(BaseModel):
    question_id: int
    answer: str


class UserProgressResponse(BaseModel):
    id: int
    user_id: int
    knowledge_point_id: Optional[int] = None
    status: str
    stars: int
    attempts: int
    best_score: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class AchievementResponse(BaseModel):
    id: int
    user_id: int
    type: Optional[str] = None
    name: Optional[str] = None
    description: Optional[str] = None
    earned_at: datetime

    model_config = {"from_attributes": True}