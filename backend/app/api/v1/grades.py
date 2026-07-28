from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List

router = APIRouter(prefix="/grades", tags=["grades"])


class GradeInfo(BaseModel):
    key: str
    label: str
    range: str
    emoji: str
    description: str
    features: List[str]
    color: str


GRADE_INFO_LIST = [
    GradeInfo(
        key="primary_low",
        label="小学低年级",
        range="1-3年级",
        emoji="🌟",
        description="用故事和游戏认识AI",
        features=["绘本故事", "语音对话", "简单游戏"],
        color="#FF6B6B",
    ),
    GradeInfo(
        key="primary_high",
        label="小学高年级",
        range="4-6年级",
        emoji="🚀",
        description="动手探索编程世界",
        features=["互动问答", "动画讲解", "基础编程"],
        color="#4ECDC4",
    ),
    GradeInfo(
        key="middle_school",
        label="初中",
        range="7-9年级",
        emoji="🔬",
        description="深入理解算法与原理",
        features=["编程实践", "算法可视化", "项目挑战"],
        color="#45B7D1",
    ),
    GradeInfo(
        key="high_school",
        label="高中",
        range="10-12年级",
        emoji="🎓",
        description="项目实战与深度学习",
        features=["高级编程", "算法分析", "AI项目"],
        color="#96CEB4",
    ),
]


@router.get("/info", response_model=List[GradeInfo])
async def get_grade_info():
    return GRADE_INFO_LIST


@router.get("/info/{grade_key}", response_model=GradeInfo)
async def get_grade_detail(grade_key: str):
    for grade in GRADE_INFO_LIST:
        if grade.key == grade_key:
            return grade
    raise HTTPException(status_code=404, detail="Grade not found")
