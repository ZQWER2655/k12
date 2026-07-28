import json
import random
import hashlib
import asyncio
from typing import List, Dict, Any, Optional
import logging

from app.core.maas_client import yuanjing_client
from app.services.imported_questions import imported_bank, IMPORTED_TOPIC_ID
from app.services import knowledge_base  # [题目入库] 融合知识库检索
from app.models.quiz import QuizQuestion  # [题目入库] 题目入库模型

logger = logging.getLogger(__name__)

quiz_topics = {
    "primary_low": [
        {"id": "ai-basics", "name": "AI基础概念", "description": "了解人工智能的基本概念", "unlock_stars": 0, "levels": 5},
        {"id": "data-intro", "name": "数据入门", "description": "认识数据的基本概念", "unlock_stars": 5, "levels": 5},
        {"id": "algorithms-basic", "name": "简单算法", "description": "学习简单的算法思想", "unlock_stars": 10, "levels": 5},
        {"id": "robot-intro", "name": "机器人入门", "description": "了解机器人的基本原理", "unlock_stars": 15, "levels": 5},
        {"id": "math-basics", "name": "数学基础", "description": "学习数学基础知识", "unlock_stars": 20, "levels": 5},
        {"id": "science-basics", "name": "科学基础", "description": "探索科学基础知识", "unlock_stars": 25, "levels": 5},
    ],
    "primary_high": [
        {"id": "ml-basics", "name": "机器学习基础", "description": "了解机器学习的基本概念", "unlock_stars": 0, "levels": 5},
        {"id": "python-basic", "name": "Python基础", "description": "学习Python编程基础", "unlock_stars": 5, "levels": 5},
        {"id": "data-analysis", "name": "数据分析", "description": "学习简单的数据分析", "unlock_stars": 10, "levels": 5},
        {"id": "ai-applications", "name": "AI应用", "description": "了解AI在生活中的应用", "unlock_stars": 15, "levels": 5},
        {"id": "math-concepts", "name": "数学概念", "description": "深入数学概念", "unlock_stars": 20, "levels": 5},
        {"id": "coding-basics", "name": "编程基础", "description": "学习编程基础知识", "unlock_stars": 25, "levels": 5},
    ],
    "middle_school": [
        {"id": "ml-algorithms", "name": "机器学习算法", "description": "学习常见的机器学习算法", "unlock_stars": 0, "levels": 6},
        {"id": "neural-network", "name": "神经网络", "description": "了解神经网络的基本结构", "unlock_stars": 6, "levels": 6},
        {"id": "computer-vision", "name": "计算机视觉", "description": "了解计算机视觉技术", "unlock_stars": 12, "levels": 6},
        {"id": "nlp-basics", "name": "自然语言处理", "description": "了解自然语言处理基础", "unlock_stars": 18, "levels": 6},
        {"id": "math-fundamentals", "name": "数学基础", "description": "深入数学基础知识", "unlock_stars": 24, "levels": 6},
        {"id": "coding-fundamentals", "name": "编程基础", "description": "深入编程基础知识", "unlock_stars": 30, "levels": 6},
    ],
    "high_school": [
        {"id": "deep-learning", "name": "深度学习", "description": "深入学习深度学习技术", "unlock_stars": 0, "levels": 8},
        {"id": "reinforcement-learning", "name": "强化学习", "description": "了解强化学习算法", "unlock_stars": 8, "levels": 8},
        {"id": "ai-ethics", "name": "AI伦理", "description": "探讨AI的伦理问题", "unlock_stars": 16, "levels": 8},
        {"id": "ai-projects", "name": "AI项目实践", "description": "动手实践AI项目", "unlock_stars": 24, "levels": 8},
        {"id": "advanced-math", "name": "高等数学", "description": "学习高等数学知识", "unlock_stars": 32, "levels": 8},
        {"id": "advanced-coding", "name": "高级编程", "description": "深入高级编程技术", "unlock_stars": 40, "levels": 8},
    ],
}

# 模拟测试假数据已移除，后续对接真实数据源
sample_questions: Dict[str, Any] = {}

KB_THRESHOLD = 0.5  # [题目入库] 知识库相似度阈值（score = 1 - distance）


class QuizGenerator:
    def __init__(self):
        self.topics = quiz_topics
        self.sample_questions = sample_questions
        self._ai_enabled = True

    def get_topics(self, grade_level: str) -> List[Dict[str, Any]]:
        topics = list(self.topics.get(grade_level, []))
        # 追加"我的题库"主题（来自用户导入的题库），置顶展示
        imported_topic = imported_bank.get_topic(grade_level)
        if imported_topic:
            topics = [imported_topic] + topics
        return topics

    def get_topic(self, topic_id: str, grade_level: str) -> Optional[Dict[str, Any]]:
        topics = self.get_topics(grade_level)
        return next((t for t in topics if t["id"] == topic_id), None)

    def generate_quiz(self, topic_id: str, grade_level: str, level: int, num_questions: int = 5) -> Dict[str, Any]:
        topic = self.get_topic(topic_id, grade_level)
        if not topic:
            raise ValueError(f"Topic {topic_id} not found for grade {grade_level}")

        # 导入题库：直接从解析后的真实题目中抽取，不做难度过滤
        if topic_id == IMPORTED_TOPIC_ID:
            pool = imported_bank.get_questions(grade_level)
            if pool:
                selected = random.sample(pool, min(num_questions, len(pool)))
                for i, q in enumerate(selected):
                    q["order"] = i + 1
                    q.setdefault("score", 10)
                return {
                    "title": f"{topic['name']} - 第{level}关",
                    "topic": topic_id,
                    "grade_level": grade_level,
                    "level": level,
                    "questions_count": len(selected),
                    "questions": selected,
                }

        available_questions = self.sample_questions.get(grade_level, {}).get(topic_id, [])
        if not available_questions:
            available_questions = self._generate_fallback_questions(topic_id, grade_level)

        min_difficulty = max(1, level)
        max_difficulty = min(5, level + 1)
        filtered_questions = [q for q in available_questions 
                            if min_difficulty <= q.get("difficulty", 1) <= max_difficulty]

        if not filtered_questions:
            filtered_questions = available_questions

        selected = random.sample(filtered_questions, min(num_questions, len(filtered_questions)))
        for i, q in enumerate(selected):
            q["order"] = i + 1

        return {
            "title": f"{topic['name']} - 第{level}关",
            "topic": topic_id,
            "grade_level": grade_level,
            "level": level,
            "questions_count": len(selected),
            "questions": selected,
        }

    async def generate_quiz_with_ai(self, topic_id: str, grade_level: str, level: int, num_questions: int = 5) -> Dict[str, Any]:
        topic = self.get_topic(topic_id, grade_level)
        if not topic:
            raise ValueError(f"Topic {topic_id} not found for grade {grade_level}")

        try:
            if self._ai_enabled and yuanjing_client:
                return await self._generate_ai_quiz(topic_id, grade_level, level, num_questions)
            else:
                return self.generate_quiz(topic_id, grade_level, level, num_questions)
        except Exception as e:
            logger.error(f"AI quiz generation failed: {e}")
            return self.generate_quiz(topic_id, grade_level, level, num_questions)

    async def _generate_ai_quiz(self, topic_id: str, grade_level: str, level: int, num_questions: int) -> Dict[str, Any]:
        topic = self.get_topic(topic_id, grade_level)
        difficulty_map = {1: "简单", 2: "简单", 3: "中等", 4: "中等", 5: "困难"}
        difficulty = difficulty_map.get(level, "中等")

        grade_label_map = {
            "primary_low": "小学低年级",
            "primary_high": "小学高年级",
            "middle_school": "初中",
            "high_school": "高中",
        }
        grade_label = grade_label_map.get(grade_level, "初中")

        prompt = f"""请为{grade_label}学生生成{num_questions}道关于"{topic['name']}"主题的{difficulty}难度的题目。
题目类型包括：选择题、判断题、填空题、匹配题。

要求：
1. 输出格式为JSON数组，包含{num_questions}个题目对象
2. 每个题目对象包含：type(题目类型: choice/fill/bool/match), content(题目内容), options(选项，选择题和匹配题需要), correct_answer(正确答案), explanation(解析), difficulty(难度1-5)
3. 选择题的correct_answer为选项字母数组，如["A"]
4. 判断题的correct_answer为["True"]或["False"]
5. 填空题的correct_answer为答案数组，如["人工智能"]
6. 匹配题的correct_answer为对象数组，如[{"item": "语音助手", "match": "手机语音控制"}]

示例格式：
[
    {{"type": "choice", "content": "题目内容", "options": ["选项A", "选项B", "选项C", "选项D"], "correct_answer": ["A"], "explanation": "解析", "difficulty": 2}},
    {{"type": "bool", "content": "题目内容", "correct_answer": ["True"], "explanation": "解析", "difficulty": 2}},
    {{"type": "fill", "content": "题目内容______", "correct_answer": ["答案"], "explanation": "解析", "difficulty": 2}},
    {{"type": "match", "content": "匹配题目", "options": ["项目1", "项目2"], "correct_answer": [{{"item": "项目1", "match": "匹配项1"}}], "explanation": "解析", "difficulty": 2}}
]

请直接输出JSON数组，不要包含其他文字。"""

        response = await yuanjing_client.chat_completion(
            messages=[{"role": "user", "content": prompt}],
            model="step3.5-flash",
            temperature=0.7,
            max_tokens=2000,
        )

        content = response["choices"][0]["message"]["content"]
        try:
            questions = json.loads(content)
            for i, q in enumerate(questions):
                q["order"] = i + 1
                if "score" not in q:
                    q["score"] = 10 * q.get("difficulty", 1)

            return {
                "title": f"{topic['name']} - 第{level}关 (AI生成)",
                "topic": topic_id,
                "grade_level": grade_level,
                "level": level,
                "questions_count": len(questions),
                "questions": questions,
            }
        except json.JSONDecodeError:
            logger.error("Failed to parse AI generated questions")
            return self.generate_quiz(topic_id, grade_level, level, num_questions)

    def _generate_fallback_questions(self, topic_id: str, grade_level: str) -> List[Dict[str, Any]]:
        # 模拟测试假数据已移除，后续对接真实数据源
        return []

    def validate_answer(self, question_data: Dict[str, Any], user_answer: Any) -> bool:
        correct = question_data["correct_answer"]

        if question_data["type"] == "choice":
            # 前端选择题提交的是选项索引（数字），而正确答案以字母（如 ["B"]）存储，
            # 因此需要把两边都归一化为「索引集合」再比较。
            def to_index(a):
                if isinstance(a, bool):
                    return None
                if isinstance(a, int):
                    return a
                if isinstance(a, str):
                    s = a.strip()
                    if s.isdigit():
                        return int(s)
                    if len(s) == 1 and s.upper().isalpha():
                        return ord(s.upper()) - 65
                return None

            correct_list = correct if isinstance(correct, list) else [correct]
            user_list = user_answer if isinstance(user_answer, list) else [user_answer]

            correct_idx = sorted(i for i in (to_index(c) for c in correct_list) if i is not None)
            user_idx = sorted(i for i in (to_index(u) for u in user_list) if i is not None)

            if correct_idx and user_idx:
                return correct_idx == user_idx
            # 归一化失败时退回到宽松的字符串比较
            return [str(u).strip().upper() for u in user_list] == [str(c).strip().upper() for c in correct_list]

        elif question_data["type"] == "bool":
            if isinstance(user_answer, str):
                user_answer = user_answer.lower()
                return user_answer in ["true", "1"] and correct[0] == "True" or user_answer in ["false", "0"] and correct[0] == "False"
            return str(user_answer).lower() == str(correct[0]).lower()

        elif question_data["type"] == "fill":
            if isinstance(user_answer, list):
                user_answer = user_answer[0]
            user_answer = str(user_answer).strip()
            for ans in correct:
                if user_answer == ans or user_answer == str(ans):
                    return True
            return False

        elif question_data["type"] == "match":
            if not isinstance(user_answer, list):
                return False
            user_map = {m["item"]: m["match"] for m in user_answer}
            correct_map = {m["item"]: m["match"] for m in correct}
            return user_map == correct_map

        return False

    def calculate_points(self, is_correct: bool, combo: int) -> int:
        if not is_correct:
            return 0

        base_points = 10
        combo_multiplier = min(combo, 5)
        return base_points * combo_multiplier

    # [题目入库] 关卡 -> 难度（与现有 difficulty_map 保持一致）
    def _level_to_difficulty(self, level: int) -> int:
        return max(1, min(5, level))

    # [题目入库] 知识库融合的题目生成：有相关内容则融合，否则纯主题出题
    async def generate_quiz_with_kb(self, topic_id, topic_name, topic_desc, grade_level, level, num_questions=5):
        kb_context = ""
        source = "ai"
        try:
            kb_hits = await knowledge_base.semantic_search(
                topic_name, grade_level=grade_level, n_results=5
            )
            # score = 1 - distance（余弦相似度），越高越相关；Chroma 不可用返回 []
            if kb_hits and max((h.get("score", 0) for h in kb_hits), default=0) >= KB_THRESHOLD:
                kb_context = "\n".join(
                    h.get("content", "") for h in kb_hits if h.get("score", 0) >= KB_THRESHOLD
                )
                source = "kb"
        except Exception:
            kb_context, source = "", "ai"  # 检索异常不阻断出题

        messages = self._build_kb_quiz_messages(
            topic_name=topic_name,
            topic_desc=topic_desc,
            grade_level=grade_level,
            level=level,
            difficulty=self._level_to_difficulty(level),
            kb_context=kb_context,
            num_questions=num_questions,
        )
        questions = []
        for attempt in range(3):
            try:
                resp = await yuanjing_client.chat_completion(
                    messages=messages, model="step3.5-flash", temperature=0.7, max_tokens=2000
                )
                questions = self._parse_quiz_json(resp)
            except Exception:
                questions = []
            if questions:
                break
            # MaaS 偶发空响应，退避后重试
            await asyncio.sleep(1.5 * (attempt + 1))
        if not questions:
            logger.warning(f"[题目入库] 生成空响应重试耗尽 topic={topic_id} level={level}")
        return questions, source

    # [题目入库] 拼装融合知识库的出题 prompt
    def _build_kb_quiz_messages(self, topic_name, topic_desc, grade_level, level, difficulty, kb_context, num_questions):
        grade_label_map = {
            "primary_low": "小学低年级",
            "primary_high": "小学高年级",
            "middle_school": "初中",
            "high_school": "高中",
        }
        grade_label = grade_label_map.get(grade_level, "初中")
        difficulty_label = {1: "简单", 2: "简单", 3: "中等", 4: "中等", 5: "困难"}.get(difficulty, "中等")

        if kb_context:
            kb_section = (
                "参考知识库要点（请基于这些内容出题，不要编造知识库之外的错误事实）：\n"
                f"{kb_context}\n"
            )
        else:
            kb_section = ""

        prompt = f"""请为{grade_label}学生生成{num_questions}道关于"{topic_name}"主题的{difficulty_label}难度的题目。
主题说明：{topic_desc}
{kb_section}
题目类型包括：选择题、判断题、填空题、匹配题。

要求：
1. 输出格式为JSON数组，包含{num_questions}个题目对象
2. 每个题目对象包含：type(题目类型: choice/fill/bool/match), content(题目内容), options(选项，选择题和匹配题需要), correct_answer(正确答案), explanation(解析), difficulty(难度1-5)
3. 选择题的correct_answer为选项字母数组，如["A"]
4. 判断题的correct_answer为["True"]或["False"]
5. 填空题的correct_answer为答案数组，如["人工智能"]
6. 匹配题的correct_answer为对象数组，如[{{"item": "语音助手", "match": "手机语音控制"}}]

示例格式：
[
    {{"type": "choice", "content": "题目内容", "options": ["选项A", "选项B", "选项C", "选项D"], "correct_answer": ["A"], "explanation": "解析", "difficulty": 2}},
    {{"type": "bool", "content": "题目内容", "correct_answer": ["True"], "explanation": "解析", "difficulty": 2}},
    {{"type": "fill", "content": "题目内容______", "correct_answer": ["答案"], "explanation": "解析", "difficulty": 2}}
]

请直接输出JSON数组，不要包含其他文字。"""
        return [{"role": "user", "content": prompt}]

    # [题目入库] 解析 MaaS 返回的 JSON 题目数组
    def _parse_quiz_json(self, resp) -> List[Dict[str, Any]]:
        msg = resp["choices"][0]["message"]
        # step3.5-flash 等推理模型可能把内容放在 reasoning_content，content 为 None
        content = msg.get("content") or msg.get("reasoning_content") or ""
        content = content.strip()
        try:
            questions = json.loads(content)
        except (json.JSONDecodeError, TypeError):
            # 兼容模型在前后附加说明文字的情况，截取 [ ... ] 片段
            start = content.find("[")
            end = content.rfind("]")
            if start != -1 and end != -1 and end > start:
                try:
                    questions = json.loads(content[start:end + 1])
                except json.JSONDecodeError:
                    questions = []
            else:
                questions = []
        if not isinstance(questions, list):
            questions = []
        for i, q in enumerate(questions):
            q["order"] = i + 1
            if "score" not in q:
                q["score"] = 10 * q.get("difficulty", 1)
            q.setdefault("type", "choice")
        if not questions:
            logger.error("Failed to parse KB quiz JSON from MaaS response")
        return questions

    def calculate_stars(self, score: int, total_score: int) -> int:
        if total_score == 0:
            return 0

        percentage = score / total_score
        if percentage >= 0.9:
            return 3
        elif percentage >= 0.7:
            return 2
        elif percentage >= 0.5:
            return 1
        return 0


quiz_generator = QuizGenerator()


# [题目入库] 把 AI 返回题 dict 映射为 QuizQuestion 模型实例
def map_to_quiz_question(q: Dict[str, Any], topic_id: str, grade_level: str, level: int, source: str) -> QuizQuestion:
    qtype = (q.get("type") or "choice").lower()
    ca = q.get("correct_answer")
    if qtype == "match":
        # 匹配题：correct_answer 是 [{item, match}] 对象列表，存为 JSON 字符串以便正确回环
        answer = json.dumps(ca, ensure_ascii=False) if ca is not None else "[]"
        options = q.get("options") or ca or []
    elif isinstance(ca, list) and ca:
        answer = str(ca[0])
        options = q.get("options") or []
    else:
        answer = str(ca) if ca is not None else ""
        options = q.get("options") or []
    return QuizQuestion(
        topic_id=topic_id,
        grade_level=grade_level,
        level=level,
        type=qtype,
        question_text=q.get("content", ""),
        options=options,
        answer=answer,
        explanation=q.get("explanation", ""),
        difficulty=q.get("difficulty", level),
        source=source,
        is_public=True,
        order=q.get("order", 1),
    )


# [题目入库] 批量预生成全部固定主题题目（单关容错，已有则跳过）
async def seed_all_quiz_questions(db) -> int:
    total = 0
    for grade, topics in quiz_topics.items():
        for t in topics:
            for lv in range(1, t["levels"] + 1):
                if db.query(QuizQuestion).filter_by(topic_id=t["id"], grade_level=grade, level=lv).first():
                    continue
                try:
                    qs, src = await quiz_generator.generate_quiz_with_kb(
                        t["id"], t["name"], t["description"], grade, lv
                    )
                    for q in qs:
                        db.add(map_to_quiz_question(q, t["id"], grade, lv, src))
                    db.commit()
                    total += len(qs)
                    logger.info(f"[题目入库] 已生成 {t['id']} L{lv} ({len(qs)}题, src={src})")
                except Exception as e:
                    db.rollback()
                    logger.error(f"[题目入库] 生成失败 {t['id']} L{lv}: {e}")
    return total
