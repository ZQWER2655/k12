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

class HintRequest(BaseModel):
    exercise_id: str = Field(..., description="练习ID")
    code: Optional[str] = Field("", description="当前代码")

class GenerateProblemRequest(BaseModel):
    knowledge_point_id: str = Field(..., description="知识点/习题ID")
    knowledge_point_name: str = Field(..., description="知识点名称")

class GenerateProblemResponse(BaseModel):
    knowledge_point_id: str
    knowledge_point_name: str
    problem: Dict[str, Any]
    age_hint: str
    knowledge_used: bool = False