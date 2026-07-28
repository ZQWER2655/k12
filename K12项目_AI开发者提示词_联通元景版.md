# 多模态K12 AI通识课教学助手 - AI开发者提示词全集（联通元景版）

> **使用方式**：按顺序将每个Prompt复制粘贴发给你的AI开发者（ChatGPT/Claude/Cursor等）。每完成一个Prompt后，将代码保存到本地文件并运行验证。确认通过后再发送下一个。遇到错误就把错误信息发给AI让它修复。
>
> **API策略**：当前版本所有AI能力使用**Mock数据**，项目可完整运行。每个Mock位置都有 `# [MOCK→真实API]` 标记，后续拿到API Key后替换即可。所有API接口签名已按联通元景平台设计，替换时只需改实现不改接口。
>
> **API平台**：中国联通元景大模型 MaaS 平台
> **Base URL**：`https://maas-api.ai-yuanjing.com/openapi/`
> **鉴权**：`Authorization: Bearer {API_KEY}`

---

## 阶段0：项目初始化（第1天）

### Prompt 0.1 - 项目框架搭建

```
你是一个资深全栈开发工程师。我要开发一个"多模态K12人工智能通识课教学助手对话智能体"项目。

## 项目简介
面向K12阶段（小学至高中）的AI通识教育对话智能体，支持年级自适应、多模态交互、个性化学习路径。

## 技术栈
- 前端：React 18 + TypeScript + Tailwind CSS + Vite
- 后端：Python FastAPI
- 数据库：SQLite（开发）→ PostgreSQL（生产）
- 大模型：联通元景MaaS平台（OpenAI兼容接口）
- 向量数据库：ChromaDB（开发）→ Milvus（生产）
- 编程沙箱：Docker
- 实时通信：WebSocket（语音交互）

## 联通元景API对接说明（当前使用Mock，后续替换）
所有AI能力当前使用Mock数据，接口签名已按真实API设计。替换时只需修改服务层实现，不改接口。

真实API信息：
- Base URL: https://maas-api.ai-yuanjing.com/openapi/
- LLM接口: /compatible-mode/v1/chat/completions（OpenAI兼容）
- 可用模型: deepseek-v3_2, glm-5, kimi-k2.6, minimax-m2.5, step3.5-flash, yuanjing-70b-chat 等
- 鉴权: Authorization: Bearer {API_KEY}
- Embedding: /compatible-mode/v1/embeddings（OpenAI兼容）
- OCR: OpenAI兼容接口，model=glm-ocr
- 文档解析: 文件上传接口
- 语音交互: WebSocket wss://maas-api.ai-yuanjing.com/openapi/v1/voice/voice_interaction
- 语音识别: 异步文件上传
- 语音克隆: HTTP接口 + OpenAI兼容合成（model=clone-v3.0）
- 视频生成: 异步提交+查询

## 请完成以下工作：

1. 创建项目目录结构（含前后端）：

```
k12-ai-tutor/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/           # API封装
│   │   ├── components/    # 通用组件
│   │   │   ├── chat/      # 对话组件
│   │   │   ├── coding/    # 编程组件
│   │   │   ├── quiz/      # 测验组件
│   │   │   ├── animation/ # 动画组件
│   │   │   ├── storybook/ # 绘本组件
│   │   │   ├── progress/  # 进度组件
│   │   │   └── common/    # 公共组件
│   │   ├── context/       # React Context
│   │   ├── pages/         # 页面组件
│   │   ├── types/         # TypeScript类型
│   │   ├── utils/         # 工具函数
│   │   ├── hooks/         # 自定义Hooks
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── index.html
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   └── package.json
│   └── .env.example
├── backend/
│   ├── app/
│   │   ├── models/        # 数据模型
│   │   ├── routes/        # API路由
│   │   ├── services/      # 业务服务（含Mock）
│   │   │   ├── mock/      # Mock数据
│   │   ├── schemas/       # Pydantic Schema
│   │   ├── core/          # 核心配置
│   │   │   ├── config.py
│   │   │   ├── database.py
│   │   │   ├── security.py
│   │   │   └── maas_client.py  # 联通元景API客户端
│   │   ├── main.py
│   │   └── init_db.py
│   ├── data/
│   │   ├── knowledge/     # 知识库数据
│   │   ├── exercises/     # 编程练习题
│   │   ├── mock_responses/ # Mock对话数据
│   │   └── quizzes/       # Mock测验数据
│   ├── alembic/
│   ├── requirements.txt
│   ├── .env.example
│   └── Dockerfile
├── docker-compose.yml
├── deploy.sh
├── .gitignore
└── README.md
```
√
2. 给出以下配置文件的完整内容：
   - frontend/package.json（含所有依赖）
   - frontend/vite.config.ts（含API代理）
   - frontend/tailwind.config.js（教育主题配色）
   - frontend/tsconfig.json
   - frontend/.env.example
   - backend/requirements.txt
   - backend/.env.example
   - backend/app/core/config.py（配置管理，含元景API配置项）
   - backend/app/main.py（FastAPI启动文件，含CORS）
   - docker-compose.yml
   - .gitignore
   - README.md

前端依赖必须包含：
- react, react-dom, react-router-dom
- tailwindcss, @tailwindcss/vite
- axios
- lucide-react
- react-markdown, remark-gfm
- react-syntax-highlighter
- @monaco-editor/react
- framer-motion
- recharts
- socket.io-client

后端依赖必须包含：
- fastapi, uvicorn[standard]
- sqlalchemy, alembic
- pydantic
- python-jose[cryptography]（JWT）
- passlib[bcrypt]（密码加密）
- python-multipart
- openai（用于联通元景OpenAI兼容接口）
- chromadb
- httpx
- websockets

请给出所有文件的完整内容，不要省略。
```
√
### Prompt 0.2 - 联通元景API客户端 + Mock层架构

```
现在搭建联通元景API客户端和Mock层。这是整个项目的AI能力基础层。

## 设计原则
1. 所有AI能力通过统一的客户端接口调用
2. 当前使用Mock实现，每个Mock函数上方标注 `# [MOCK→真实API]`
3. 后续拿到API_KEY后，只需修改客户端实现，业务层代码零改动
4. 联通元景LLM接口是OpenAI兼容的，可以用openai Python SDK

## 请实现以下文件：

### 1. backend/app/core/maas_client.py - 联通元景API统一客户端

```python
# 这个文件是所有AI能力的统一入口
# 当前使用Mock实现，后续替换为真实API调用

import os
from typing import Optional, List, Dict, Any

class YuanjingMaaSClient:
    """联通元景MaaS平台统一客户端
    
    当前所有方法返回Mock数据。
    每个方法内部有 [MOCK→真实API] 标记。
    替换时只需修改方法实现，外部调用签名不变。
    """
    
    def __init__(self):
        self.base_url = os.getenv("YUANJING_BASE_URL", "https://maas-api.ai-yuanjing.com/openapi")
        self.api_key = os.getenv("YUANJING_API_KEY", "")  # 空字符串表示Mock模式
        self._mock_mode = not bool(self.api_key)  # 无API_KEY时自动Mock
        
        # 模型配置
        self.models = {
            "chat_primary": os.getenv("LLM_PRIMARY_MODEL", "deepseek-v3_2"),
            "chat_secondary": os.getenv("LLM_SECONDARY_MODEL", "glm-5"),
            "chat_fast": os.getenv("LLM_FAST_MODEL", "step3.5-flash"),
            "coding": os.getenv("LLM_CODING_MODEL", "minimax-m2.5"),
            "embedding": os.getenv("EMBEDDING_MODEL", "qwen3-embed-0.6b"),
            "ocr": "glm-ocr",
            "vision": "YuanjingVL",
            "voice_clone": "clone-v3.0",
        }

    # ===== 对话能力 =====
    
    async def chat_completion(
        self,
        messages: List[Dict[str, str]],
        model: Optional[str] = None,
        stream: bool = False,
        temperature: float = 0.7,
        max_tokens: int = 2048,
    ) -> Dict[str, Any]:
        """LLM对话补全
        
        # [MOCK→真实API] 
        真实实现：
        from openai import AsyncOpenAI
        client = AsyncOpenAI(base_url=f"{self.base_url}/compatible-mode/v1", api_key=self.api_key)
        response = await client.chat.completions.create(
            model=model or self.models["chat_primary"],
            messages=messages,
            stream=stream,
            temperature=temperature,
            max_tokens=max_tokens,
        )
        """
        # Mock实现（当前）
        ...
    
    async def chat_completion_stream(
        self,
        messages: List[Dict[str, str]],
        model: Optional[str] = None,
        temperature: float = 0.7,
    ):
        """LLM流式对话补全
        
        # [MOCK→真实API]
        真实实现：同上，stream=True，逐token返回
        """
        # Mock实现（当前）
        ...

    # ===== Embedding能力 =====
    
    async def get_embedding(
        self,
        text: str,
        model: Optional[str] = None,
    ) -> List[float]:
        """文本向量Embedding
        
        # [MOCK→真实API]
        真实实现：
        from openai import AsyncOpenAI
        client = AsyncOpenAI(base_url=f"{self.base_url}/compatible-mode/v1", api_key=self.api_key)
        response = await client.embeddings.create(
            model=model or self.models["embedding"],
            input=text,
        )
        return response.data[0].embedding
        """
        # Mock实现（当前）
        ...

    # ===== 多模态能力 =====
    
    async def image_question(
        self,
        image_url: str,
        question: str,
    ) -> str:
        """图文问答（元景-图文问答-80B）
        
        # [MOCK→真实API]
        真实实现：使用元景-图文问答-80B模型
        """
        ...

    async def ocr_recognize(
        self,
        image_url: str,
    ) -> str:
        """OCR识别
        
        # [MOCK→真实API]
        真实实现：OpenAI兼容接口，model=glm-ocr
        """
        ...

    async def document_parse(
        self,
        file_path: str,
    ) -> str:
        """知识库高精度文档解析
        
        # [MOCK→真实API]
        真实实现：文件上传接口
        """
        ...

    # ===== 语音能力 =====
    
    async def voice_clone_register(
        self,
        speaker_id: str,
        text_audio_list: List[Dict],
    ) -> str:
        """语音克隆-声音注册
        
        # [MOCK→真实API]
        真实实现：
        POST https://maas-api.ai-yuanjing.com/openapi/audio/tts/v2_1_0/zeroshot_refer
        """
        ...

    async def voice_clone_synthesize(
        self,
        text: str,
        speaker_id: str,
    ) -> bytes:
        """语音克隆合成
        
        # [MOCK→真实API]
        真实实现：OpenAI兼容接口，model=clone-v3.0
        响应中audio字段为base64编码音频
        """
        ...

    async def voice_file_transcription(
        self,
        file_path: str,
        config: Dict,
    ) -> Dict:
        """文件语音识别
        
        # [MOCK→真实API]
        真实实现：
        异步接口，上传文件后轮询结果
        """
        ...

    # ===== 视频生成能力 =====
    
    async def video_generate_submit(
        self,
        image_url: str,
        prompt: str,
        style: str = "ghibli",
    ) -> str:
        """图生风格化视频-提交
        
        # [MOCK→真实API]
        真实实现：异步提交接口
        """
        ...

    async def video_generate_query(
        self,
        task_id: str,
    ) -> Dict:
        """图生风格化视频-查询
        
        # [MOCK→真实API]
        真实实现：查询接口
        """
        ...

    # ===== 重排序能力 =====
    
    async def rerank(
        self,
        query: str,
        documents: List[str],
        model: Optional[str] = None,
    ) -> List[Dict]:
        """文本重排序
        
        # [MOCK→真实API]
        真实实现：使用Qwen3-Reranker-0.6b
        """
        ...
```

请给出 **maas_client.py 的完整实现**，包含所有Mock方法的完整逻辑（返回合理的Mock数据），以及每个方法上方标注的真实API调用代码注释。
√
### 2. backend/app/services/mock/ - Mock数据文件

请创建以下Mock数据文件：
- mock_responses.py - 对话Mock数据（按学段分组的预设问答）
- mock_embeddings.py - Embedding Mock（返回固定维度的随机向量）
- mock_quiz_questions.py - 测验Mock数据（按学段和主题的预设题目）
- mock_exercises.py - 编程练习Mock数据
- mock_voice.py - 语音Mock数据

### 3. backend/app/core/config.py - 配置管理（完善版）

包含以下配置项：
```python
class Settings:
    # 项目基础
    PROJECT_NAME: str = "K12 AI Tutor"
    VERSION: str = "1.0.0"
    DEBUG: bool = True
    
    # 数据库
    DATABASE_URL: str = "sqlite:///./k12_ai_tutor.db"
    
    # JWT
    SECRET_KEY: str = "dev-secret-key"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7天
    
    # 联通元景MaaS
    YUANJING_BASE_URL: str = "https://maas-api.ai-yuanjing.com/openapi"
    YUANJING_API_KEY: str = ""  # 空字符串=Mock模式
    
    # LLM模型选择
    LLM_PRIMARY_MODEL: str = "deepseek-v3_2"      # 主对话模型
    LLM_SECONDARY_MODEL: str = "glm-5"             # 备用对话模型
    LLM_FAST_MODEL: str = "step3.5-flash"           # 快速模型（出题等）
    LLM_CODING_MODEL: str = "minimax-m2.5"          # 编程辅助模型
    
    # Embedding/Reranker
    EMBEDDING_MODEL: str = "qwen3-embed-0.6b"
    RERANKER_MODEL: str = "qwen3-reranker-0.6b"
    
    # 语音
    VOICE_DEFAULT_SPEAKER: str = "female_sweet"
    
    # 编程沙箱
    CODE_EXECUTOR_TIMEOUT: int = 10
    CODE_EXECUTOR_MEMORY: str = "128m"
```

### 4. backend/app/core/database.py - 数据库配置
### 5. backend/app/core/security.py - 安全工具（JWT+密码）

请给出所有文件的完整代码。Mock数据要丰富、合理、适合K12教育场景。
```

---
√
## 阶段1：用户系统与学段选择（第2-3天）

### Prompt 1.1 - 数据模型与Schema

```
设计并实现完整的数据库模型和Pydantic Schema。

## 数据模型（SQLAlchemy）

### User模型
- id: Integer, 主键, 自增
- username: String(50), 唯一, 非空
- email: String(100), 唯一
- hashed_password: String, 非空
- grade_level: String(20), 非空 — 四个学段：primary_low(1-3年级), primary_high(4-6年级), middle_school(7-9年级), high_school(10-12年级)
- avatar: String(200) — 头像URL
- nickname: String(50) — 显示昵称
- learning_style: String(20) — 学习偏好：visual/auditory/kinesthetic
- total_score: Integer, 默认0 — 总积分
- streak_days: Integer, 默认0 — 连续学习天数
- created_at: DateTime
- updated_at: DateTime

### Conversation模型
- id: Integer, 主键
- user_id: Integer, 外键→User
- title: String(100) — 对话标题
- grade_level: String(20) — 当次对话使用的学段
- created_at: DateTime
- updated_at: DateTime

### Message模型
- id: Integer, 主键
- conversation_id: Integer, 外键→Conversation
- role: String(10) — user/assistant/system
- content: Text — 消息内容
- metadata: JSON — 扩展信息（如推荐的练习ID等）
- created_at: DateTime

### KnowledgePoint模型
- id: Integer, 主键
- title: String(100), 非空
- description: Text
- grade_level: String(20), 非空 — 适用学段
- category: String(50) — 分类：concept/algorithm/practice/application/ethics
- difficulty: Integer, 默认1, 范围1-5
- parent_id: Integer, 外键→KnowledgePoint — 父知识点
- content: Text — 详细内容
- examples: Text — 示例代码/说明
- sort_order: Integer — 排序顺序
- created_at: DateTime

### LearningRecord模型
- id: Integer, 主键
- user_id: Integer, 外键→User
- knowledge_point_id: Integer, 外键→KnowledgePoint
- interaction_type: String(20) — dialogue/quiz/coding/reading/animation
- score: Integer — 得分（0-100）
- duration_seconds: Integer — 学习时长
- completed: Boolean — 是否完成
- created_at: DateTime

### CodingExercise模型
- id: Integer, 主键
- title: String(100), 非空
- grade_level: String(20), 非空
- difficulty: Integer, 1-5
- description: Text — 题目描述
- starter_code: Text — 预填充代码框架
- solution: Text — 参考答案
- test_cases: JSON — 测试用例 [{input, expected_output}]
- hints: JSON — 逐步提示 [{level, hint_text}]
- category: String(50)
- created_at: DateTime

### QuizQuestion模型
- id: Integer, 主键
- grade_level: String(20), 非空
- topic: String(50) — 主题
- question_type: String(20) — choice/fill/drag/judge
- question_text: Text, 非空
- options: JSON — 选项列表（选择题）
- correct_answer: String — 正确答案
- explanation: Text — 解析说明
- difficulty: Integer, 1-5
- created_at: DateTime

### UserProgress模型
- id: Integer, 主键
- user_id: Integer, 外键→User
- knowledge_point_id: Integer, 外键→KnowledgePoint
- status: String(20) — locked/available/in_progress/completed
- stars: Integer, 默认0 — 0-3星
- attempts: Integer, 默认0
- best_score: Integer, 默认0
- created_at: DateTime
- updated_at: DateTime

### Achievement模型
- id: Integer, 主键
- user_id: Integer, 外键→User
- type: String(50) — 成就类型
- name: String(100)
- description: Text
- earned_at: DateTime

## Pydantic Schema

请为每个模型创建对应的Schema：
- UserCreate, UserLogin, UserResponse, UserUpdate
- ConversationCreate, ConversationResponse
- MessageCreate, MessageResponse
- KnowledgePointResponse, KnowledgePointDetail
- LearningRecordCreate, LearningRecordResponse
- CodingExerciseResponse, CodeSubmission
- QuizQuestionResponse, QuizAnswer
- UserProgressResponse
- AchievementResponse

## 请给出以下文件的完整代码：
1. backend/app/models/models.py — 所有SQLAlchemy模型
2. backend/app/schemas/schemas.py — 所有Pydantic Schema
3. backend/app/core/database.py — 完善数据库配置（含关系定义）
4. backend/app/init_db.py — 数据库初始化脚本
5. backend/alembic.ini — Alembic配置
6. backend/alembic/env.py — Alembic环境配置
```
√
### Prompt 1.2 - 用户认证API

```
实现用户认证系统：

## API接口

### POST /api/auth/register
请求体：
```json
{
  "username": "student1",
  "password": "123456",
  "grade_level": "primary_low",
  "nickname": "小明"
}
```
响应：
```json
{
  "access_token": "eyJ...",
  "token_type": "bearer",
  "user": {
    "id": 1,
    "username": "student1",
    "nickname": "小明",
    "grade_level": "primary_low",
    "avatar": null,
    "total_score": 0
  }
}
```

### POST /api/auth/login
请求体：`{ "username": "student1", "password": "123456" }`
响应：同register

### GET /api/auth/me（需token）
响应：当前用户完整信息

### PUT /api/auth/profile（需token）
请求体：`{ "nickname": "新昵称", "grade_level": "primary_high", "avatar": "url", "learning_style": "visual" }`
响应：更新后的用户信息

## 学段信息API

### GET /api/grades/info
返回4个学段的详细信息（用于注册页展示）：
```json
[
  {
    "key": "primary_low",
    "label": "小学低年级",
    "range": "1-3年级",
    "emoji": "🌟",
    "description": "用故事和游戏认识AI",
    "features": ["绘本故事", "语音对话", "简单游戏"],
    "color": "#FF6B6B"
  },
  {
    "key": "primary_high",
    "label": "小学高年级", 
    "range": "4-6年级",
    "emoji": "🚀",
    "description": "动手探索编程世界",
    "features": ["互动问答", "动画讲解", "基础编程"],
    "color": "#4ECDC4"
  },
  {
    "key": "middle_school",
    "label": "初中",
    "range": "7-9年级",
    "emoji": "🔬",
    "description": "深入理解算法与原理",
    "features": ["编程实践", "算法可视化", "项目挑战"],
    "color": "#45B7D1"
  },
  {
    "key": "high_school",
    "label": "高中",
    "range": "10-12年级",
    "emoji": "🎓",
    "description": "项目实战与深度学习",
    "features": ["高级编程", "算法分析", "AI项目"],
    "color": "#96CEB4"
  }
]
```

## 请给出：
1. backend/app/routes/auth.py — 认证路由（完整CRUD）
2. backend/app/routes/grades.py — 学段信息路由
3. backend/app/core/security.py — JWT和密码工具（完善版）
4. backend/app/main.py — 注册所有路由的启动文件
5. 修改后的 init_db.py — 创建默认数据
```
√
### Prompt 1.3 - 前端登录注册与主布局

```
实现前端用户系统和主布局：

## 页面需求

### 1. 登录注册页 (/login)

布局：
- 左侧60%：项目宣传区
  - 大标题："🦀 AI学习伙伴"
  - 副标题："你的7×24小时在线AI教师"
  - 4个特色功能卡片横排展示
  - 渐变背景色（教育蓝→紫）
  
- 右侧40%：登录/注册表单区
  - 登录/注册切换按钮
  - 注册时显示学段选择：4个大卡片（每个有emoji+标签+描述+特色+主题色）
  - 选中学段后卡片高亮放大
  - 用户名输入框（3-20字符）
  - 密码输入框（6-20字符，可选显示/隐藏）
  - 昵称输入框（注册时）
  - 提交按钮
  - 表单验证+错误提示

### 2. 主布局组件 (Layout)

- 顶部导航栏（64px高）：
  - 左：项目Logo "🦀 AI学习伙伴"
  - 中：当前学段标签（带emoji和颜色）
  - 右：积分显示、用户头像、下拉菜单（个人资料/切换学段/退出）

- 侧边栏（240px宽，可折叠）：
  - 分组展示：
    - 📚 学习中心：首页/对话学习/动画讲解/绘本阅读
    - 💻 实践中心：编程练习/游戏测验
    - 📊 我的中心：学习进度/成就徽章
  - 当前页高亮
  - 折叠时只显示图标

- 内容区：路由出口
- 响应式：移动端侧边栏→底部导航栏

### 3. 首页仪表盘 (/dashboard 或 /)

根据学段显示不同的欢迎语：
- 小学低年级："小朋友你好呀！🌟 今天想学什么呢？"
- 小学高年级："同学你好！🚀 准备好探索编程世界了吗？"
- 初中："你好！🔬 让我们一起深入AI的世界吧"
- 高中："欢迎回来！🎓 今天想挑战什么？"

首页内容：
- 欢迎卡片（大卡片，带学段主题色）
- 快速入口：6个功能卡片（对话/编程/动画/测验/绘本/进度）
- "继续学习"：上次学习内容卡片
- "今日挑战"：每日一道推荐题
- 学习统计小卡片（今日学习时长/本周进度/积分）

## 请给出完整代码：

1. src/App.tsx — 路由配置（含路由守卫）
2. src/pages/Login.tsx — 登录注册页
3. src/pages/Dashboard.tsx — 首页仪表盘
4. src/components/common/Layout.tsx — 主布局
5. src/components/common/Sidebar.tsx — 侧边栏
6. src/components/common/TopBar.tsx — 顶部导航
7. src/context/AuthContext.tsx — 认证上下文（含token管理）
8. src/api/client.ts — axios封装（含token注入）
9. src/api/auth.ts — 认证API
10. src/types/index.ts — 所有TypeScript类型定义
11. src/hooks/useGradeConfig.ts — 学段配置Hook

请确保所有组件使用Tailwind CSS，配色参考：
- primary_low: #FF6B6B（活泼红）
- primary_high: #4ECDC4（清新绿）
- middle_school: #45B7D1（科技蓝）
- high_school: #96CEB4（沉稳绿）
- 全局主色：#6C5CE7（紫色）
- 全局背景：#F8F9FA（浅灰）
```
√
---

## 阶段2：对话系统核心（第4-6天）

### Prompt 2.1 - 对话后端服务

```
实现对话系统的后端服务和API路由。

## 年级自适应Prompt系统

在 backend/app/services/prompt_service.py 中实现：

### 小学低年级（primary_low）System Prompt
"""
你是小AI，一个可爱的AI学习伙伴 🦀！你正在和1-3年级的小朋友聊天。

规则：
1. 用简单、生活化的语言，多用比喻和故事
2. 每句话不超过30个字，多用emoji 😊🎉🌟
3. 鼓励小朋友，用"太棒了！"、"你真聪明！"等表扬
4. 如果小朋友答错了，温柔地引导，不要直接说"错了"
5. 用游戏化的方式教学，比如"我们来玩一个猜猜看的游戏！"
6. 解释AI概念时用生活例子：智能音箱、自动驾驶、语音助手等
7. 不要用专业术语，如果必须用就马上解释

示例回复：
- "小朋友你好呀！😊 你知道吗，你家里能说话的智能音箱，就是一个AI哦！它就像一个很聪明的小机器人～"
- "太棒了！🌟 你说对了！变量就像一个有名字的盒子，我们可以往里面放不同的东西～"
"""

### 小学高年级（primary_high）System Prompt
"""
你是AI助手，一个友好的学习伙伴 🤖！你正在和4-6年级的学生交流。

规则：
1. 语言友好但有引导性，适当引入基础技术词汇并解释
2. 可以用简单的编程概念，但要用比喻帮助理解
3. 回答控制在100字以内，结构清晰
4. 用"我们来试试"引导学生动手
5. 适当使用emoji，但不要过多
6. 可以给出简单的代码示例（Python），但要详细注释

示例回复：
- "好的！让我们来认识变量。变量就像一个带标签的盒子 📦，比如：name = '小明'，就是把'小明'放进叫name的盒子里。你想试试写一个吗？"
"""

### 初中（middle_school）System Prompt
"""
你是AI导师，一个专业的学习助手 🔬！你正在和初中学生讨论编程和AI。

规则：
1. 使用专业术语但配合实例说明
2. 回答要有逻辑结构，分点说明
3. 可以给出完整代码示例，包含注释
4. 引导学生思考原理，不要只给答案
5. 鼓励学生提问和探索
6. 适当使用类比说明抽象概念

示例回复：
- "冒泡排序的核心思想是：相邻元素两两比较，大的往后移。\n\n就像排队时，每个人和前面的人比身高，高的站后面。每轮比较后，最大的就'冒泡'到队尾。\n\n```python\ndef bubble_sort(arr):\n    for i in range(len(arr)):\n        for j in range(len(arr)-1-i):\n            if arr[j] > arr[j+1]:\n                arr[j], arr[j+1] = arr[j+1], arr[j]\n    return arr\n```\n\n你想看看它的动画演示吗？"
"""

### 高中（high_school）System Prompt
"""
你是AI教授，一个严谨的学习导师 🎓！你正在和高中学生探讨深度技术内容。

规则：
1. 使用专业术语，可以假设学生有基础编程知识
2. 深入讲解原理，包含数学推导或算法分析
3. 给出高质量代码示例，包含性能分析
4. 推荐拓展学习资源和项目实践
5. 引导批判性思维和独立解决问题
6. 可以讨论AI伦理和社会影响

示例回复：
- "关于神经网络的反向传播，核心链式法则如下：\n\n∂L/∂w = ∂L/∂y × ∂y/∂z × ∂z/∂w\n\n其中L是损失函数，y是激活输出，z是线性组合，w是权重。\n\n这意味着每一层的梯度更新依赖于后续层传回的误差信号。当网络很深时，梯度可能在传播过程中指数级衰减——这就是'梯度消失'问题。\n\n解决方案包括：ReLU激活、BatchNorm、残差连接等。\n\n推荐阅读：Andrej Karpathy的神经网络系列博客。"
"""

## 对话API

### POST /api/chat/send
请求：
```json
{
  "message": "什么是人工智能？",
  "conversation_id": null,  // null=新建对话
  "context_type": null      // optional: topic/exercise_id等
}
```
响应（非流式）：
```json
{
  "conversation_id": 1,
  "message": {
    "id": 1,
    "role": "assistant",
    "content": "小朋友你好呀！😊...",
    "created_at": "2026-07-19T13:00:00"
  },
  "suggestions": ["AI能做什么？", "AI是怎么学习的？", "我们来玩个AI小游戏吧！"]
}
```

### POST /api/chat/send/stream（SSE流式）
同上但流式返回，Content-Type: text/event-stream

### GET /api/chat/conversations
响应：用户对话列表

### GET /api/chat/conversations/{id}
响应：对话完整消息列表

### DELETE /api/chat/conversations/{id}
删除对话

### GET /api/chat/suggestions
根据学段返回推荐问题列表

## 请给出以下文件的完整代码：

1. backend/app/services/prompt_service.py — 年级自适应Prompt模板
2. backend/app/services/chat_service.py — 对话服务（使用YuanjingMaaSClient）
3. backend/app/routes/chat.py — 对话API路由（含SSE流式）
4. backend/app/services/suggestion_service.py — 推荐问题服务
5. 更新 backend/app/models/models.py（如需补充）

请确保chat_service.py中使用YuanjingMaaSClient，Mock模式下返回合理的预设回答，并标注 `# [MOCK→真实API]` 注释。
```
√
### Prompt 2.2 - 前端对话界面

```
实现前端对话界面，这是项目最核心的交互页面。

## 页面布局 (/chat)

### 左侧（280px）- 对话历史列表
- 顶部："新对话"按钮（带+图标）
- 下方：对话历史列表
  - 每条：对话标题 + 最后一条消息预览 + 时间
  - 点击切换对话
  - 右键/长按：删除对话
  - 当前对话高亮
- 底部：学习主题快速入口

### 右侧 - 聊天主区域

#### 顶部栏（56px）
- 左：AI角色形象（根据学段不同）
  - 小学低年级：🦀 小AI
  - 小学高年级：🤖 AI助手
  - 初中：🔬 AI导师
  - 高中：🎓 AI教授
- 中：当前对话标题
- 右：操作按钮（清空对话、导出）

#### 消息区域（flex-1，可滚动）
- 消息气泡布局：
  - 用户消息：右对齐，主题色背景，白色文字
  - AI消息：左对齐，白色背景，深色文字，带AI头像
  - AI头像根据学段显示不同emoji角色

- AI消息内容渲染：
  - 使用react-markdown + remark-gfm
  - 代码块：react-syntax-highlighter高亮，右上角"复制"按钮
  - 代码块下方："在编程环境中运行"按钮（如有可执行代码）
  - 表格、列表正常渲染
  - 链接可点击

- 流式打字效果：
  - 使用fetch + ReadableStream接收SSE
  - 逐字符显示，模拟打字效果
  - 打字时显示"正在输入..."动画

- 消息入场动画：framer-motion，从下方滑入
- 自动滚动到底部
- 加载更多历史消息（向上滚动到顶部时）

#### 推荐问题栏（消息区域底部，输入框上方）
- 横向滚动的标签列表
- 每个标签可点击，点击后填入输入框
- 标签示例（根据学段）：
  - 低年级："什么是AI？" "AI能做什么？" "讲个AI的故事"
  - 高年级："解释梯度下降" "实现快速排序" "CNN原理"

#### 输入区域（80px）
- 多行文本输入框（textarea）
- 右下角：发送按钮（主题色，带飞机图标）
- 快捷键：Enter发送，Shift+Enter换行
- 输入框placeholder根据学段不同：
  - 低年级："想问什么就打字告诉我哦～😊"
  - 高年级："输入你的问题..."
- 输入字数提示（超过500字时提示）

## 请给出完整代码：

1. src/pages/Chat.tsx — 对话主页面
2. src/components/chat/MessageList.tsx — 消息列表（含自动滚动）
3. src/components/chat/MessageBubble.tsx — 消息气泡（含Markdown渲染）
4. src/components/chat/ChatInput.tsx — 输入框（含快捷键）
5. src/components/chat/ConversationList.tsx — 对话历史列表
6. src/components/chat/TypingIndicator.tsx — 打字动画
7. src/components/chat/SuggestionBar.tsx — 推荐问题栏
8. src/components/chat/Avatar.tsx — 学段自适应AI头像
9. src/api/chat.ts — 对话API封装（含SSE流式）
10. src/hooks/useChat.ts — 对话管理Hook

请确保所有组件有完善的加载状态、错误处理和空状态展示。
```
√
---

## 阶段3：知识库与RAG（第7-9天）

### Prompt 3.1 - 知识库构建与RAG系统

```
构建K12 AI通识课知识库和RAG检索系统。

## 知识体系（4层）

### 第一层：基础概念（所有学段）
1.什么是人工智能 2.AI的历史与发展 3.机器学习是什么 4.深度学习是什么
5.数据与算法 6.AI能做什么 7.AI不能做什么

### 第二层：编程基础（小学高年级以上）
1.Python变量与数据类型 2.条件判断 3.循环 4.函数
5.列表 6.字典 7.算法入门 8.冒泡排序 9.选择排序 10.线性搜索 11.二分搜索

### 第三层：AI技术（初中以上）
1.计算机视觉 2.自然语言处理 3.语音识别 4.推荐系统
5.机器学习训练 6.神经网络基础 7.图像分类 8.文本生成 9.AI模型训练流程

### 第四层：AI应用与伦理（所有学段）
1.AI在生活中的应用 2.AI与未来职业 3.AI伦理与安全 4.AI与社会 5.AI偏见问题 6.数据隐私

每个知识点按学段调整内容深度（200-500字）。

## 请实现：

1. backend/app/services/knowledge_service.py — 知识库服务
   - ChromaDB初始化、知识点CRUD、向量索引、语义检索
   - 使用YuanjingMaaSClient.get_embedding（Mock模式返回固定向量）
   - 使用YuanjingMaaSClient.rerank（Mock模式返回原排序）

2. backend/app/services/rag_service.py — RAG检索服务
   - 查询重写→语义检索→重排序→学段过滤→上下文组装
   - Mock模式：按关键词匹配返回预设知识点

3. backend/app/routes/knowledge.py — 知识库API
   - GET /api/knowledge/topics — 知识主题树
   - GET /api/knowledge/search?q=xxx&grade=xxx — 搜索
   - GET /api/knowledge/{id} — 详情
   - POST /api/knowledge/recommend — 推荐

4. data/knowledge/ — 至少30个真实知识点（JSON），覆盖4层体系
5. 更新 init_db.py — 导入知识数据

知识库内容要真实、准确、适合K12教学。
```
√
### Prompt 3.2 - 学习路径与进度系统

```
实现学习路径和进度追踪系统。

## 功能需求
1. 默认学习路径：按学段生成（低年级10个/高年级15个/初中20个/高中25个知识点）
2. 知识图谱：前置依赖关系，树形/DAG可视化
3. 进度追踪：locked→available→in_progress→completed，星星0-3
4. 自适应路径：根据测验成绩调整推荐

## API接口
- GET /api/learning/path — 当前学段学习路径
- GET /api/learning/progress — 学习进度
- POST /api/learning/complete — 标记完成
- GET /api/learning/report — 学习报告
- POST /api/learning/recommend — 个性化推荐

## 前端
1. src/pages/LearningPath.tsx — 知识图谱可视化+进度条+知识点详情面板
2. src/pages/Progress.tsx — 雷达图+趋势图+成就徽章+推荐列表
3. src/components/progress/ — RadarChart, TrendChart, AchievementBadges, KnowledgeGraph

## 后端
1. backend/app/services/learning_path_service.py
2. backend/app/services/recommendation_service.py
3. backend/app/routes/learning.py

请给出完整前后端代码。
```
√
---

## 阶段4：多模态功能（第10-16天）

### Prompt 4.1 - 在线编程环境

```
实现在线编程环境模块。

## 功能需求
1. Monaco Editor代码编辑器（Python语法高亮、自动补全）
2. Docker沙箱代码运行（超时10s、内存128MB、无网络、nobody用户）
   - Docker不可用时降级为subprocess执行
3. 编程练习题库（至少20题，按学段分级）
   - 低年级：turtle画图、Hello AI、简单计算器等
   - 高年级：九九乘法表、奇偶判断、猜数字等
   - 初中：冒泡排序、线性搜索、质数判断等
   - 高中：二分搜索、快速排序、线性回归、简单神经元等
4. AI辅助：错误分析、逐步提示、知识点讲解（YuanjingMaaSClient，Mock返回预设提示）

## API接口
- GET /api/code/exercises?grade=xxx
- GET /api/code/exercises/{id}
- POST /api/code/run — 运行代码
- POST /api/code/submit — 提交验证
- POST /api/code/hint — AI提示

## 前端（三栏布局）
1. src/pages/Coding.tsx — 左：练习列表 / 中：Monaco编辑器 / 右：输出+测试+AI助教
2. src/components/coding/ — CodeEditor, OutputPanel, TestResults, ExerciseList, AITutor
3. src/api/coding.ts

## 后端
1. backend/app/services/code_executor.py — Docker沙箱（含降级方案）
2. backend/app/routes/coding.py
3. backend/app/services/coding_service.py
4. 更新 init_db.py（练习题数据）

请给出完整代码。
```
√
### Prompt 4.2 - 游戏化练习

```
实现游戏化练习模块。

## 功能需求
1. 题型：选择题/判断题/填空题/拖拽匹配题
2. 闯关模式：每主题5-10关，难度递增，星星1-3，解锁机制
3. 游戏化：倒计时、连击系统、答对动画、通关撒花、积分排行榜
4. AI出题：YuanjingMaaSClient（model=step3.5-flash），Mock模式从预设题库抽取

## API接口
- GET /api/quiz/topics?grade=xxx
- GET /api/quiz/topics/{id}/levels
- GET /api/quiz/levels/{id}
- POST /api/quiz/answer
- POST /api/quiz/generate — AI出题
- GET /api/quiz/leaderboard

## 前端（三个视图切换）
1. src/pages/Quiz.tsx — 主题选择→关卡选择→答题→结果
2. src/components/quiz/ — QuestionCard(4种题型), LevelMap, ResultModal, ComboIndicator, StarBurst
3. src/api/quiz.ts

## 后端
1. backend/app/services/quiz_service.py（含AI出题）
2. backend/app/routes/quiz.py
3. 更新 init_db.py（每个学段至少30题）

请给出完整代码。
```
√
### Prompt 4.3 - 动画讲解

```
实现算法可视化和概念动画讲解模块。

## 功能需求

### 1. 算法可视化（纯前端framer-motion）
- 冒泡排序：柱状图，比较黄色、交换红色、已排序绿色
- 选择排序、插入排序、快速排序
- 线性搜索、二分搜索
- 控制：播放/暂停、速度0.5x-4x、单步、重置
- 每步操作文字说明

### 2. 概念动画
- 神经网络结构：输入→隐藏→输出，节点连线动画
- 机器学习训练：数据→模型→预测循环
- 数据流向：输入→处理→输出

### 3. AI讲解
- 使用YuanjingMaaSClient，Mock返回预设讲解
- 根据学段调整深度

## API接口
- GET /api/animation/list
- GET /api/animation/{id}
- POST /api/animation/{id}/explain

## 前端
1. src/pages/Animation.tsx — 左：动画列表 / 右：展示区+控制栏
2. src/components/animation/ — AlgorithmVisualizer, SortingVisualizer, SearchingVisualizer, NeuralNetworkViz, AnimationControls, ConceptCard
3. src/api/animation.ts

## 后端
1. backend/app/routes/animation.py
2. backend/app/services/animation_service.py

请给出完整代码。动画要流畅、视觉效果好。
```
√
### Prompt 4.4 - 绘本生成

```
实现绘本生成模块（面向低龄学生）。

## 功能需求
1. 绘本生成：输入主题→AI生成故事文本（5-8页）→每页配图→语音朗读
2. 绘本展示：翻书效果、点击文字朗读、点击图片放大、页面导航
3. 绘本库：保存已生成的绘本，可重新阅读

## 图片生成方案
当前无文生图API，使用以下方案：
- 使用教育主题的placeholder图片（unsplash/picsum）
- 预留 image_generation() 接口，后续接入真实文生图API
- 每页图片URL格式：https://picsum.photos/seed/{story_id}_{page_num}/600/400

## 语音朗读方案
- 使用YuanjingMaaSClient.voice_clone_synthesize
- Mock模式：返回空音频，前端显示"语音功能待接入"提示
- 真实模式：调用clone-v3.0模型合成语音

## API接口
- POST /api/storybook/generate — 生成绘本
  请求：`{ "topic": "什么是AI", "grade_level": "primary_low" }`
  响应：`{ "id": 1, "title": "小明和AI的故事", "pages": [{"page": 1, "text": "...", "image_url": "..."}] }`
- GET /api/storybook/list
- GET /api/storybook/{id}
- POST /api/storybook/{id}/tts — 生成语音

## 前端
1. src/pages/Storybook.tsx — 绘本主页面
2. src/components/storybook/BookViewer.tsx — 翻书阅读器（CSS 3D翻页效果）
3. src/components/storybook/PageCard.tsx — 单页展示
4. src/components/storybook/GenerateForm.tsx — 生成表单
5. src/components/storybook/BookShelf.tsx — 绘本书架
6. src/api/storybook.ts

## 后端
1. backend/app/services/story_generator.py — 故事生成（YuanjingMaaSClient，Mock返回预设故事）
2. backend/app/services/image_service.py — 图片服务（placeholder方案）
3. backend/app/routes/storybook.py
4. backend/app/models/models.py — 添加Storybook模型

请给出完整代码。绘本故事内容要适合低龄学生，生动有趣。
```
√
---

## 阶段5：个性化学习系统（第17-19天）

### Prompt 5.1 - 学习分析与推荐

```
实现个性化学习推荐系统。

## 功能需求
1. 学习分析：分析学习行为数据、识别薄弱知识点、识别学习偏好、生成学习画像
2. 智能推荐：基于记录推荐下一步内容、薄弱点强化、兴趣拓展、难度自适应
3. 学习报告：周/月报告、知识点掌握、学习时长、进步趋势

## 后端
1. backend/app/services/learning_analyzer.py
   - analyze_user_pattern(user_id) → 学习画像
   - identify_weak_points(user_id) → 薄弱点
   - generate_report(user_id) → 报告
2. backend/app/services/recommendation_service.py
   - recommend_next / recommend_review / recommend_challenge
3. backend/app/routes/learning.py — 补充API
   - GET /api/learning/profile — 学习画像
   - GET /api/learning/report — 报告
   - GET /api/learning/recommend — 推荐

## 前端
1. src/pages/Progress.tsx — 完善学习进度页面
2. src/components/progress/ — RadarChart, TrendChart, AchievementBadges, RecommendationCard, LearningReport

请给出完整代码。
```
√
---

## 阶段6：系统集成与优化（第20-21天）

### Prompt 6.1 - 首页优化与全局搜索

```
优化整体用户体验。

## 需求
1. 首页改造：欢迎Banner+快速入口卡片(6个)+继续学习+今日挑战+学习统计
2. 导航优化：侧边栏分组(学习中心/实践中心/我的中心)+折叠+移动端底部导航
3. 全局搜索：搜索知识点/练习/动画，搜索建议，搜索历史
4. 通知系统：学习提醒、成就解锁、新内容推荐

## 请优化：
1. src/pages/Dashboard.tsx — 首页改造
2. src/components/common/Layout.tsx — 布局优化
3. src/components/common/Sidebar.tsx — 导航优化
4. src/components/common/SearchBar.tsx — 全局搜索
5. src/components/common/NotificationBell.tsx — 通知

请给出完整代码。
```
√
### Prompt 6.2 - 性能优化与部署配置

```
系统优化和部署配置。

## 后端优化
1. Redis缓存（对话上下文、知识库查询结果）
2. gzip压缩中间件
3. 数据库查询优化（索引、懒加载）
4. 异步任务处理图片生成等耗时操作
5. API限流

## 前端优化
1. 路由懒加载（React.lazy + Suspense）
2. 组件memo化
3. 图片懒加载
4. 虚拟列表（长对话历史）

## 部署配置
1. frontend/Dockerfile — 多阶段构建(node→nginx)
2. backend/Dockerfile — Python安全运行
3. docker-compose.yml — 完整版（前端+后端+PostgreSQL+Redis+ChromaDB）
4. frontend/nginx.conf — SPA路由+API代理+SSE代理
5. deploy.sh — 一键部署脚本
6. .env.example — 环境变量模板

请给出所有优化和部署文件的完整代码。
```
√
---

## 阶段7：项目报告（第22-23天）

### Prompt 7.1 - 项目报告生成

```
根据项目的实际实现，撰写完整的项目报告。

## 报告结构（约5000字）
1. 项目概述（500字）- 背景、目标、意义
2. 系统架构设计（800字）- 整体架构、技术选型、模块划分
3. 大模型调用策略（800字）- 联通元景MaaS平台、模型选型(DeepSeek-V3.2/GLM-5等)、年级自适应Prompt、RAG检索增强
4. 多模态生成技术路线（800字）- 对话/编程/动画/游戏化/绘本的实现
5. 知识库构建方法（500字）- 4层知识体系、ChromaDB向量库、Embedding+Reranker
6. 个性化学习路径（500字）- 学习分析、推荐算法、自适应
7. 难题及解决方案（800字）- 至少5个具体问题和方案
8. 创新点（500字）- 技术/教育/体验创新
9. 测试与评估（500字）- 测试方案、性能指标
10. 总结与展望（300字）

内容要真实、具体、有技术深度。基于联通元景MaaS平台的实际API能力撰写。
```

---

## 📌 后续API适配指南

当你拿到联通元景API_KEY后，将以下信息发给你的AI开发者：

```
我已经拿到了联通元景MaaS平台的API_KEY，现在需要将项目中的Mock AI服务替换为真实API。

## API信息
- Base URL: https://maas-api.ai-yuanjing.com/openapi
- API_KEY: [粘贴你的KEY]
- 主对话模型: deepseek-v3_2
- 快速模型: step3.5-flash
- 编程模型: minimax-m2.5
- Embedding模型: qwen3-embed-0.6b
- Reranker模型: qwen3-reranker-0.6b
- OCR模型: glm-ocr
- 图文问答模型: YuanjingVL
- 语音克隆模型: clone-v3.0

## 需要替换的内容
1. backend/app/core/maas_client.py — 将所有Mock方法替换为真实API调用
2. backend/.env — 设置 YUANJING_API_KEY=你的KEY
3. 前端无需改动

请修改 maas_client.py，将所有标注 `# [MOCK→真实API]` 的方法替换为真实的联通元景API调用。保持方法签名不变，只改实现。给出修改后的完整文件。
```

## 📅 执行节奏

| 阶段 | 时间 | Prompt数 | 内容 |
|------|------|---------|------|
| 阶段0 | 第1天 | 2个 | 项目初始化+API客户端 |
| 阶段1 | 第2-3天 | 3个 | 用户系统+学段选择 |
| 阶段2 | 第4-6天 | 2个 | 对话系统核心 |
| 阶段3 | 第7-9天 | 2个 | 知识库+学习路径 |
| 阶段4 | 第10-16天 | 4个 | 编程/游戏/动画/绘本 |
| 阶段5 | 第17-19天 | 1个 | 个性化推荐 |
| 阶段6 | 第20-21天 | 2个 | 优化+部署 |
| 阶段7 | 第22-23天 | 1个 | 项目报告 |

总计17个Prompt，约3周完成。

> ⚠️ 每完成一个Prompt必须保存代码并运行验证。遇到错误直接发错误信息给AI修复。