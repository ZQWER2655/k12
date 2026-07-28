# K12 AI教学助手

基于大语言模型构建的面向K12阶段（小学至高中）AI通识课程的对话智能体，为学生提供交互式、多模态、个性化的在线学习体验。

## 技术栈

### 前端
- React 18 + TypeScript
- Vite 5
- Tailwind CSS 4（@tailwindcss/vite 插件）
- React Router DOM
- Axios
- Lucide React
- Framer Motion
- Recharts

### 后端
- Python 3.11+
- FastAPI
- SQLAlchemy (ORM)
- SQLite (开发) / PostgreSQL (生产)
- Python-Jose (JWT)
- Passlib (密码加密)
- Uvicorn

### AI/ML
- 联通元景MaaS平台（OpenAI兼容接口）
- ChromaDB (向量数据库)
- OpenAI Embeddings

### 部署
- Docker + Docker Compose
- Nginx

## 项目结构

```
k12-classmate/
├── frontend/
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
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   └── .env.example
├── backend/
│   ├── app/
│   │   ├── api/           # API 路由（版本化 v1）
│   │   │   └── v1/
│   │   ├── core/          # 核心配置（config/database/security/maas_client/redis/rate_limit…）
│   │   ├── models/        # 数据模型
│   │   ├── schemas/       # Pydantic Schema
│   │   ├── services/      # 业务服务
│   │   ├── rag/           # 知识库检索（RAG）
│   │   ├── sandbox/       # 代码执行沙箱
│   │   ├── tasks/         # 异步任务（Celery）
│   │   ├── utils/         # 工具函数
│   │   ├── main.py
│   │   └── init_db.py
│   ├── data/
│   │   ├── knowledge/     # 知识库数据
│   │   ├── exercises/     # 编程练习题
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

## 快速开始

### 前置要求

- Node.js 18+
- Python 3.11+（3.13 已验证可用）
- npm
- Docker / Docker Compose（可选，用于一键全栈部署）

### 推荐使用：一键启动脚本（launcher.py）

项目根目录提供了 `launcher.py`，可**一条命令同时启动后端（FastAPI，8000）与前端（Vite，5173）**，并在按下 `Ctrl+C` 时一并关闭。脚本会自动检测前端依赖，缺失时执行 `npm install`。

```bash
# 1)（首次）安装后端依赖，建议使用仓库自带的虚拟环境
cd backend
python -m venv venv
# Windows:    venv\Scripts\activate
# macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
cd ..

# 2) 在仓库根目录一键启动前后端
python launcher.py
```

启动成功后：
- 前端：http://localhost:5173
- 后端 API 文档：http://localhost:8000/docs

> 说明：launcher 使用当前 Python 解释器（即上一步激活的 venv）运行后端，
> 因此请先安装好后端依赖再执行 `python launcher.py`。
> 仓库已附带 `backend/.env` 与本地 SQLite 数据库（`k12_ai_tutor.db`，含示例数据），
> 开箱即用，无需额外初始化。

### 手动分别启动（备选）

```bash
# 后端（端口 8000）
cd backend
pip install -r requirements.txt
python main.py          # 内部以 uvicorn 启动，端口 8000、开启热重载
# 等价写法：uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

# 前端（端口 5173，另开一个终端）
cd frontend
npm install
npm run dev
```

前端通过 Vite 开发代理把 `/api` 转发到 `http://localhost:8000`，因此无需单独配置跨域。

### 使用 Docker Compose（全栈）

```bash
docker-compose up --build
```

会拉起 postgres / redis / chromadb / sandbox / backend / frontend 等完整服务（详见 `docker-compose.yml`）。

### API文档

启动后端服务后，访问以下地址查看API文档：
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## 环境变量配置

### 前端环境变量 (.env)

```env
VITE_API_URL=http://localhost:8000
VITE_WS_URL=ws://localhost:8000
VITE_APP_NAME=K12 AI Teaching Assistant
VITE_APP_VERSION=1.0.0
```

> 开发环境通过 Vite 代理（见 `frontend/vite.config.ts`）把 `/api` 转发到
> `http://localhost:8000`，因此通常无需单独设置 `VITE_API_URL`。

### 后端环境变量 (.env)

```env
PROJECT_NAME=K12 AI Teaching Assistant
VERSION=1.0.0
DEBUG=true

# 数据库（开发环境使用 SQLite，零运维；生产可改为 PostgreSQL）
DATABASE_URL=sqlite:///./k12_ai_tutor.db

API_V1_STR=/api/v1
SECRET_KEY=your-secret-key-here-change-in-production
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=10080

# 联通元景 MaaS（兼容 OpenAI 协议）
YUANJING_BASE_URL=https://maas-api.ai-yuanjing.com/openapi
YUANJING_API_KEY=your-yuanjing-api-key-here
LLM_PRIMARY_MODEL=deepseek-v3_2
LLM_FAST_MODEL=step3.5-flash
LLM_CODING_MODEL=minimax-m2.5
EMBEDDING_MODEL=qwen3-embed-0.6b
RERANKER_MODEL=qwen3-reranker-0.6b

CHROMA_DB_PATH=./chroma_db
CHROMA_COLLECTION_NAME=k12_ai_knowledge
CHROMA_PERSISTENT=true

CORS_ORIGINS=http://localhost:5173,http://localhost:3000

REDIS_URL=redis://localhost:6379/0
REDIS_ENABLED=false
REDIS_PASSWORD=

CELERY_BROKER_URL=redis://localhost:6379/0
CELERY_RESULT_BACKEND=redis://localhost:6379/0

CACHE_TTL_CONVERSATION=86400
CACHE_TTL_KNOWLEDGE_QUERY=1800
CACHE_TTL_KNOWLEDGE_POINT=3600
CACHE_TTL_LEARNING_PROGRESS=21600

RATE_LIMIT_DEFAULT=60/minute
RATE_LIMIT_AUTH_LOGIN=10/minute
RATE_LIMIT_AUTH_REGISTER=5/minute
RATE_LIMIT_CHAT_MESSAGE=30/minute
RATE_LIMIT_CODE_EXECUTE=10/minute
RATE_LIMIT_STORYBOOK_GENERATE=5/minute

ENCRYPTION_KEY=your-encryption-key-here-32-bytes

SANDBOX_URL=http://localhost:8002
```

## 主要功能

- **智能对话**: 基于大语言模型的AI教学助手，提供个性化学习辅导
- **年级自适应**: 根据学生年级自动调整内容难度和语言风格
- **知识图谱**: 可视化展示AI概念之间的关系
- **编程沙箱**: 安全的代码执行环境，支持Python等编程语言
- **趣味测验**: 游戏化的学习测验，支持多种题型
- **动画演示**: 算法和概念的可视化动画演示
- **绘本生成**: AI生成的互动绘本，支持语音朗读
- **学习进度**: 个性化学习路径和进度跟踪

## 联通元景API配置

项目支持联通元景MaaS平台的OpenAI兼容接口：

- Base URL: `https://maas-api.ai-yuanjing.com/openapi/`
- LLM接口: `/compatible-mode/v1/chat/completions`
- Embedding: `/compatible-mode/v1/embeddings`
- OCR: `model=glm-ocr`
- 语音合成: `model=clone-v3.0`

可用模型: `deepseek-v3_2`, `glm-5`, `kimi-k2.6`, `minimax-m2.5`, `step3.5-flash`, `yuanjing-70b-chat`

启用真实 AI 能力（仓库自带的 `backend/.env` 已预填一个 `YUANJING_API_KEY`，可直接使用；如需更换）：
1. 编辑 `backend/.env`，确认 `YUANJING_API_KEY` 为有效密钥；
2. 重启后端（或重新执行 `python launcher.py`）。

## 开发指南

### 代码规范

- 前端使用 TypeScript，遵循 ESLint 规范
- 后端使用 Python，遵循 PEP8 规范
- 使用 Git Flow 工作流

### 提交规范

- `feat`: 添加新功能
- `fix`: 修复bug
- `docs`: 文档更新
- `style`: 代码格式调整
- `refactor`: 代码重构
- `test`: 测试用例
- `chore`: 构建/工具相关

## 许可证

MIT License

## 贡献

欢迎提交 Issue 和 Pull Request！