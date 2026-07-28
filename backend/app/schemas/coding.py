from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

class RunCodeRequest(BaseModel):
    code: str = Field(..., description="要运行的Python代码")
    stdin: Optional[str] = Field("", description="标准输入")

class RunCodeResponse(BaseModel):
    success: bool
    output: str
    error: str
    time_used: float
    memory_used: float

class TestCase(BaseModel):
    input: str = Field("", description="测试输入")
    expected: str = Field("", description="期望输出")
    hidden: bool = Field(False, description="是否为隐藏测试用例")

class Exercise(BaseModel):
    id: str
    title: str
    description: str
    grade_level: str
    difficulty: int
    category: str
    code_template: str
    test_cases: List[TestCase]
    hints: List[str]

class ExerciseDetail(BaseModel):
    exercise: Exercise

class SubmitCodeRequest(BaseModel):
    exercise_id: str = Field(..., description="练习ID")
    code: str = Field(..., description="提交的代码")
    duration: Optional[int] = 0  # 本次练习耗时（秒），用于统计学习时长
    test_cases: Optional[List[TestCase]] = Field(None, description="AI生成题目的测试用例（可选，不传则使用原习题）")
    reference_code: Optional[str] = Field(None, description="AI生成题目的标准答案代码（可选，用于AI评价参考）")

class TestResult(BaseModel):
    case_index: int
    input: str
    expected: str
    actual: str
    passed: bool
    hidden: bool
    error: str

class SubmitCodeResponse(BaseModel):
    success: bool
    total_cases: int
    passed_cases: int
    failed_cases: int
    results: List[TestResult]
    all_passed: bool
    encouragement: Optional[str] = None
    ai_review: Optional[str] = None  # 新增：AI 基于标准答案给出的评价（通过/未通过都生成）
    error_summary: Optional[str] = None  # 保留兼容（可选，未通过时的简短错误提示）

class HintRequest(BaseModel):
    exercise_id: str = Field(..., description="练习ID")
    code: Optional[str] = Field("", description="当前代码")
    reference_code: Optional[str] = Field(None, description="AI生成题目的标准答案代码（可选，用于AI提示参考）")

class GenerateProblemRequest(BaseModel):
    knowledge_point_id: str = Field(..., description="知识点/习题ID")
    knowledge_point_name: str = Field(..., description="知识点名称")

class GenerateProblemResponse(BaseModel):
    knowledge_point_id: str
    knowledge_point_name: str
    problem: Dict[str, Any]
    age_hint: str
    knowledge_used: bool = False