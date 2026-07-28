# K12 AI 教学助手 — Code Wiki

> 本文档为 K12 AI 教学助手项目的完整代码知识库,涵盖项目整体架构、模块职责、关键类与函数、依赖关系及运行方式等内容。
>
> - **项目名称**: K12 AI Teaching Assistant(K12 AI 教学助手)
> - **版本**: 1.0.0
> - **定位**: 面向 K12 阶段(小学至高中)的 AI 通识教育平台,提供交互式、多模态、个性化的在线学习体验
> - **License**: MIT

---

## 目录

- [1. 项目概览](#1-项目概览)
  - [1.1 项目定位](#11-项目定位)
  - [1.2 技术栈](#12-技术栈)
  - [1.3 核心功能](#13-核心功能)
  - [1.4 顶层目录结构](#14-顶层目录结构)
- [2. 整体架构](#2-整体架构)
  - [2.1 架构图](#21-架构图)
  - [2.2 分层职责](#22-分层职责)
  - [2.3 请求处理流程](#23-请求处理流程)
- [3. 后端架构详解](#3-后端架构详解)
  - [3.1 后端目录结构](#31-后端目录结构)
  - [3.2 主入口与中间件](#32-主入口与中间件)
  - [3.3 配置管理(core/config)](#33-配置管理coreconfig)
  - [3.4 API 路由层(api/v1)](#34-api-路由层apiv1)
  - [3.5 数据模型层(models)](#35-数据模型层models)
  - [3.6 Pydantic Schema 层(schemas)](#36-pydantic-schema-层schemas)
  - [3.7 业务服务层(services)](#37-业务服务层services)
  - [3.8 核心组件(core)](#38-核心组件core)
  - [3.9 工具函数(utils)](#39-工具函数utils)
  - [3.10 异步任务(tasks)](#310-异步任务tasks)
  - [3.11 代码沙箱(sandbox)](#311-代码沙箱sandbox)
  - [3.12 数据库迁移(Alembic)](#312-数据库迁移alembic)
  - [3.13 初始化脚本](#313-初始化脚本)
  - [3.14 静态数据文件](#314-静态数据文件)
- [4. 前端架构详解](#4-前端架构详解)
  - [4.1 前端目录结构](#41-前端目录结构)
  - [4.2 构建与配置](#42-构建与配置)
  - [4.3 入口与路由](#43-入口与路由)
  - [4.4 状态管理(Context & Hooks)](#44-状态管理context--hooks)
  - [4.5 页面层(pages)](#45-页面层pages)
  - [4.6 组件层(components)](#46-组件层components)
  - [4.7 API 层(api)](#47-api-层api)
  - [4.8 类型定义(types)](#48-类型定义types)
- [5. 关键类与函数说明](#5-关键类与函数说明)
  - [5.1 后端关键类](#51-后端关键类)
  - [5.2 后端关键函数](#52-后端关键函数)
  - [5.3 前端关键组件](#53-前端关键组件)
  - [5.4 前端关键 Hooks](#54-前端关键-hooks)
- [6. 依赖关系](#6-依赖关系)
  - [6.1 模块依赖图](#61-模块依赖图)
  - [6.2 数据模型 ER 图](#62-数据模型-er-图)
  - [6.3 后端 Python 依赖](#63-后端-python-依赖)
  - [6.4 前端 NPM 依赖](#64-前端-npm-依赖)
  - [6.5 基础设施服务依赖](#65-基础设施服务依赖)
- [7. 项目运行方式](#7-项目运行方式)
  - [7.1 环境要求](#71-环境要求)
  - [7.2 环境变量配置](#72-环境变量配置)
  - [7.3 开发模式启动(本地)](#73-开发模式启动本地)
  - [7.4 一键启动脚本(Windows)](#74-一键启动脚本windows)
  - [7.5 Docker Compose 部署](#75-docker-compose-部署)
  - [7.6 数据库初始化](#76-数据库初始化)
  - [7.7 访问地址](#77-访问地址)
- [8. 测试体系](#8-测试体系)
  - [8.1 E2E 测试结构](#81-e2e-测试结构)
  - [8.2 测试用例清单](#82-测试用例清单)
  - [8.3 截图脚本](#83-截图脚本)
- [9. 部署架构](#9-部署架构)
  - [9.1 Docker Compose 服务清单](#91-docker-compose-服务清单)
  - [9.2 Nginx 配置](#92-nginx-配置)
  - [9.3 部署脚本 deploy.sh](#93-部署脚本-deploysh)
- [10. 架构特点与已知问题](#10-架构特点与已知问题)
  - [10.1 设计亮点](#101-设计亮点)
  - [10.2 已知问题](#102-已知问题)

---

## 1. 项目概览

### 1.1 项目定位

K12 AI 教学助手是一个面向 K12 阶段(小学至高中)学生的人工智能通识教育平台,核心目标是让学生通过交互式、可视化、个性化的方式学习 AI 知识。平台支持按学段自适应(小学低年级 / 小学高年级 / 初中 / 高中),提供智能对话、编程练习、趣味测验、算法动画演示、AI 绘本生成、学习路径规划与学习进度分析等 8 大功能模块。

### 1.2 技术栈

| 层 | 技术 | 版本 |
|---|---|---|
| **前端框架** | React + TypeScript | React 18.2 + TS 5.3 |
| **前端构建** | Vite | 5.1 |
| **前端样式** | Tailwind CSS | 4.3 |
| **前端动画** | Framer Motion | 11.0 |
| **前端代码编辑器** | Monaco Editor | 4.7 |
| **前端图表** | Recharts + 自实现 SVG | 2.10 |
| **后端框架** | FastAPI | 0.139.0 |
| **后端 ASGI** | Uvicorn | 0.30.0 |
| **后端 ORM** | SQLAlchemy | 2.0.30 |
| **后端校验** | Pydantic + pydantic-settings | 2.13 / 2.5 |
| **数据库** | PostgreSQL 16(生产) / SQLite(开发) | — |
| **缓存** | Redis | 7 |
| **向量库** | ChromaDB | 0.4.24 |
| **异步任务** | Celery | 5.4.0 |
| **大模型 SDK** | OpenAI Python SDK(兼容元景 MaaS 协议) | 1.30.0 |
| **认证** | JWT(python-jose) + passlib(pbkdf2_sha256) | — |
| **限流** | slowapi | 0.1.9 |
| **数据库迁移** | Alembic | 1.13.1 |
| **容器化** | Docker + Docker Compose | — |
| **反向代理** | Nginx | 1.25 |

### 1.3 核心功能

| 模块 | 描述 |
|---|---|
| **智能对话** | 流式 SSE 输出,4 个学段对应 4 个 AI 角色(🦀 小AI / 🤖 AI助手 / 🔬 AI导师 / 🎓 AI教授) |
| **编程练习** | Monaco Editor 在线写代码,Docker 沙箱执行,AI 提示与讲解 |
| **趣味测验** | 24 主题 × 4 学段 ≈ 240 题,星星解锁、连击系统、排行榜 |
| **算法动画** | 4 种排序 + 2 种搜索 + 神经网络 + ML 训练流程可视化 |
| **AI 绘本** | 5 个预设故事 + AI 生成,翻页动画 + TTS 朗读 |
| **学习路径** | 4 层知识结构,拓扑排序,前置依赖,知识图谱 SVG |
| **学习进度** | 雷达图 / 趋势图 / 成就徽章 / 个性化推荐(下一步 / 复习 / 挑战) |
| **年级自适应** | 4 个学段独立 system prompt、问候语、推荐问题、placeholder |

### 1.4 顶层目录结构

```
new/
├── backend/              # FastAPI 后端服务
│   ├── app/              # 应用主目录(分层架构)
│   │   ├── api/v1/       # API 路由层
│   │   ├── core/         # 核心组件(配置/数据库/安全/缓存/限流/LLM/Celery)
│   │   ├── db/           # 数据库引擎
│   │   ├── models/       # SQLAlchemy 模型
│   │   ├── schemas/      # Pydantic Schema
│   │   ├── services/     # 业务服务层
│   │   ├── tasks/        # Celery 异步任务
│   │   ├── utils/        # 工具函数
│   │   ├── sandbox/      # 代码沙箱
│   │   ├── rag/          # RAG(预留)
│   │   ├── init_db.py    # 数据库初始化
│   │   └── main.py       # 应用入口
│   ├── alembic/          # 数据库迁移
│   ├── data/             # 知识点/练习题 JSON 数据
│   ├── chroma_db/        # ChromaDB 持久化数据
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
├── frontend/             # React + Vite 前端
│   ├── src/
│   │   ├── api/          # API 客户端
│   │   ├── components/   # UI 组件(7 大类)
│   │   ├── context/      # React Context(Auth)
│   │   ├── hooks/        # 自定义 Hooks(useChat, useGradeConfig)
│   │   ├── pages/        # 页面组件(9 个)
│   │   ├── types/        # TypeScript 类型定义
│   │   ├── utils/        # 工具函数(API 封装/storage)
│   │   ├── App.tsx       # 根组件 + 路由
│   │   └── main.tsx      # 入口
│   ├── scripts/          # 截图脚本(Playwright)
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   ├── Dockerfile
│   ├── nginx.conf
│   └── .env.example
├── postgres-init/        # PostgreSQL 初始化 SQL
├── tests/                # E2E 测试(Playwright + pytest)
│   ├── e2e/              # 测试用例
│   └── reports/          # 测试报告(HTML + Markdown)
├── docker-compose.yml    # 多服务编排
├── deploy.sh             # 部署脚本
├── redis.conf            # Redis 配置
├── launcher.py          # 统一启动器(替代 start.bat/stop.bat/start.ps1, 含可观测日志)
├── .env.example
└── README.md
```

---

## 2. 整体架构

### 2.1 架构图

```
┌─────────────────────────────────────────────────────────────────────┐
│                            客户端浏览器                              │
│                  React 18 + TypeScript + Tailwind                   │
└──────────────┬──────────────────────────────────────┬───────────────┘
               │ HTTP / SSE / WebSocket                │
               ▼                                      ▼
┌──────────────────────────┐         ┌────────────────────────────────┐
│   Nginx 反向代理(生产)   │         │     Vite Dev Server(开发)      │
│  HTTP/2 / TLS / CSP      │         │   /api 代理 → backend:8000      │
│  /api → backend:8000     │         │   /ws  代理 → backend:8000      │
└────────────┬─────────────┘         └────────────┬───────────────────┘
             │                                     │
             ▼                                     ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    FastAPI 后端(:8000)                             │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │ 中间件链: GZip → CORS → 安全头 → XSS 防护                     │  │
│  └──────────────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │ 路由层 /api/v1: auth / chat / code / quiz / animation /       │  │
│  │              storybook / knowledge / learning / grades        │  │
│  └──────────────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │ 业务服务层: chat / coding / quiz / story / animation /        │  │
│  │            knowledge_base / learning_path / recommendation /  │  │
│  │            rag / llm / prompt / code_executor                 │  │
│  └──────────────────────────────────────────────────────────────┘  │
└─────┬───────────────┬───────────────┬───────────────┬──────────────┘
      │               │               │               │
      ▼               ▼               ▼               ▼
┌──────────┐   ┌──────────┐   ┌──────────┐   ┌──────────────────┐
│PostgreSQL│   │  Redis   │   │ ChromaDB │   │  代码沙箱         │
│  (数据)  │   │(缓存+    │   │(向量检索)│   │ (Docker 子进程)   │
│          │   │ Celery)  │   │          │   │                  │
└──────────┘   └────┬─────┘   └──────────┘   └──────────────────┘
                    │
                    ▼
              ┌──────────────────┐
              │ Celery Worker/    │
              │ Beat (异步任务)   │
              └──────────────────┘

           ↓ 外部 AI 服务调用
┌──────────────────────────────────────────────────────────────────┐
│  联通元景 MaaS(OpenAI 兼容协议)                                   │
│  模型: deepseek-v3_2 / glm-5 / step3.5-flash / minimax-m2.5 /   │
│        qwen3-embed-0.6b / qwen3-reranker-0.6b                    │
│  能力: chat / embedding / rerank / TTS / ASR / OCR / 视觉问答    │
└──────────────────────────────────────────────────────────────────┘
           ↓ 备选
┌──────────────────────────────────────────────────────────────────┐
│  OpenAI API(DALL-E 3 图片生成,gpt-4 备用)                      │
└──────────────────────────────────────────────────────────────────┘
```

### 2.2 分层职责

| 层级 | 职责 | 后端 | 前端 |
|---|---|---|---|
| **表现层** | UI 渲染 / 路由 / 状态管理 | — | `pages/` + `components/` |
| **API 层** | 接收请求、参数校验、鉴权、响应 | `app/api/v1/` | `api/` + `utils/api.ts` |
| **业务服务层** | 核心业务逻辑、LLM 编排、外部调用 | `app/services/` | `hooks/` + `context/` |
| **数据访问层** | ORM、CRUD、缓存 | `app/models/` + `app/core/cache.py` | — |
| **基础设施** | DB、Redis、ChromaDB、沙箱、Celery | `app/core/` + `app/db/` + `app/sandbox/` | — |

### 2.3 请求处理流程

以 `POST /api/v1/chat/send/stream` 为例:

```
1. 浏览器 → Nginx/Vite Dev → backend:8000
2. FastAPI 中间件链: GZip → CORS → 安全头 → XSS 检测
3. 路由匹配: api_router(prefix=/api/v1) → chat_router(prefix=/chat) → /send/stream
4. 依赖注入: get_db() 注入数据库会话, get_current_user() 解 JWT 取用户
5. Pydantic 校验: StreamMessageRequest 校验请求体
6. 业务调用: chat_service.send_message_stream(...)
   → ConversationCache 取上下文(命中 Redis) / 未命中则查 DB
   → prompt_service.format_messages 注入学段 system prompt
   → yuanjing_client.chat_completion_stream 调用元景 MaaS
7. SSE 流式返回: 每收到一个 chunk → yield f"data: {chunk}\n\n"
8. 完成后: 写入 Message 表 + 更新 ConversationCache
```

---

## 3. 后端架构详解

### 3.1 后端目录结构

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py                 # FastAPI 应用入口
│   ├── init_db.py              # 完整数据库初始化(4 个初始化函数)
│   ├── api/
│   │   └── v1/
│   │       ├── router.py       # 路由聚合器
│   │       ├── auth.py         # 鉴权(注册/登录/me/profile)
│   │       ├── chat.py         # 对话(send/stream/conversations)
│   │       ├── coding.py       # 编程练习(run/submit/exercises/hint)
│   │       ├── quiz.py         # 测验(topics/levels/generate/answer/submit/progress/leaderboard)
│   │       ├── animation.py    # 动画(list/{id}/explain/categories)
│   │       ├── storybook.py    # 绘本(generate/list/{id}/tts)
│   │       ├── knowledge.py    # 知识点(topics/search/{id}/recommend/stats)
│   │       ├── learning.py     # 学习路径(path/progress/complete/recommend/profile/report/graph)
│   │       └── grades.py       # 学段信息
│   ├── core/
│   │   ├── config.py           # Settings(BaseSettings)
│   │   ├── database.py         # SQLAlchemy 引擎(旧)
│   │   ├── cache.py            # Redis 缓存(3 个领域缓存类)
│   │   ├── security.py         # JWT + 密码哈希 + get_current_user
│   │   ├── rate_limit.py       # slowapi 限流
│   │   ├── maas_client.py      # 元景 MaaS Client(单例)
│   │   └── celery_app.py       # Celery 实例 + Beat 调度
│   ├── db/
│   │   └── database.py         # SQLAlchemy 引擎(新,实际使用)
│   ├── models/
│   │   ├── user.py             # User 模型
│   │   ├── conversation.py     # Conversation + Message
│   │   ├── knowledge_point.py  # KnowledgePoint(4 层结构)
│   │   ├── learning_record.py  # LearningRecord
│   │   ├── quiz.py             # Quiz + Question + QuizResult + UserProgress
│   │   ├── storybook.py        # Storybook + StoryPage
│   │   └── models.py           # 旧版模型(单文件)
│   ├── schemas/
│   │   ├── user.py             # UserRegister/LoginResponse/TokenResponse
│   │   ├── chat.py             # SendMessageRequest/ChatResponse
│   │   ├── coding.py           # RunCodeRequest/SubmitCodeRequest
│   │   ├── quiz.py             # Question/Quiz/QuizResultResponse
│   │   ├── knowledge.py        # KnowledgePointResponse/SearchRequest
│   │   ├── learning.py         # LearningPathResponse/ProgressResponse
│   │   ├── storybook.py        # StorybookCreate/StoryPageResponse
│   │   └── schemas.py          # 旧版 schemas
│   ├── services/
│   │   ├── chat_service.py
│   │   ├── coding_service.py
│   │   ├── quiz_generator.py
│   │   ├── story_generator.py
│   │   ├── animation_service.py
│   │   ├── image_service.py
│   │   ├── image_generator.py
│   │   ├── knowledge_base.py
│   │   ├── knowledge_graph.py
│   │   ├── learning_path.py
│   │   ├── learning_analyzer.py
│   │   ├── recommendation.py
│   │   ├── rag_service.py
│   │   ├── llm_service.py
│   │   ├── prompt_service.py
│   │   ├── suggestion_service.py
│   │   ├── code_executor.py
│   │   └── mock/               # Mock 数据(无 API Key 时兜底)
│   ├── tasks/
│   │   ├── cleanup.py
│   │   ├── image_generation.py
│   │   └── story_generation.py
│   ├── utils/
│   │   ├── auth.py
│   │   ├── jwt_handler.py
│   │   └── id_generator.py
│   ├── sandbox/
│   │   └── code_executor.py
│   └── rag/                    # 预留
├── alembic/                    # 数据库迁移配置(versions/ 为空)
├── data/
│   ├── knowledge/              # 4 层知识点 JSON
│   └── exercises/              # 4 学段练习题 JSON
├── chroma_db/                  # ChromaDB 持久化
├── requirements.txt
├── Dockerfile
├── alembic.ini
├── init_db.py                  # 根目录精简初始化
├── init_knowledge.py           # 知识库专用初始化
└── .env.example
```

### 3.2 主入口与中间件

**文件**: [backend/app/main.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/main.py)

```python
app = FastAPI(
    title=settings.PROJECT_NAME,        # "K12 AI Tutor"
    version=settings.VERSION,           # "1.0.0"
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    docs_url="/docs",
    redoc_url="/redoc",
    description="基于大语言模型的K12 AI教学助手API服务"
)
```

**中间件链(注册顺序)**:

1. `GZipMiddleware(minimum_size=1024)` — Gzip 压缩
2. `CORSMiddleware` — 跨域(允许 5173/3000 端口)
3. `security_headers_middleware`(自定义) — 注入 `X-Content-Type-Options`、`X-Frame-Options`、CSP、HSTS 等安全头
4. `xss_protection_middleware`(自定义) — 检测请求体中 `<script>`、`javascript:`、`onXxx=` 等 XSS 模式,匹配则返回 400

**生命周期事件**:
- `startup_event`: `init_database()` → `init_redis()`(失败仅警告) → `init_rate_limiter(app)`
- `shutdown_event`: 仅日志

**异常处理**: 全局 `Exception` handler,返回 500 `{"detail": "Internal Server Error"}` 并记录 error 日志

**启动命令**:
```bash
# 开发
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
# 生产(Dockerfile)
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4 --loop uvloop --log-level info
```

### 3.3 配置管理(core/config)

**文件**: [backend/app/core/config.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/core/config.py)

`Settings(BaseSettings)` 类,通过 `pydantic-settings` 从 `.env` 读取:

| 分组 | 关键字段 | 默认值 |
|---|---|---|
| **项目基础** | `PROJECT_NAME`, `VERSION`, `DEBUG`, `API_V1_STR` | `"K12 AI Tutor"`, `"1.0.0"`, `False`, `"/api/v1"` |
| **数据库** | `DATABASE_URL` | `sqlite:///./k12_ai_tutor.db` |
| **JWT** | `SECRET_KEY`, `ALGORITHM`, `ACCESS_TOKEN_EXPIRE_MINUTES` | —, `HS256`, `10080`(7 天) |
| **元景 MaaS** | `YUANJING_BASE_URL`, `YUANJING_API_KEY`, `MAAS_ENABLED` | —, —, `False` |
| **OpenAI** | `OPENAI_API_KEY`, `OPENAI_MODEL` | —, `gpt-4` |
| **LLM 多模型** | `LLM_PRIMARY_MODEL`, `LLM_SECONDARY_MODEL`, `LLM_FAST_MODEL`, `LLM_CODING_MODEL` | `deepseek-v3_2`, `glm-5`, `step3.5-flash`, `minimax-m2.5` |
| **Embedding/Reranker** | `EMBEDDING_MODEL`, `RERANKER_MODEL` | `qwen3-embed-0.6b`, `qwen3-reranker-0.6b` |
| **ChromaDB** | `CHROMA_DB_PATH`, `CHROMA_COLLECTION_NAME` | `./chroma_db`, `k12_ai_knowledge` |
| **Redis** | `REDIS_URL`, `REDIS_ENABLED` | `redis://localhost:6379/0`, `True` |
| **Celery** | `CELERY_BROKER_URL`, `CELERY_RESULT_BACKEND` | — |
| **缓存 TTL** | `CACHE_TTL_CONVERSATION`, `CACHE_TTL_KNOWLEDGE_QUERY`, `CACHE_TTL_KNOWLEDGE_POINT`, `CACHE_TTL_LEARNING_PROGRESS` | `86400`, `1800`, `3600`, `21600` |
| **限流** | `RATE_LIMIT_DEFAULT`, `RATE_LIMIT_AUTH_LOGIN`, `RATE_LIMIT_AUTH_REGISTER`, `RATE_LIMIT_CHAT_MESSAGE`, `RATE_LIMIT_CODE_EXECUTE`, `RATE_LIMIT_STORYBOOK_GENERATE` | `60/minute`, `10/minute`, `5/minute`, `30/minute`, `10/minute`, `5/minute` |
| **沙箱** | `SANDBOX_URL`, `CODE_EXECUTOR_TIMEOUT`, `CODE_EXECUTOR_MEMORY` | —, `10`, `128m` |

提供 `@property`: `cors_origins_list`, `conversation_cache_ttl`, `knowledge_query_cache_ttl`, `knowledge_point_cache_ttl`, `learning_progress_cache_ttl`

### 3.4 API 路由层(api/v1)

#### 3.4.1 路由聚合

**文件**: [backend/app/api/v1/router.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/api/v1/router.py)

```python
api_router = APIRouter()
api_router.include_router(auth_router)        # /auth
api_router.include_router(grades_router)      # /grades
api_router.include_router(chat_router)        # /chat
api_router.include_router(knowledge_router)   # /knowledge
api_router.include_router(learning_router)    # /learning
api_router.include_router(coding_router)      # /code
api_router.include_router(animation_router)   # /animation
api_router.include_router(storybook_router)   # /storybook
api_router.include_router(quiz_router)        # /quiz
```

#### 3.4.2 端点清单

| 文件 | 前缀 | 端点 | 方法 | 功能 | 鉴权 |
|---|---|---|---|---|---|
| [auth.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/api/v1/auth.py) | `/auth` | `/register` | POST | 用户注册,返回 JWT | 否 |
| | | `/login` | POST | 用户登录,返回 JWT | 否 |
| | | `/me` | GET | 获取当前用户信息 | 是 |
| | | `/profile` | PUT | 更新当前用户资料 | 是 |
| [chat.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/api/v1/chat.py) | `/chat` | `/send` | POST | 发送消息(非流式) | 是 |
| | | `/send/stream` | POST | 流式发送(SSE) | 是 |
| | | `/conversations` | GET | 获取会话列表 | 是 |
| | | `/conversations/{id}` | GET | 获取会话详情 | 是 |
| | | `/conversations/{id}` | DELETE | 删除会话 | 是 |
| | | `/suggestions` | GET | 获取聊天建议 | 是 |
| [coding.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/api/v1/coding.py) | `/code` | `/run` | POST | 运行代码 | 是 |
| | | `/exercises` | GET | 获取练习列表 | 否 |
| | | `/exercises/{id}` | GET | 获取练习详情 | 否 |
| | | `/submit` | POST | 提交代码并跑测试 | 是 |
| | | `/hint` | POST | 获取 AI 提示 | 是 |
| | | `/explanation/{id}` | GET | 获取知识点讲解 | 是 |
| [quiz.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/api/v1/quiz.py) | `/quiz` | `/topics` | GET | 主题列表(含解锁状态) | 是 |
| | | `/topics/{id}/levels` | GET | 主题关卡列表 | 是 |
| | | `/generate` | POST | 生成测验(预设题库) | 是 |
| | | `/generate/ai` | POST | 生成测验(AI 生成) | 是 |
| | | `/answer` | POST | 提交单题答案 | 是 |
| | | `/submit` | POST | 提交整份测验 | 是 |
| | | `/progress` | GET | 用户进度 | 是 |
| | | `/leaderboard` | GET | 排行榜 | 否 |
| [animation.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/api/v1/animation.py) | `/animation` | `/list` | GET | 动画列表(可筛选) | 可选 |
| | | `/{id}` | GET | 动画详情 | 可选 |
| | | `/{id}/explain` | POST | 分学段讲解 | 可选 |
| | | `/categories/list` | GET | 分类列表 | 可选 |
| [storybook.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/api/v1/storybook.py) | `/storybook` | `/generate` | POST | 生成绘本 | 可选 |
| | | `/list` | GET | 绘本列表 | 可选 |
| | | `/{id}` | GET | 绘本详情 | 可选 |
| | | `/{id}/tts` | POST | 绘本页面 TTS | 可选 |
| [knowledge.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/api/v1/knowledge.py) | `/knowledge` | `/topics` | GET | 知识主题树(4 层) | 否 |
| | | `/search` | GET | 语义检索 | 否 |
| | | `/{id}` | GET | 知识点详情 | 否 |
| | | `/recommend` | POST | RAG 推荐 | 是 |
| | | `/` | GET | 知识点列表 | 否 |
| | | `/topic/{id}` | GET | 按主题获取 | 否 |
| | | `/stats` | GET | 知识点统计 | 否 |
| [learning.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/api/v1/learning.py) | `/learning` | `/path` | GET | 生成学习路径 | 是 |
| | | `/progress` | GET | 学习进度 | 是 |
| | | `/complete` | POST | 标记完成 | 是 |
| | | `/recommend` | GET | 推荐学习内容 | 是 |
| | | `/custom-path` | POST | 自定义路径 | 是 |
| | | `/profile` | GET | 学习画像 + 薄弱点 | 是 |
| | | `/report` | GET | 学习报告 | 是 |
| | | `/recommendation` | GET | 个性化推荐 | 是 |
| | | `/graph` | GET | 知识图谱数据 | 是 |
| | | `/recommend/next` | POST | 推荐下一知识点 | 是 |
| | | `/recommend/review` | POST | 推荐复习 | 是 |
| | | `/recommend/challenge` | POST | 推荐挑战 | 是 |
| [grades.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/api/v1/grades.py) | `/grades` | `/info` | GET | 4 个学段信息 | 否 |
| | | `/info/{key}` | GET | 单个学段信息 | 否 |

**学段常量**: `primary_low`(1-3 年级)、`primary_high`(4-6 年级)、`middle_school`(7-9 年级)、`high_school`(10-12 年级)

### 3.5 数据模型层(models)

> 项目存在 **两套并行的模型定义**(历史遗留问题):
> - **新模型(分文件,使用 `app.db.database.Base`)**: `user.py`、`conversation.py`、`learning_record.py`、`knowledge_point.py`、`quiz.py`、`storybook.py`
> - **旧模型(单文件 `models.py`,使用独立 `declarative_base()`)**: User/Conversation/Message/KnowledgePoint/LearningRecord/CodingExercise/QuizQuestion/QuizResult/UserProgress/Achievement

#### 3.5.1 模型字段说明

**User** — [models/user.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/models/user.py):

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | Integer PK | 主键(自增) |
| `username` | String unique | 用户名 |
| `email` | String unique | 邮箱 |
| `hashed_password` | String | 密码哈希 |
| `avatar`, `nickname` | String | 头像、昵称 |
| `role` | Enum | `student` / `teacher` / `admin` |
| `grade_level` | Enum | `primary_low` / `primary_high` / `middle_school` / `high_school` |
| `learning_style` | Enum | `visual` / `auditory` / `kinesthetic` / `reading` |
| `total_score`, `streak_days` | Integer | 总分、连续学习天数 |
| `created_at`, `updated_at` | DateTime | 时间戳 |

**Conversation + Message** — [models/conversation.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/models/conversation.py):
- Conversation: `id(String PK)`, `user_id(FK)`, `title`, `context(JSON)`, `grade_level`, `created_at`, `updated_at` + 联合索引 `(user_id, updated_at.desc())`
- Message: `id(String PK)`, `conversation_id(FK)`, `role(Enum user/assistant/system)`, `content(Text)`, `content_type(Enum text/image/code/markdown)`, `msg_metadata(JSON)`, `timestamp` + 联合索引 `(conversation_id, timestamp.asc())`

**KnowledgePoint** — [models/knowledge_point.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/models/knowledge_point.py):

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | String PK | UUID |
| `title`, `description`, `content` | String/Text | 标题、描述、内容 |
| `examples` | JSON | 示例 |
| `grade_level` | Enum | 学段 |
| `difficulty` | Integer | 难度 1-5 |
| `topic_layer` | Integer | 知识层 1-4 |
| `subject_area` | String | 学科领域 |
| `tags` | JSON | 标签 |
| `prerequisites` | JSON | 前置知识(标题列表) |
| `parent_id` | FK(self) | 父知识点 |
| `content_type` | Enum | `concept` / `algorithm` / `practice` / `project` |

**LearningRecord** — [models/learning_record.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/models/learning_record.py):
- `id`, `user_id`, `knowledge_point_id`(FK), `topic`, `status`(Enum not_started/in_progress/completed), `score`(Float), `duration`(Integer), `interaction_type`(Enum dialogue/quiz/coding/reading), 时间戳
- 联合索引: `(user_id, topic)`、`(user_id, created_at.desc())`

**Quiz 系列** — [models/quiz.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/models/quiz.py):
- `Quiz`: `id`, `title`, `topic`, `grade_level`, `difficulty`, `level`, `questions_count`, `time_limit`, `is_active`;relationship: `questions`(cascade delete), `results`
- `Question`: `id`, `quiz_id(FK)`, `type`(Enum choice/fill/match), `content`, `options(JSON)`, `correct_answer(JSON)`, `explanation`, `score`, `order`
- `QuizResult`: `id`, `user_id`, `quiz_id`, `score`, `total_score`, `stars`, `correct_count`, `total_count`, `combo`, `max_combo`, `time_used`, `answers(JSON)`, `is_passed`
- `UserProgress`: `user_id(unique)`, `total_points`, `total_stars`, `total_quizzes`, `total_correct`, `total_answered`, `max_combo`, `completed_topics(JSON)`, `unlocked_topics(JSON)`, `unlocked_levels(JSON)`, `daily_streak`, `last_active_date`

**Storybook + StoryPage** — [models/storybook.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/models/storybook.py):
- Storybook: `id`, `user_id`, `title`, `topic`, `grade_level`, `is_shared`, 时间戳
- StoryPage: `id`, `storybook_id(FK)`, `page_number`, `text`, `scene_description`, `image_url`, `audio_url`

**旧 models.py 额外模型**: `CodingExercise`(`title`, `grade_level`, `difficulty`, `description`, `starter_code`, `solution`, `test_cases(JSON)`, `hints(JSON)`, `category`)、`Achievement`(`user_id`, `type`, `name`, `description`, `earned_at`)

### 3.6 Pydantic Schema 层(schemas)

| 文件 | 主要 Schema | 用途 |
|---|---|---|
| [user.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/schemas/user.py) | `UserRegister`, `LoginResponse`, `TokenResponse`, `ErrorResponse` | 鉴权响应 |
| [chat.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/schemas/chat.py) | `SendMessageRequest`, `StreamMessageRequest`, `ChatResponse`, `MessageResponse`, `ConversationResponse` | 聊天 DTO |
| [coding.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/schemas/coding.py) | `RunCodeRequest/Response`, `TestCase`, `Exercise`, `SubmitCodeRequest/Response`, `TestResult`, `HintRequest` | 编程练习 |
| [quiz.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/schemas/quiz.py) | `Question`, `Quiz`, `QuizGenerateRequest`, `SubmitAnswerRequest`, `AnswerResult`, `QuizSubmitRequest`, `QuizResultResponse`, `Topic`, `TopicListResponse`, `UserProgressResponse`, `LeaderboardResponse` | 测验全流程 |
| [knowledge.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/schemas/knowledge.py) | `KnowledgePointCreate/Response`, `TopicInfo`, `SearchRequest/Response/Result`, `RecommendRequest/Response` | 知识库 |
| [learning.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/schemas/learning.py) | `PathNode`, `LearningPathResponse`, `ProgressResponse`, `RecommendationItem/Response`, `CompleteRequest`, `CustomPathRequest`, `KnowledgeGraphNode`, `KnowledgeGraphResponse` | 学习路径 |
| [storybook.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/schemas/storybook.py) | `StoryPageCreate/Response`, `StorybookCreate/Response`, `StorybookListResponse`, `TTSResponse` | 绘本 |
| [schemas.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/schemas/schemas.py) | 旧版 Schema 集合 | 旧 |

**校验规则示例**:
- `grade_level` 使用 `pattern="^(primary_low|primary_high|middle_school|high_school)$"`
- 密码 `min_length=6`、用户名 `min_length=3, max_length=50`
- 使用 `model_config = {"from_attributes": True}`(Pydantic v2 风格)

### 3.7 业务服务层(services)

#### 服务清单

| 文件 | 核心类/函数 | 职责 |
|---|---|---|
| [chat_service.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/services/chat_service.py) | `get_or_create_conversation`, `send_message`, `send_message_stream`, `get_conversations`, `get_conversation_detail`, `delete_conversation` | 对话管理。调用 `yuanjing_client.chat_completion[_stream]`,通过 `prompt_service.format_messages` 注入学段 system prompt,使用 `ConversationCache` 缓存上下文(24h TTL) |
| [coding_service.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/services/coding_service.py) | `ensure_exercises_data`, `load_exercises`, `get_exercise_by_id`, `run_code`, `submit_code`, `get_ai_hint`, `analyze_code_error`, `get_knowledge_explanation` | 编程练习管理。从 `data/exercises/*.json` 加载,首次启动从 `mock/mock_exercises.py` 生成;基于代码模式匹配给出错误分析提示 |
| [quiz_generator.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/services/quiz_generator.py) | `QuizGenerator` 类(`get_topics`, `generate_quiz`, `generate_quiz_with_ai`, `validate_answer`, `calculate_points`, `calculate_stars`) | 测验生成器。内置 4 学段 × 24 主题 ≈ 240 题;`generate_quiz_with_ai` 调用 `step3.5-flash`;支持 choice/bool/fill/match 4 种题型 |
| [story_generator.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/services/story_generator.py) | `StoryGenerator` 类(`generate_story`, `generate_tts`, `generate_audio_for_pages`) | 绘本生成。内置 5 个 PRESET_STORIES(what-is-ai/computer-magic/internet-adventure/robot-friends/data-adventure),通过 `TOPIC_TO_STORY_MAP` 关键词匹配;AI 默认禁用 |
| [animation_service.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/services/animation_service.py) | `AnimationService` 类(`get_animation_list`, `get_animation_by_id`, `generate_explanation`) | 动画服务。内置 9 个动画(冒泡/选择/插入/快速排序、线性/二分搜索、神经网络、ML 训练、数据流);`EXPLANATIONS` 提供分学段讲解 |
| [image_service.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/services/image_service.py) | `ImageService` 类(`generate_image_url`, `generate_cover_image`, `generate_image`) | 图片占位服务。基于 `picsum.photos` 生成 seed 化图片 URL |
| [image_generator.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/services/image_generator.py) | `generate_image`, `get_placeholder_image`, `generate_image_prompt` | DALL-E 3 图片生成(需 OPENAI_API_KEY),否则返回占位图 |
| [knowledge_base.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/services/knowledge_base.py) | `create_knowledge_point`, `get_knowledge_point`, `update_knowledge_point`, `delete_knowledge_point`, `list_knowledge_points`, `semantic_search`, `rerank_results`, `batch_import_knowledge_points`, `get_topics`, `get_knowledge_by_topic` | 知识库 CRUD + ChromaDB 向量检索。`build_document_text` 拼接 title+description+content+examples;`semantic_search` 用 cosine 距离,`score = 1 - distance` |
| [knowledge_graph.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/services/knowledge_graph.py) | `KnowledgeGraph` 类(`build_graph`, `topological_sort`, `topological_sort_by_grade`, `get_path`, `get_next_nodes`, `get_prerequisites`, `calculate_depth`, `get_graph_structure`) | 知识图谱。基于 `prerequisites` 字段构建有向图(BFS/拓扑排序),支持按学段过滤、计算节点深度 |
| [learning_path.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/services/learning_path.py) | `generate_path`, `update_progress`, `get_progress`, `mark_complete`, `get_recommendation`, `generate_custom_path`, `get_knowledge_graph_data` | 学习路径生成。`GRADE_PATH_LIMITS` 控制各学段路径节点上限(10/15/20/25);`calculate_stars` 按分数(<60→0, <75→1, <90→2, ≥90→3) |
| [learning_analyzer.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/services/learning_analyzer.py) | `analyze_user_pattern`, `identify_weak_points`, `generate_report`, `calculate_achievements` | 学习分析。识别学习风格、薄弱点(平均分<70)、生成周/月报告 |
| [recommendation.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/services/recommendation.py) | `recommend_next`, `recommend_review`, `recommend_challenge`, `get_personalized_recommendations` | 个性化推荐。next=前置已完成;review=两周前学过且分数低;challenge=高分节点的子节点 |
| [llm_service.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/services/llm_service.py) | `generate_response`, `stream_response`, `generate_embedding`, `analyze_image`, `synthesize_speech` | LLM 调用封装。按学段切换 4 种 system prompt |
| [rag_service.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/services/rag_service.py) | `rewrite_query`, `retrieve_context`, `build_rag_prompt`, `generate_answer`, `get_recommendations` | RAG 流水线。Query 重写→多学段检索→rerank→构造 prompt→生成回答 |
| [prompt_service.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/services/prompt_service.py) | `SYSTEM_PROMPTS`, `get_system_prompt`, `format_messages` | 系统 Prompt 模板。按 4 学段提供不同角色(🦀/🤖/🔬/🎓)和回答规则 |
| [suggestion_service.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/services/suggestion_service.py) | `get_suggestions`, `get_random_suggestions` | 聊天建议。按学段内置 8 条预设问题 |
| [code_executor.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/services/code_executor.py) | `CodeExecutor` 类(`run_python_code`, `run_test_cases`) | 代码执行器。优先 Docker 隔离(python:3.11-slim,限内存 128m、1 CPU、无网络、nobody 用户),否则 subprocess + RLIMIT_AS;超时 10s,输出限 1MB |
| [mock/mock_*.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/services/mock/) | mock_embeddings, mock_exercises, mock_quiz_questions, mock_responses, mock_voice | 无 API Key 时的兜底 mock 数据 |

#### 服务依赖关系

```
chat_service ──> maas_client, prompt_service, ConversationCache
rag_service  ──> knowledge_base, llm_service, mock_responses, KnowledgeCache
learning_path/recommendation ──> knowledge_graph, LearningRecord, id_generator
quiz_generator ──> maas_client (可选 AI 生成)
story_generator ──> image_service (生成图片 URL)
code_executor ──> Docker / subprocess
knowledge_base ──> ChromaDB, maas_client (embedding)
```

### 3.8 核心组件(core)

#### 3.8.1 database(注意:有 **两份**)

**`app/core/database.py`**(主入口实际未使用,但 `security.py` 用了它的 `get_db`):
- 引擎: `pool_pre_ping=True`, `pool_recycle=300`
- `init_database()` 用 `__table__.create(checkfirst=True)` 逐表创建

**`app/db/database.py`**(实际启动用的):
- 引擎: `pool_recycle=3600`
- `init_database()` 用 `Base.metadata.create_all(bind=engine)` 批量创建
- 路由层(`chat.py/coding.py/quiz.py/...`)实际依赖此版本

> ⚠️ 两份 `Base` 是独立的 `declarative_base()` 实例,这是项目的一个 **架构缺陷**。

#### 3.8.2 security — 鉴权

**文件**: [backend/app/core/security.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/core/security.py)

```python
pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")
```

关键函数:
- `verify_password`, `get_password_hash`(限制密码前 72 字节)
- `create_access_token(data, expires_delta)`: JWT 编码,`sub` 转 str
- `decode_access_token`, `verify_token`
- `create_refresh_token`(30 天)
- `get_current_user(token, db)`: 依赖注入,从 `sub` 取 user_id → 查 User → 返回;无效返回 401

#### 3.8.3 cache — Redis 缓存

**文件**: [backend/app/core/cache.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/core/cache.py)

- 全局 `redis_client: Optional[aioredis.Redis]`,`init_redis()` 失败时置 None(降级运行)
- 通用 API: `get_cache`, `set_cache`, `delete_cache`, `clear_cache_pattern`
- `generate_cache_key(prefix, *args, **kwargs)`: 用 md5 哈希复杂参数生成 key
- `@cache(ttl, prefix)` 装饰器: 自动缓存 async 函数结果
- 三个领域缓存类:
  - `ConversationCache`: 会话上下文(24h)
  - `KnowledgeCache`: 查询结果(30min)、知识点(1h)
  - `LearningCache`: 用户进度(6h)

#### 3.8.4 rate_limit — 限流

**文件**: [backend/app/core/rate_limit.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/core/rate_limit.py)

```python
limiter = Limiter(key_func=get_remote_address, default_limits=["60/minute"])
```

`init_rate_limiter(app)` 注册 `SlowAPIMiddleware` 和异常 handler。`PER_USER_RATE_LIMITS` 字典定义各端点的精细限流策略。

#### 3.8.5 maas_client — 元景 MaaS 客户端

**文件**: [backend/app/core/maas_client.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/core/maas_client.py)

`YuanjingMaaSClient` 类核心:
- `models` 字典映射 10 个用途到具体模型(deepseek-v3_2/glm-5/step3.5-flash/minimax-m2.5/qwen3-embed-0.6b 等)
- `openai_client`: AsyncOpenAI(base_url=`{base_url}/compatible-mode/v1`),走 OpenAI 兼容协议
- `httpx_client`: 用于非 OpenAI 协议的接口(文档解析、TTS、视频生成)
- 主要方法:
  - `chat_completion`, `chat_completion_stream`(流式)
  - `get_embedding`
  - `image_question`(视觉问答), `ocr_recognize`(OCR)
  - `document_parse`(文件解析)
  - `voice_clone_register`, `voice_clone_synthesize`(TTS)
  - `voice_file_transcription`(ASR)
  - `video_generate_submit`, `video_generate_query`(视频生成)
  - `rerank`(用 LLM 模拟 rerank,失败回退随机)
- `_mock_mode = not bool(api_key)`: 无 key 时进入 mock 模式
- 模块级单例: `yuanjing_client = YuanjingMaaSClient()`

#### 3.8.6 celery_app — Celery 配置

**文件**: [backend/app/core/celery_app.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/core/celery_app.py)

```python
celery_app = Celery("k12_ai_tasks",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND,
    include=["app.tasks.image_generation", "app.tasks.story_generation"])
```

配置: `timezone="Asia/Shanghai"`, `task_time_limit=300`, `worker_concurrency=4`, `worker_max_tasks_per_child=1000`

Beat schedule: 每小时执行 `cleanup_expired_tasks`

### 3.9 工具函数(utils)

| 文件 | 函数 | 说明 |
|---|---|---|
| [auth.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/utils/auth.py) | `verify_password`, `get_password_hash`, `create_access_token` | 简化版鉴权工具(使用 `sha256_crypt`),与 `core/security.py` 功能重复 |
| [jwt_handler.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/utils/jwt_handler.py) | `verify_password`, `get_password_hash`, `create_access_token`, `decode_access_token`, `create_refresh_token`, `decode_refresh_token` | 完整 JWT 工具(7 天 refresh token),同样与 `core/security.py` 重复 |
| [id_generator.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/utils/id_generator.py) | `generate_id() -> str` | 返回 `str(uuid.uuid4())`,被 `learning_path.py`、`knowledge_base.py`、`init_db.py` 使用 |

> ⚠️ 三个文件都涉及密码哈希和 JWT,存在 **三重实现** 的冗余。

### 3.10 异步任务(tasks)

| 文件 | 任务 | 说明 |
|---|---|---|
| [cleanup.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/tasks/cleanup.py) | `cleanup_expired_tasks()`, `clear_cache_task(pattern)` | 清理任务,Beat 每小时触发(目前是空实现,仅日志) |
| [image_generation.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/tasks/image_generation.py) | `generate_image_task(prompt, style)`(bind=True, max_retries=3, 指数退避), `batch_generate_images(prompts, style)` | 调用 `services/image_generator.generate_image` |
| [story_generation.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/tasks/story_generation.py) | `generate_story_task(topic, grade_level, page_count)`(max_retries=2) | 调用 `services/story_generator.generate_story` |

### 3.11 代码沙箱(sandbox)

**文件**: [backend/app/sandbox/code_executor.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/sandbox/code_executor.py)

```python
async def execute_python_code(code: str, timeout: int = 30) -> dict:
    # 写入临时文件 → subprocess.run(['python', temp_file]) → 返回 stdout/stderr/return_code
async def execute_code(code: str, language: str = 'python', timeout: int = 30) -> dict:
    # 仅支持 python,其他语言返回错误
```

> ⚠️ 与 `services/code_executor.py` 功能重叠但更简陋(无 Docker 隔离、无内存限制),实际 `coding.py` 路由用的是 `services/code_executor.py`。

### 3.12 数据库迁移(Alembic)

- [alembic.ini](file:///c:/Users/Zhuan/Desktop/new/backend/alembic.ini): `script_location = alembic`,默认 `sqlalchemy.url = sqlite:///./k12_ai_tutor.db`(被 env.py 覆盖)
- [alembic/env.py](file:///c:/Users/Zhuan/Desktop/new/backend/alembic/env.py): `target_metadata = Base.metadata`(来自旧 `models.py`),`get_url()` 返回 `settings.DATABASE_URL`
- `alembic/versions/` 目录下 `__init__.py` 为空 — **目前没有任何迁移版本**,数据库通过 `init_database()` 的 `create_all` 直接创建

### 3.13 初始化脚本

#### 3.13.1 [backend/init_db.py](file:///c:/Users/Zhuan/Desktop/new/backend/init_db.py)(根目录,精简版)

```python
from app.db.database import init_database, SessionLocal
from app.utils.auth import get_password_hash

def create_default_admin():
    # 创建 admin@k12ai.com / admin123 (role=admin, grade=high_school)

def create_default_knowledge_points():
    # 创建 4 个根知识点(AI基础/ML入门/DL基础/AI编程)
```

#### 3.13.2 [backend/app/init_db.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/init_db.py)(完整版)

四个初始化函数:
1. `create_initial_users(db)`: 创建 4 个测试学生(student1-4, 各学段一个, 密码 123456)
2. `import_knowledge_points_from_json(db)`: 从 `data/knowledge/layer{1-4}_*.json` 异步导入知识点(同步写入 ChromaDB)
3. `create_initial_exercises(db)`: 创建 5 个编程练习(Hello World/加法/奇偶判断/列表排序/斐波那契)
4. `create_initial_quiz_questions(db)`: 创建 6 道预设测验题(各学段覆盖)

`main()` 异步执行: `init_database()` → 4 个初始化函数,失败时 rollback

#### 3.13.3 [backend/init_knowledge.py](file:///c:/Users/Zhuan/Desktop/new/backend/init_knowledge.py)(知识库专用)

```python
DATA_DIR = Path(__file__).parent / "data" / "knowledge"

def load_prerequisites():
    # 加载 prerequisites.json (知识点前置关系)

def load_knowledge_data():
    # 遍历 layer*.json,合并 prerequisites 字段

def main():
    init_database()
    knowledge_points = load_knowledge_data()
    db = next(get_db())
    created = batch_import_knowledge_points(db, knowledge_points)
    # 注意: 这里调用同步函数,但 batch_import_knowledge_points 是 async,存在 bug
```

### 3.14 静态数据文件

```
backend/data/
├── knowledge/
│   ├── layer1_ai_basics.json       # 第 1 层:AI 基础
│   ├── layer2_programming.json     # 第 2 层:编程
│   ├── layer3_ai_tech.json         # 第 3 层:AI 技术
│   ├── layer4_applications.json    # 第 4 层:AI 应用
│   └── prerequisites.json          # 前置依赖关系
└── exercises/
    ├── primary_low.json            # 小学低年级练习
    ├── primary_high.json           # 小学高年级练习
    ├── middle_school.json          # 初中练习
    └── high_school.json            # 高中练习
```

---

## 4. 前端架构详解

### 4.1 前端目录结构

```
frontend/
├── src/
│   ├── api/                       # API 客户端
│   │   ├── client.ts              # 通用 axios 实例
│   │   ├── auth.ts                # 鉴权 API
│   │   ├── chat.ts                # 对话 API(独立 fetch,支持 SSE)
│   │   ├── animation.ts           # 动画 API
│   │   └── storybook.ts           # 绘本 API
│   ├── components/
│   │   ├── common/                # 通用组件(Layout/TopBar/Sidebar 等)
│   │   ├── chat/                  # 对话组件(7 个)
│   │   ├── coding/                # 编程组件(5 个)
│   │   ├── quiz/                  # 测验组件(6 个)
│   │   ├── animation/             # 动画组件(6 个)
│   │   ├── storybook/             # 绘本组件(4 个)
│   │   └── progress/              # 进度组件(6 个)
│   ├── context/
│   │   └── AuthContext.tsx        # 鉴权 Context
│   ├── hooks/
│   │   ├── useChat.ts             # 聊天 Hook
│   │   └── useGradeConfig.ts      # 学段配置 Hook
│   ├── pages/                     # 页面组件(9 个)
│   │   ├── Login.tsx
│   │   ├── Dashboard.tsx
│   │   ├── Chat.tsx
│   │   ├── Coding.tsx
│   │   ├── Quiz.tsx
│   │   ├── Animation.tsx
│   │   ├── Storybook.tsx
│   │   ├── LearningPath.tsx
│   │   └── Progress.tsx
│   ├── types/
│   │   ├── index.ts
│   │   └── user.ts
│   ├── utils/
│   │   ├── api.ts                 # 业务 API 聚合(独立 axios 实例)
│   │   └── storage.ts             # localStorage 封装
│   ├── App.tsx                    # 根组件 + 路由表
│   ├── main.tsx                   # 入口
│   ├── index.css                  # 全局样式
│   └── vite-env.d.ts
├── scripts/                       # Playwright 截图脚本
├── package.json
├── vite.config.ts
├── tailwind.config.js
├── postcss.config.js
├── tsconfig.json
├── Dockerfile
├── nginx.conf
└── .env.example
```

### 4.2 构建与配置

#### 4.2.1 package.json

**Scripts**:
- `dev`: `vite` — 启动开发服务器
- `build`: `tsc && vite build` — TypeScript 类型检查 + 构建
- `preview`: `vite preview`
- `lint`: `eslint . --ext ts,tsx --report-unused-disable-directives --max-warnings 0`(严格 Lint)

**核心 Dependencies**:

| 依赖 | 版本 | 用途 |
|---|---|---|
| `react` / `react-dom` | ^18.2.0 | UI 框架 |
| `react-router-dom` | ^6.22.0 | 路由 |
| `axios` | ^1.6.7 | HTTP 请求 |
| `socket.io-client` | ^4.6.1 | WebSocket 实时通信 |
| `framer-motion` | ^11.0.3 | 动画库 |
| `lucide-react` | ^0.314.0 | 图标库 |
| `recharts` | ^2.10.4 | 图表库 |
| `react-markdown` + `remark-gfm` | ^9.0.1 / ^4.0.1 | Markdown 渲染 |
| `react-syntax-highlighter` | ^16.1.1 | 代码高亮 |
| `@monaco-editor/react` | ^4.7.0 | Monaco Editor(VSCode 同款) |
| `tailwindcss` + `@tailwindcss/postcss` + `@tailwindcss/vite` | ^4.3.3 | Tailwind v4 |

**DevDependencies**:
- `@vitejs/plugin-react` ^4.2.1
- `typescript` ^5.3.3
- `eslint` + `@typescript-eslint/*` + `eslint-plugin-react-hooks` + `eslint-plugin-react-refresh`
- `playwright` ^1.61.1 — E2E 测试

#### 4.2.2 vite.config.ts

**文件**: [frontend/vite.config.ts](file:///c:/Users/Zhuan/Desktop/new/frontend/vite.config.ts)

```ts
plugins: [react(), tailwindcss()],
resolve: { alias: { '@': './src' } },
server: {
  port: 5173,
  proxy: {
    '/api': { target: 'http://localhost:8000', changeOrigin: true, secure: false },
    '/ws': { target: 'http://localhost:8000', ws: true, ... }   // WebSocket 代理
  },
},
build: {
  outDir: 'dist', sourcemap: false,
  rollupOptions: { output: { manualChunks: { vendor, ui, charts, motion } } }
}
```

**关键设计**:
- 路径别名 `@/` 指向 `src/`
- 开发时代理 `/api` 和 `/ws` 至后端 `localhost:8000`
- **代码分包策略**:`vendor`(React 全家桶)、`ui`(tailwind + lucide)、`charts`(recharts)、`motion`(framer-motion)

#### 4.2.3 tailwind.config.js

- **content**: `index.html` + `src/**/*.{js,ts,jsx,tsx}`
- **自定义颜色系统**(全 9 档色阶):
  - `primary`(蓝紫色 500=`#5c7cfa`)、`secondary`(橙色)、`accent`(绿色)
  - 语义色:`success` / `warning` / `error` / `info`
  - `learning` 专属色:`purple` / `cyan` / `pink`
- **字体**:`Inter` + `PingFang SC` + `Microsoft YaHei`(中英混排)
- **自定义阴影**:`soft` / `card` / `hover` / `glow`
- **自定义动画**:`float`、`pulse-slow`、`bounce-slow`、`slide-up`、`fade-in`

#### 4.2.4 tsconfig.json

- `target: ES2020`, `module: ESNext`, `moduleResolution: bundler`
- `strict: true` + `noUnusedLocals` + `noUnusedParameters` + `noFallthroughCasesInSwitch`(严格模式全开)
- `jsx: react-jsx`(新版 JSX 转换,无需 import React)
- `baseUrl: "."` + `paths: { "@/*": ["src/*"] }`

### 4.3 入口与路由

#### 4.3.1 main.tsx

```tsx
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
)
```

- 引入 `index.css`
- 使用 `BrowserRouter`(HTML5 history 模式)
- 开启 `StrictMode`

#### 4.3.2 App.tsx — 路由设计

**双层路由守卫**:

```tsx
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth()
  if (isLoading) return <LoadingSpinner />
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" />
}
const PublicRoute = ({ children }) => {
  // 已登录用户访问 /login 时跳转到 /dashboard
}
```

**路由表(全部在 `AuthProvider` 内,采用 `React.lazy` 代码分割)**:

| 路径 | 组件 | 守卫 | Layout |
|---|---|---|---|
| `/login` | `Login`(同步加载) | `PublicRoute` | 无 |
| `/dashboard` | `Dashboard`(lazy) | `ProtectedRoute` | 有 |
| `/learning-path` | `LearningPath`(lazy) | Protected | 有 |
| `/chat` | `Chat`(lazy) | Protected | 有 |
| `/code` | `Coding`(lazy) | Protected | 有 |
| `/games` | `Quiz`(lazy) | Protected | 有 |
| `/animation` | `Animation`(lazy) | Protected | 有 |
| `/storybook` | `Storybook`(lazy) | Protected | 有 |
| `/progress` | `Progress`(lazy) | Protected | 有 |
| `/lessons`、`/records`、`/settings` | 内联占位组件 | Protected | 有 |
| `/` | 重定向到 `/dashboard` | — | — |
| `*` | 404 页面 | Protected | 有 |

> ⚠️ 路由路径不统一 — 侧边栏链接 `/coding`、`/quiz`,而 App.tsx 中实际注册为 `/code`、`/games`

### 4.4 状态管理(Context & Hooks)

#### 4.4.1 AuthContext.tsx

**文件**: [frontend/src/context/AuthContext.tsx](file:///c:/Users/Zhuan/Desktop/new/frontend/src/context/AuthContext.tsx)

```ts
interface AuthContextType {
  user: User | null
  isAuthenticated: boolean   // 派生:!!user
  isLoading: boolean
  error: string | null
  login: (data: UserLoginInput) => Promise<void>
  register: (data: UserRegisterInput) => Promise<void>
  updateProfile: (data: UserProfileUpdateInput) => Promise<void>
  logout: () => void
  clearError: () => void
}
```

- **初始化**:`useEffect` 从 `localStorage` 读取 `k12_ai_token` + `k12_ai_user`
- **login/register**:成功后写入 localStorage + setUser + `navigate('/dashboard')`
- **register 错误处理**:409(用户名已存在)、400(输入不合法)
- **logout**:调用 `authApi.logout()` + setUser(null) + 跳 /login
- **Hook**: `useAuth()` 必须在 `AuthProvider` 内使用,否则抛错

#### 4.4.2 useChat.ts

**文件**: [frontend/src/hooks/useChat.ts](file:///c:/Users/Zhuan/Desktop/new/frontend/src/hooks/useChat.ts)

核心聊天 Hook,接受 `gradeLevel`,返回:

```ts
return {
  conversations, activeConversation, messages,
  isTyping, isLoading, error, isLoadingConversations, streamingContent,
  aiRole: aiRoles[gradeLevel],
  loadConversations, loadConversation, createConversation,
  deleteConversation, sendMessage, selectConversation,
  clearError, clearConversation, exportConversation,
}
```

**关键逻辑**:
- `sendMessage`:用户消息先入列 → 如无活动会话则创建临时会话 → 调用 `chatApi.sendMessageStream` 流式接收
- `createConversation`:不调用后端,直接用 `placeholderMessages[gradeLevel]` 创建本地占位会话
- `exportConversation`:导出 JSON 文件(`conversation-{id}.json`)

> ⚠️ 已知 bug:`onComplete` 回调中使用 `streamingContent`(闭包旧值)而非最新值,可能丢失最后一段流式内容

#### 4.4.3 useGradeConfig.ts

**文件**: [frontend/src/hooks/useGradeConfig.ts](file:///c:/Users/Zhuan/Desktop/new/frontend/src/hooks/useGradeConfig.ts)

静态配置 Hook(无状态),返回 `{ gradeList, getGradeInfo, getGreeting }`,使用 `useMemo` 缓存:

```ts
const GRADE_CONFIG: GradeInfo[] = [
  { key: 'primary_low', label: '小学低年级', range: '1-3年级', emoji: '🌟', color: '#FF6B6B' },
  { key: 'primary_high', label: '小学高年级', range: '4-6年级', emoji: '🚀', color: '#4ECDC4' },
  { key: 'middle_school', label: '初中', range: '7-9年级', emoji: '🔬', color: '#45B7D1' },
  { key: 'high_school', label: '高中', range: '10-12年级', emoji: '🎓', color: '#96CEB4' },
]
```

### 4.5 页面层(pages)

| 页面 | 文件 | 职责 |
|---|---|---|
| **Login** | [Login.tsx](file:///c:/Users/Zhuan/Desktop/new/frontend/src/pages/Login.tsx) | 登录/注册双模式,左侧品牌展示(渐变 + 模糊光斑 + emoji 浮动),右侧表单,大量 motion 动画 + glassmorphism |
| **Dashboard** | [Dashboard.tsx](file:///c:/Users/Zhuan/Desktop/new/frontend/src/pages/Dashboard.tsx) | 学习主页:Hero + 功能卡片(智能问答/编程/AI 故事书) + 继续学习 + 每日挑战 + 4 宫格统计 |
| **Chat** | [Chat.tsx](file:///c:/Users/Zhuan/Desktop/new/frontend/src/pages/Chat.tsx) | AI 对话页,完全委托给 `useChat(gradeLevel)` hook,左侧推荐话题 + 右侧消息流,新建/清空/导出对话 |
| **Coding** | [Coding.tsx](file:///c:/Users/Zhuan/Desktop/new/frontend/src/pages/Coding.tsx) | 在线编程练习,三栏布局(左 `ExerciseList`、中 `CodeEditor`+`OutputPanel`+`TestResults`、右 `AITutor`) |
| **Quiz** | [Quiz.tsx](file:///c:/Users/Zhuan/Desktop/new/frontend/src/pages/Quiz.tsx) | 趣味闯关测验,三态视图(`topic` → `level` → `quiz`),倒计时自动提交、连击系统、星星解锁 |
| **Animation** | [Animation.tsx](file:///c:/Users/Zhuan/Desktop/new/frontend/src/pages/Animation.tsx) | 算法与 AI 概念可视化,`renderVisualizer()` 根据 `animation.id` 分发到具体 Visualizer |
| **Storybook** | [Storybook.tsx](file:///c:/Users/Zhuan/Desktop/new/frontend/src/pages/Storybook.tsx) | AI 绘本馆,列表 → 选中 → `BookViewer` 全屏翻页阅读 |
| **LearningPath** | [LearningPath.tsx](file:///c:/Users/Zhuan/Desktop/new/frontend/src/pages/LearningPath.tsx) | 学习路径(分层 + 知识图谱),并行加载 3 个接口,按 `topic_layer` 分组、可展开折叠 |
| **Progress** | [Progress.tsx](file:///c:/Users/Zhuan/Desktop/new/frontend/src/pages/Progress.tsx) | 学习进度报告,并行加载 4 个接口,雷达图/趋势图/成就徽章/学习报告/三类推荐 |

### 4.6 组件层(components)

#### 4.6.1 common/ 通用组件

| 组件 | 文件 | 职责 |
|---|---|---|
| `Layout` | [common/Layout.tsx](file:///c:/Users/Zhuan/Desktop/new/frontend/src/components/common/Layout.tsx) | 顶层布局:TopBar + Sidebar + main(children),管理 `sidebarCollapsed` 状态 |
| `Sidebar` | [common/Sidebar.tsx](file:///c:/Users/Zhuan/Desktop/new/frontend/src/components/common/Sidebar.tsx) | 三组菜单(核心功能/拓展学习/学习统计),桌面侧栏 + 移动底部 TabBar,`useLocation` 高亮 |
| `TopBar` | [common/TopBar.tsx](file:///c:/Users/Zhuan/Desktop/new/frontend/src/components/common/TopBar.tsx) | 固定顶栏:Logo + 年级标签 + 积分 + 用户菜单(头像/资料/设置/退出) |
| `NotificationBell` | [common/NotificationBell.tsx](file:///c:/Users/Zhuan/Desktop/new/frontend/src/components/common/NotificationBell.tsx) | 通知中心(mock),4 类通知(reminder/achievement/recommendation/system),未读红点 |
| `SearchBar` | [common/SearchBar.tsx](file:///c:/Users/Zhuan/Desktop/new/frontend/src/components/common/SearchBar.tsx) | 全局搜索:mock 建议 + localStorage 历史记录(`k12_search_history`),6 种类型分类跳转 |

#### 4.6.2 chat/ 对话组件

| 组件 | 关键签名 |
|---|---|
| `Avatar` | `(gradeLevel, size?: 'sm'\|'md'\|'lg', showName?)` — 4 个年级对应 4 个 AI 角色(🦀/🤖/🔬/🎓) |
| `ChatInput` | `(onSend, isLoading, gradeLevel)` — textarea 自适应高度(max 150px)、500 字限制、Enter 发送、Shift+Enter 换行 |
| `ConversationList` | `(conversations, activeConversationId, onSelect/Create/Delete)` — 搜索框 + 对话列表 + 4 个快速入口按钮 |
| `MessageBubble` | `(message, gradeLevel, isStreaming?)` — Markdown 渲染 + `SyntaxHighlighter`(Prism oneLight)、自定义代码块(复制/运行按钮) |
| `MessageList` | `(messages, gradeLevel, isTyping, streamingContent)` — 滚动到底检测、空状态、流式内容渲染、`TypingIndicator` 占位 |
| `SuggestionBar` | `(gradeLevel, onSelect)` — 调用 `chatApi.getSuggestions(5)`,失败回退到 `defaultSuggestions` |
| `TypingIndicator` | `(gradeLevel)` — 三点动画(0/0.2/0.4s 错位) |

#### 4.6.3 coding/ 编程组件

| 组件 | 职责 |
|---|---|
| `CodeEditor` | Monaco Editor 封装,默认 Python、vs-dark 主题、tabSize=4、括号配色 |
| `ExerciseList` | 题目列表,5 星难度、年级标签(4 色)、11 种 category 配色 |
| `OutputPanel` | 终端样式输出面板,显示 output/error/running 状态、用时/内存 |
| `TestResults` | 测试用例结果,通过率进度条、用例对比(input/expected/actual)、鼓励语 |
| `AITutor` | 双 Tab(提示/讲解),提示按 `hintType`(error_analysis/general)分类,讲解包含 concept/explanation/example 三段 |

#### 4.6.4 quiz/ 测验组件

| 组件 | 职责 |
|---|---|
| `ComboIndicator` | 连击指示器(fixed 顶部),按 combo 数变色(3→5→7→10),最高 5 倍得分 |
| `LevelMap` | 闯关地图(时间线样式),每主题显示星数/解锁条件,挑战规则说明 |
| `QuestionCard` | 题目卡片,4 种题型:`choice`/`fill`/`bool`/`match`(支持拖拽 + 点击) |
| `ResultModal` | 结果弹窗,Confetti 动画(50 粒子)、星星逐颗揭示(400ms 间隔)、得分/正确率/积分统计 |
| `ScoreBoard` | 计分板 + 我的成就(6 项) + 排行榜 Top 5(金/银/铜配色) |
| `StarBurst` | 全屏星星爆发动画(30 粒子),3 颗星依次揭示 |

#### 4.6.5 animation/ 可视化组件

| 组件 | 算法实现 |
|---|---|
| `AnimationControls` | 通用控制:上一步/播放/暂停/下一步/重置 + 4 档变速(0.5x/1x/2x/4x) + 进度条 |
| `SortingVisualizer` | 4 种排序算法步骤生成器:`generateBubbleSortSteps` / `generateSelectionSortSteps` / `generateInsertionSortSteps` / `generateQuickSortSteps`,柱状图 + 4 状态色(比较中黄/交换中红/已排序绿/基准紫) |
| `SearchingVisualizer` | 线性搜索 + 二分搜索,显示搜索范围 `[left, right]` + 中间位置 |
| `NeuralNetworkViz` | 神经网络结构图(输入/隐藏/输出层),5 步动画描述,节点激活 + 连接激活 |
| `ConceptCard` | ML 训练流程(5 步:数据准备→输入→预测→误差→调整)+ 数据流(5 步) |
| `AlgorithmVisualizer` | 算法可视化总入口(根据 `AlgorithmType.kind` 分发) |

#### 4.6.6 storybook/ 绘本组件

| 组件 | 职责 |
|---|---|
| `GenerateForm` | 生成表单:主题输入 + 学段选择(3 档) + 页数(5-8) + 5 个热门主题标签 |
| `BookShelf` | 书架网格(2-4 列响应式),封面图 + 页数标签 + 年级 + 日期 |
| `BookViewer` | 全屏阅读器:翻页动画(preserve-3d)、点击左右翻页、自动播放(4s/页)、朗读按钮 |
| `PageCard` | 单页卡片:图片 + 文字 + 朗读 + 图片放大查看(modal) |

#### 4.6.7 progress/ 进度组件

| 组件 | 职责 |
|---|---|
| `RadarChart` | 纯 SVG 雷达图(自实现,非 recharts),5 圈网格 + 数据多边形 + 标签 |
| `TrendChart` | 纯 SVG 柱状图(自实现),5 档 Y 轴刻度 + X 轴日期 |
| `KnowledgeGraph` | 纯 SVG 知识图谱(自实现),按层级分层布局,节点大小按难度、颜色按层级、贝塞尔曲线连接 |
| `LearningReport` | 学习报告卡片:4 项核心指标 + 活跃度进度条 + 总体进度 + 成就徽章列表 |
| `AchievementBadges` | 成就徽章 3 列网格,已解锁/未解锁两态,带进度条 |
| `RecommendationCard` | 推荐卡片(next 蓝/review 橙/challenge 紫),难度标签、内容类型标签 |

### 4.7 API 层(api)

#### 4.7.1 client.ts — 通用 axios 实例

**文件**: [frontend/src/api/client.ts](file:///c:/Users/Zhuan/Desktop/new/frontend/src/api/client.ts)

```ts
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1',
  timeout: 30000,
})
// 请求拦截:注入 Bearer token(从 localStorage 'k12_ai_token')
// 响应拦截:401 时清空 token + user,跳转 /login
```

被 `auth.ts`、`animation.ts`、`storybook.ts` 使用。

#### 4.7.2 chat.ts — 独立 fetch 实现

**文件**: [frontend/src/api/chat.ts](file:///c:/Users/Zhuan/Desktop/new/frontend/src/api/chat.ts)

- **不使用 axios**,直接用原生 `fetch`(支持流式 SSE)
- `BASE_URL = '/api/v1'`,自定义 `getAuthHeaders()`
- 核心方法:
  - `sendMessageStream(request, onChunk, onComplete, onError)`: SSE 流式,解析 `data: ` 前缀,`[DONE]` 结束
  - `sendMessage`、`getConversations`、`getConversation`、`deleteConversation`、`getSuggestions`

#### 4.7.3 utils/api.ts — 业务 API 聚合

**文件**: [frontend/src/utils/api.ts](file:///c:/Users/Zhuan/Desktop/new/frontend/src/utils/api.ts)

```ts
const api = axios.create({ baseURL: '/api/v1', withCredentials: true })
// 同样拦截器:注入 token、401 跳登录
```

> ⚠️ 项目中存在 **两个 axios 实例**(`src/api/client.ts` 和 `src/utils/api.ts`),功能几乎相同。`utils/api.ts` 是更大的聚合文件,导出 `authApi`、`knowledgeApi`、`learningApi`、`quizApi` 以及所有业务类型。

#### 4.7.4 API 端点清单

| 模块 | 端点 |
|---|---|
| Auth | `POST /auth/register`、`POST /auth/login`、`GET /auth/me`、`PUT /auth/profile` |
| Knowledge | `GET /knowledge/topics`、`GET /knowledge/topics/:id`、`GET /knowledge/search`、`GET /learning/graph` |
| Learning | `GET /learning/path`、`GET /learning/progress`、`POST /learning/complete`、`GET /learning/recommend*`、`GET /learning/profile`、`GET /learning/report` |
| Code | `GET /code/exercises`、`POST /code/run`、`POST /code/submit`、`POST /code/hint`、`GET /code/explanation/:id` |
| Quiz | `GET /quiz/topics`、`GET /quiz/topics/:id/levels`、`POST /quiz/generate`、`POST /quiz/submit`、`GET /quiz/progress`、`GET /quiz/leaderboard` |
| Chat | `POST /chat/send`、`POST /chat/send/stream`(SSE)、`GET /chat/conversations`、`GET/DELETE /chat/conversations/:id`、`GET /chat/suggestions` |
| Animation | `GET /animation/list`、`GET /animation/:id`、`POST /animation/:id/explain`、`GET /animation/categories/list` |
| Storybook | `POST /storybook/generate`、`GET /storybook/list`、`GET /storybook/:id`、`POST /storybook/:id/tts` |

### 4.8 类型定义(types)

> ⚠️ 存在 **重复定义**:`User`、`GradeLevel`、`LearningStyle`、`LoginResponse`、`UserRegisterInput` 等在 [types/index.ts](file:///c:/Users/Zhuan/Desktop/new/frontend/src/types/index.ts) 和 [types/user.ts](file:///c:/Users/Zhuan/Desktop/new/frontend/src/types/user.ts) 两个文件中各定义一次。

**核心类型**:
- `GradeLevel = 'primary_low' | 'primary_high' | 'middle_school' | 'high_school'`
- `LearningStyle = 'visual' | 'auditory' | 'kinesthetic' | 'reading'`
- `User`:id、username、email、avatar、nickname、role、grade_level、learning_style、total_score、streak_days、时间戳
- `Question` / `Quiz` / `Level` / `Topic`:测验体系
- `QuizResultResponse` / `UserProgressResponse` / `LeaderboardItem`:测验结果
- `KnowledgeNode` / `CodeExecutionResult` / `ChatResponse`:部分通用类型

业务类型大多在 `utils/api.ts` 中重新定义(如 `PathNode`、`ProgressData`、`ReportData`、`QuizTopic`、`QuizResult` 等),与 `types/index.ts` 形成并行体系。

---

## 5. 关键类与函数说明

### 5.1 后端关键类

#### 5.1.1 `Settings`(配置类)

**位置**: [backend/app/core/config.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/core/config.py)

```python
class Settings(BaseSettings):
    PROJECT_NAME: str = "K12 AI Tutor"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    DATABASE_URL: str = "sqlite:///./k12_ai_tutor.db"
    SECRET_KEY: str
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 10080  # 7 天
    YUANJING_BASE_URL: str
    YUANJING_API_KEY: str = ""
    MAAS_ENABLED: bool = False
    LLM_PRIMARY_MODEL: str = "deepseek-v3_2"
    # ... 其他 30+ 字段
    model_config = SettingsConfigDict(env_file=".env", case_sensitive=True)
```

#### 5.1.2 `YuanjingMaaSClient`(大模型客户端单例)

**位置**: [backend/app/core/maas_client.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/core/maas_client.py)

```python
class YuanjingMaaSClient:
    def __init__(self):
        self.models = {
            "chat": "deepseek-v3_2",
            "chat_secondary": "glm-5",
            "chat_fast": "step3.5-flash",
            "coding": "minimax-m2.5",
            "embedding": "qwen3-embed-0.6b",
            "reranker": "qwen3-reranker-0.6b",
            "vision": "qwen-vl-max",
            # ...
        }
        self.openai_client = AsyncOpenAI(base_url=f"{base_url}/compatible-mode/v1", api_key=api_key)
        self.httpx_client = httpx.AsyncClient(timeout=60.0)
        self._mock_mode = not bool(api_key)

    async def chat_completion(self, messages, model="chat", **kwargs) -> str: ...
    async def chat_completion_stream(self, messages, model="chat", **kwargs) -> AsyncGenerator[str, None]: ...
    async def get_embedding(self, text: str) -> List[float]: ...
    async def rerank(self, query: str, documents: List[str]) -> List[int]: ...
    # OCR / TTS / ASR / 视频生成 等

yuanjing_client = YuanjingMaaSClient()  # 模块级单例
```

#### 5.1.3 `QuizGenerator`(测验生成器)

**位置**: [backend/app/services/quiz_generator.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/services/quiz_generator.py)

```python
class QuizGenerator:
    QUIZ_TOPICS = [...]  # 4 学段 × 6 主题 = 24 个主题
    QUESTIONS_BANK = {...}  # 各主题预设题库

    def get_topics(self, user_id, db) -> TopicListResponse: ...
    def generate_quiz(self, topic, grade_level, level, count=5) -> Quiz: ...
    async def generate_quiz_with_ai(self, topic, grade_level, count=5) -> Quiz: ...
    def validate_answer(self, question, user_answer) -> bool: ...
    def calculate_points(self, correct, combo, difficulty) -> int: ...
    def calculate_stars(self, score, total_score) -> int: ...

quiz_generator = QuizGenerator()
```

#### 5.1.4 `KnowledgeGraph`(知识图谱)

**位置**: [backend/app/services/knowledge_graph.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/services/knowledge_graph.py)

```python
class KnowledgeGraph:
    def build_graph(self, knowledge_points: List) -> Dict[str, List[str]]: ...
    def topological_sort(self, graph) -> List[str]: ...
    def topological_sort_by_grade(self, knowledge_points, grade_level) -> List: ...
    def get_path(self, knowledge_points, start_id, end_id) -> List: ...
    def get_next_nodes(self, graph, completed_nodes) -> List[str]: ...
    def get_prerequisites(self, graph, node_id) -> List[str]: ...
    def calculate_depth(self, graph, node_id) -> int: ...
    def get_graph_structure(self, knowledge_points, grade_level) -> Dict: ...
```

#### 5.1.5 `CodeExecutor`(代码沙箱)

**位置**: [backend/app/services/code_executor.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/services/code_executor.py)

```python
class CodeExecutor:
    async def run_python_code(self, code: str, timeout: int = 10) -> Dict:
        # 1. 优先 Docker 隔离:
        #    docker run --rm --network none --memory 128m --cpus 1
        #    --user nobody --cap-drop ALL python:3.11-slim python -c "..."
        # 2. Fallback subprocess + RLIMIT_AS(512MB) + signal.SIGALRM
        # 输出限 1MB

    def run_test_cases(self, code: str, test_cases: List) -> List[TestResult]: ...
```

### 5.2 后端关键函数

#### 5.2.1 鉴权函数

```python
# core/security.py
def verify_password(plain, hashed) -> bool
def get_password_hash(password: str) -> str  # 限制前 72 字节
def create_access_token(data: dict, expires_delta: timedelta = None) -> str
def decode_access_token(token: str) -> dict
def create_refresh_token(data: dict) -> str  # 30 天
def get_current_user(token: str = Depends(oauth2_scheme), db = Depends(get_db)) -> User
```

#### 5.2.2 对话服务

```python
# services/chat_service.py
async def get_or_create_conversation(db, user_id, conversation_id=None, title=None, grade_level=None) -> Conversation
async def send_message(db, user_id, conversation_id, content, grade_level) -> dict
async def send_message_stream(db, user_id, conversation_id, content, grade_level) -> AsyncGenerator[str, None]
async def get_conversations(db, user_id) -> List[Conversation]
async def get_conversation_detail(db, user_id, conversation_id) -> dict
async def delete_conversation(db, user_id, conversation_id) -> bool
```

#### 5.2.3 知识库服务

```python
# services/knowledge_base.py
async def create_knowledge_point(db, point_data) -> KnowledgePoint
async def get_knowledge_point(db, point_id) -> KnowledgePoint
async def list_knowledge_points(db, grade_level=None, topic_layer=None) -> List
async def semantic_search(query: str, top_k=5) -> List[dict]
    # 用 yuanjing_client.get_embedding 生成向量 → ChromaDB cosine 检索 → score = 1 - distance
async def batch_import_knowledge_points(db, points: List[dict]) -> int
def get_topics() -> List[TopicInfo]
```

#### 5.2.4 学习路径服务

```python
# services/learning_path.py
GRADE_PATH_LIMITS = {"primary_low": 10, "primary_high": 15, "middle_school": 20, "high_school": 25}

async def generate_path(db, user_id, grade_level) -> LearningPathResponse
async def update_progress(db, user_id, knowledge_point_id, status, score=None) -> None
async def get_progress(db, user_id) -> ProgressResponse
async def mark_complete(db, user_id, knowledge_point_id, score) -> None
async def get_recommendation(db, user_id) -> RecommendationResponse
async def generate_custom_path(db, user_id, target_topics, grade_level) -> LearningPathResponse
async def get_knowledge_graph_data(db, grade_level) -> KnowledgeGraphResponse
```

### 5.3 前端关键组件

#### 5.3.1 App.tsx — 路由守卫

```tsx
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, isLoading } = useAuth()
  if (isLoading) return <LoadingSpinner />
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" />
}

// 路由表
<Routes>
  <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
  <Route path="/dashboard" element={<ProtectedRoute><Layout><Dashboard /></Layout></ProtectedRoute>} />
  {/* ... 其他 8 个页面 */}
  <Route path="/" element={<Navigate to="/dashboard" />} />
  <Route path="*" element={<NotFound />} />
</Routes>
```

#### 5.3.2 AuthContext.tsx — 鉴权上下文

```tsx
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // 从 localStorage 读取 k12_ai_token + k12_ai_user
    const token = localStorage.getItem('k12_ai_token')
    const userStr = localStorage.getItem('k12_ai_user')
    if (token && userStr) {
      try { setUser(JSON.parse(userStr)) } catch { localStorage.clear() }
    }
    setIsLoading(false)
  }, [])

  const login = async (data) => {
    const res = await authApi.login(data)
    localStorage.setItem('k12_ai_token', res.access_token)
    localStorage.setItem('k12_ai_user', JSON.stringify(res.user))
    setUser(res.user)
    navigate('/dashboard')
  }

  return <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, ... }}>{children}</AuthContext.Provider>
}
```

#### 5.3.3 MessageBubble.tsx — 消息气泡

支持完整 Markdown 渲染:
- 标题 / 列表 / 表格 / 引用 / 代码块
- `react-syntax-highlighter`(Prism oneLight 主题)
- 自定义代码块组件(复制按钮 + 运行按钮)
- 流式内容样式区分

### 5.4 前端关键 Hooks

#### 5.4.1 useChat 完整签名

```ts
export const useChat = (gradeLevel: GradeLevel) => {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isTyping, setIsTyping] = useState(false)
  const [streamingContent, setStreamingContent] = useState('')
  const [error, setError] = useState<string | null>(null)

  const sendMessage = async (content: string) => {
    // 1. 用户消息入列
    // 2. 创建临时会话(若无 activeConversation)
    // 3. setIsTyping(true)
    // 4. chatApi.sendMessageStream({
    //      onChunk: (chunk) => setStreamingContent(prev => prev + chunk),
    //      onComplete: (full) => { /* 写入完整消息 */ },
    //      onError: (err) => setError(err.message)
    //    })
  }

  return {
    conversations, activeConversation, messages,
    isTyping, isLoading, error, streamingContent,
    aiRole: aiRoles[gradeLevel],
    loadConversations, loadConversation, createConversation,
    deleteConversation, sendMessage, selectConversation,
    clearError, clearConversation, exportConversation,
  }
}
```

#### 5.4.2 useGradeConfig 完整签名

```ts
export const useGradeConfig = () => {
  const gradeList = useMemo(() => GRADE_CONFIG, [])
  const getGradeInfo = useCallback((key: GradeLevel) =>
    GRADE_CONFIG.find(g => g.key === key)!, [])
  const getGreeting = useCallback((key: GradeLevel) => {
    const hour = new Date().getHours()
    const name = getGradeInfo(key).label
    if (hour < 12) return `早上好,${name}的同学!`
    if (hour < 18) return `下午好,${name}的同学!`
    return `晚上好,${name}的同学!`
  }, [getGradeInfo])
  return { gradeList, getGradeInfo, getGreeting }
}
```

---

## 6. 依赖关系

### 6.1 模块依赖图

```
main.py
  ├── app.api.v1.router ──> 9 个路由模块
  │       └── 各路由 ──> services/* + schemas/* + models/*
  ├── app.core.config        (全局配置)
  ├── app.core.cache         (Redis)
  ├── app.core.rate_limit    (slowapi)
  └── app.db.database        (SQLAlchemy 引擎)

services 层依赖:
  chat_service ──> maas_client, prompt_service, cache.ConversationCache
  rag_service  ──> knowledge_base, llm_service, cache.KnowledgeCache
  knowledge_base ──> ChromaDB, maas_client.get_embedding
  learning_path/recommendation ──> knowledge_graph, models.LearningRecord
  quiz_generator ──> maas_client (AI 出题)
  story_generator ──> image_service
  code_executor ──> Docker / subprocess
  image_generator ──> OpenAI DALL-E 3

tasks 层:
  image_generation ──> services.image_generator
  story_generation ──> services.story_generator
  cleanup ──> (空实现)

初始化:
  init_db.py ──> app.db.database, models, utils.auth, services.knowledge_base
  init_knowledge.py ──> app.db.database, services.knowledge_base
```

### 6.2 数据模型 ER 图

```
User ──< Conversation ──< Message
  │
  ├──< LearningRecord >── KnowledgePoint (self-ref: parent_id)
  │                            │
  ├──< UserProgress            │
  │                            │
  ├──< QuizResult >── Quiz ──< Question
  │
  ├──< Achievement
  │
  └──< Storybook ──< StoryPage
```

### 6.3 后端 Python 依赖

| 依赖 | 版本 | 用途 |
|---|---|---|
| `fastapi` | 0.139.0 | Web 框架 |
| `uvicorn[standard]` | 0.30.0 | ASGI 服务器(含 uvloop) |
| `sqlalchemy` | 2.0.30 | ORM |
| `alembic` | 1.13.1 | 数据库迁移 |
| `pydantic` / `pydantic-settings` | 2.13.0 / 2.5.0 | 数据校验与配置 |
| `openai` | 1.30.0 | LLM SDK(元景 MaaS 兼容协议 + DALL-E) |
| `chromadb` | 0.4.24 | 向量数据库 |
| `langchain` + `langchain-openai` | 0.1.10 / 0.1.0 | LLM 编排(预留) |
| `python-jose[cryptography]` | 3.3.0 | JWT |
| `passlib[bcrypt]` | 1.7.4 | 密码哈希 |
| `redis` | 5.0.1 | 缓存 |
| `celery` | 5.4.0 | 异步任务 |
| `slowapi` | 0.1.9 | 限流 |
| `httpx` | 0.27.0 | 异步 HTTP 客户端 |
| `cryptography` | 43.0.0 | 加密 |
| `websockets` | 12.0 | WebSocket |
| `aiofiles` | 23.2.1 | 异步文件 IO |
| `python-multipart` | 0.0.9 | 表单解析 |

### 6.4 前端 NPM 依赖

| 依赖 | 版本 | 用途 |
|---|---|---|
| `react` / `react-dom` | ^18.2.0 | UI 框架 |
| `react-router-dom` | ^6.22.0 | 路由 |
| `axios` | ^1.6.7 | HTTP 请求 |
| `socket.io-client` | ^4.6.1 | WebSocket |
| `framer-motion` | ^11.0.3 | 动画 |
| `lucide-react` | ^0.314.0 | 图标 |
| `recharts` | ^2.10.4 | 图表 |
| `react-markdown` + `remark-gfm` | ^9.0.1 / ^4.0.1 | Markdown 渲染 |
| `react-syntax-highlighter` | ^16.1.1 | 代码高亮 |
| `@monaco-editor/react` | ^4.7.0 | Monaco Editor |
| `tailwindcss` + `@tailwindcss/postcss` + `@tailwindcss/vite` | ^4.3.3 | Tailwind v4 |

### 6.5 基础设施服务依赖

| 服务 | 镜像 | 端口 | 用途 |
|---|---|---|---|
| PostgreSQL | `postgres:16-alpine` | 5432 | 主数据库(生产) |
| Redis | `redis:7-alpine` | 6379 | 缓存 + Celery broker |
| ChromaDB | `chromadb/chroma:0.4.24` | 8001 | 向量数据库 |
| Sandbox | `python:3.11-alpine` | 8002 | 代码执行沙箱(Docker Compose 部署时) |
| Backend | 本地构建 | 8000 | FastAPI 后端 |
| Celery Worker | 本地构建 | — | 异步任务执行 |
| Celery Beat | 本地构建 | — | 定时任务调度 |
| Frontend | 本地构建(Nginx) | 5173(HTTP) / 5174(HTTPS) | React 前端 |

---

## 7. 项目运行方式

### 7.1 环境要求

- **Node.js**: 18+ (推荐 20.x)
- **Python**: 3.11+
- **Docker**: 24+(Docker Compose 部署时)
- **PostgreSQL**: 16+(生产环境,开发可用 SQLite)
- **Redis**: 7+

### 7.2 环境变量配置

#### 7.2.1 后端 `.env`(从 `.env.example` 复制)

```ini
# 必填
SECRET_KEY=<your-secret-key>
ENCRYPTION_KEY=<32-bytes-encryption-key>
YUANJING_API_KEY=<联通元景 API Key>(可选,不填则进入 mock 模式)

# 数据库
DATABASE_URL=sqlite:///./k12_ai_tutor.db        # 开发
# DATABASE_URL=postgresql://user:pass@localhost:5432/k12_ai_db  # 生产

# 大模型
MAAS_ENABLED=false                              # 设为 true 启用真实 AI
OPENAI_API_KEY=<OpenAI Key>(可选,DALL-E 图片生成)

# Redis / Celery
REDIS_URL=redis://localhost:6379/0
CELERY_BROKER_URL=redis://localhost:6379/0
CELERY_RESULT_BACKEND=redis://localhost:6379/0

# CORS
CORS_ORIGINS=http://localhost:5173,http://localhost:3000

# 缓存 TTL(秒)
CACHE_TTL_CONVERSATION=86400
CACHE_TTL_KNOWLEDGE_QUERY=1800
CACHE_TTL_KNOWLEDGE_POINT=3600
CACHE_TTL_LEARNING_PROGRESS=21600

# 限流
RATE_LIMIT_DEFAULT=60/minute
RATE_LIMIT_AUTH_LOGIN=10/minute
RATE_LIMIT_AUTH_REGISTER=5/minute
RATE_LIMIT_CHAT_MESSAGE=30/minute
RATE_LIMIT_CODE_EXECUTE=10/minute
RATE_LIMIT_STORYBOOK_GENERATE=5/minute
```

#### 7.2.2 前端 `.env`(从 `.env.example` 复制)

```ini
VITE_API_URL=http://localhost:8000
VITE_WS_URL=ws://localhost:8000
VITE_APP_NAME=K12 AI Teaching Assistant
VITE_APP_VERSION=1.0.0
```

> ⚠️ 注意:`client.ts` 中 `baseURL` 实际为 `VITE_API_URL + '/api/v1'`

### 7.3 开发模式启动(本地)

#### 7.3.1 后端启动

```bash
cd backend

# 1. 创建虚拟环境
python -m venv venv
source venv/bin/activate        # Linux/Mac
venv\Scripts\activate           # Windows

# 2. 安装依赖(国内推荐使用清华源)
pip install -r requirements.txt -i https://pypi.tuna.tsinghua.edu.cn/simple

# 3. 配置环境变量
cp .env.example .env
# 编辑 .env 填入 SECRET_KEY 等

# 4. 初始化数据库
python -m app.init_db           # 或 python init_db.py

# 5. (可选)初始化知识库
python init_knowledge.py

# 6. 启动开发服务器
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

后端启动后:
- API 服务: http://localhost:8000
- Swagger 文档: http://localhost:8000/docs
- ReDoc 文档: http://localhost:8000/redoc

#### 7.3.2 前端启动

```bash
cd frontend

# 1. 安装依赖
npm install                     # 国内可用 npm install --registry=https://registry.npmmirror.com

# 2. 配置环境变量
cp .env.example .env

# 3. 启动开发服务器
npm run dev
```

前端启动后: http://localhost:5173

#### 7.3.3 (可选)启动 Celery Worker / Beat

```bash
cd backend
celery -A app.core.celery_app.celery_app worker --loglevel=info
celery -A app.core.celery_app.celery_app beat --loglevel=info
```

### 7.4 一键启动脚本(Windows)

项目提供了 Windows 下一键启动脚本:

#### 7.4.1 launcher.py（替代 start.bat / start.ps1）

```cmd
# 启动前后端: 清端口 8000/5173/5177 → 按需 npm install → uvicorn:8000 + vite:5173
python launcher.py
# 停止(按端口强杀 8000/5173/5177)
python launcher.py stop
# 查看端口占用
python launcher.py status
```

`launcher.py` 完整复刻原 `start.bat`/`start.ps1` 的 4 步流程,并在控制台实时镜像前后端输出、打印用户操作与 AI 交互轨迹。运行中按 **Ctrl+C** 可优雅退出。`launcher.py` 同时等价于原 `stop.bat` 的按端口清理逻辑。

#### 7.4.2 停止

```cmd
python launcher.py stop
```

停止 8000/5173/5177 端口的所有进程。

### 7.5 Docker Compose 部署

#### 7.5.1 一键部署

```bash
# 1. 配置环境变量
cp .env.example .env
# 编辑 .env 填入生产配置

# 2. 一键部署
chmod +x deploy.sh
./deploy.sh start

# 或直接 docker-compose
docker-compose up -d --build
```

#### 7.5.2 deploy.sh 子命令

| 命令 | 功能 |
|---|---|
| `./deploy.sh start` | 完整启动(检查环境→生成 SSL→构建前端→启动服务) |
| `./deploy.sh stop` | 停止所有服务 |
| `./deploy.sh restart` | 重启所有服务 |
| `./deploy.sh logs` | 查看服务日志 |
| `./deploy.sh clean` | 清理所有资源(包括数据卷) |
| `./deploy.sh build` | 仅构建前端 |
| `./deploy.sh status` | 查看服务状态 |
| `./deploy.sh pull` | 拉取依赖镜像 |
| `./deploy.sh migrate` | 执行数据库迁移 |
| `./deploy.sh setup` | 环境初始化(不启动服务) |

### 7.6 数据库初始化

#### 7.6.1 开发模式

```bash
cd backend

# 完整初始化(创建表 + 4 测试用户 + 知识点 + 5 练习 + 6 测验题)
python -m app.init_db

# 仅初始化知识库(从 JSON 导入)
python init_knowledge.py
```

**默认测试账号**:
| 用户名 | 密码 | 学段 | 角色 |
|---|---|---|---|
| `student1` | `123456` | primary_low | student |
| `student2` | `123456` | primary_high | student |
| `student3` | `123456` | middle_school | student |
| `student4` | `123456` | high_school | student |
| `admin` | `admin123` | high_school | admin |

#### 7.6.2 Docker 部署后

```bash
docker-compose exec backend python -c "from app.db.database import init_database; init_database()"
docker-compose exec backend python -c "from app.init_knowledge import init_knowledge; init_knowledge()"
```

### 7.7 访问地址

#### 7.7.1 开发模式

| 服务 | 地址 |
|---|---|
| 前端 | http://localhost:5173 |
| 后端 API | http://localhost:8000 |
| API 文档(Swagger) | http://localhost:8000/docs |
| API 文档(ReDoc) | http://localhost:8000/redoc |

#### 7.7.2 Docker 部署后

| 服务 | 地址 |
|---|---|
| 前端(HTTP) | http://localhost:5173 |
| 前端(HTTPS) | https://localhost:5174 |
| 后端 API | http://localhost:8000 |
| API 文档 | http://localhost:8000/docs |
| Redis | localhost:6379 |
| PostgreSQL | localhost:5432 |
| ChromaDB | http://localhost:8001 |

---

## 8. 测试体系

### 8.1 E2E 测试结构

**目录**: `tests/e2e/`

```
tests/
├── e2e/
│   ├── conftest.py           # Pytest 配置和共享 fixture
│   ├── run_all.py            # 一键运行入口 + 报告生成
│   ├── test_login.py         # 登录注册(5 用例)
│   ├── test_dashboard.py     # 首页(5 用例)
│   ├── test_chat.py          # 对话(4 用例)
│   ├── test_coding.py        # 编程(4 用例)
│   ├── test_quiz.py          # 测验(4 用例)
│   ├── test_navigation.py    # 全页面导航(1 用例)
│   └── test_visual.py        # UI 一致性(4 用例)
├── reports/latest/
│   ├── report.md             # Markdown 报告(供 AI 读取)
│   ├── report.html           # HTML 报告(供人类查看)
│   ├── screenshots/          # 失败截图
│   └── console_logs/         # 浏览器控制台日志
└── README.md
```

### 8.2 测试用例清单

**总计 27 个用例**,使用 Playwright Python API:

| 模块 | 用例数 | 关键测试点 |
|---|---|---|
| test_login.py | 5 | 注册新用户、注册重复用户、正确密码登录、错误密码登录、登录后退出 |
| test_dashboard.py | 5 | 布局结构、卡片 padding、功能卡片存在性、侧边栏导航、欢迎语 |
| test_chat.py | 4 | 发送消息、历史记录、新建对话、推荐问题标签 |
| test_coding.py | 4 | 练习列表、代码编辑器、运行代码、提交代码 |
| test_quiz.py | 4 | 测验主题列表、答题、答对反馈、答错反馈 |
| test_navigation.py | 1 | 7 个页面全访问(dashboard/chat/code/games/animation/storybook/progress) |
| test_visual.py | 4 | 输入框 padding、按钮 padding、侧边栏 padding、卡片 padding |

#### 8.2.1 运行测试

```bash
cd tests
python e2e/run_all.py
```

#### 8.2.2 conftest.py 关键 fixture

- `browser_context`(session 级别): 启动 Chromium(headless=False, slow_mo=500ms),视口 1280×720
- `page`(function 级别): 每个测试新建 page,清除 cookies/localStorage,默认导航 `/login`,监听 console / requestfailed 事件
- `report_context`: 暴露 `take_screenshot` 和 `log_error` 函数
- `save_results`(session 级别,autouse): session 结束时写入 `reports/latest/results.json`

#### 8.2.3 AI 修复闭环

`tests/README.md` 明确设计了 "AI 修复闭环" 工作流:

```
1. 运行测试 → 生成 report.md
2. 复制 report.md 内容发给 AI 开发者
3. AI 修复代码后,重新运行测试
4. 重复直到所有测试通过(通过率 100%)
```

### 8.3 截图脚本

**目录**: `frontend/scripts/`

#### 8.3.1 screenshot_all.py(Python 版,需真实后端)

- BASE_URL: `http://127.0.0.1:5173`
- 视口 1280×900,headless
- 9 个路由截图,等待 `networkidle` + 2 秒
- 全页截图(`full_page=True`)

#### 8.3.2 take-screenshots.js(Node.js 版,带 Mock)

- BASE_URL: `http://localhost:5179`
- 视口 1366×800
- **完整 API Mock**: 拦截 `**/api/v1/**` 返回 Mock 数据
- **登录态模拟**: 通过 localStorage 注入假 token + 用户
- 9 个页面,每页等待特定文本出现 + 2.5 秒
- 错误收集到 `console-errors.log`

**两版对比**:

| 特性 | screenshot_all.py | take-screenshots.js |
|---|---|---|
| 语言 | Python | Node.js |
| 端口 | 5173 | 5179 |
| 视口 | 1280×900 | 1366×800 |
| API Mock | 无 | 完整 Mock |
| 登录态 | 无 | localStorage 注入 |
| 适用场景 | 真实环境验证 | 纯前端 UI 验证 |

---

## 9. 部署架构

### 9.1 Docker Compose 服务清单

**文件**: [docker-compose.yml](file:///c:/Users/Zhuan/Desktop/new/docker-compose.yml)

| 服务 | 容器名 | 镜像 | 端口映射 | 资源限制(内存/CPU) |
|---|---|---|---|---|
| postgres | k12-postgres | postgres:16-alpine | 5432:5432 | 512M / 0.5 |
| redis | k12-redis | redis:7-alpine | 6379:6379 | 256M / 0.25 |
| chromadb | k12-chromadb | chromadb/chroma:0.4.24 | 8001:8000 | 1G / 1.0 |
| sandbox | k12-sandbox | python:3.11-alpine | 8002:8000 | 512M / 0.5 |
| backend | k12-backend | 本地构建 | 8000:8000 | 2G / 2.0 |
| celery-worker | k12-celery-worker | 本地构建 | 无 | 1G / 1.0 |
| celery-beat | k12-celery-beat | 本地构建 | 无 | 256M / 0.25 |
| frontend | k12-frontend | 本地构建 | 5173:80, 5174:443 | 256M / 0.5 |

**依赖链(全部使用 `condition: service_healthy`)**:
- backend → postgres, redis, chromadb, sandbox
- celery-worker → redis, backend
- celery-beat → redis, postgres
- frontend → backend

**PostgreSQL 关键参数**: `shared_buffers=128MB`, `effective_cache_size=512MB`, `work_mem=4MB`, `maintenance_work_mem=64MB`

**Redis 配置**: LRU 淘汰策略,最大内存 256MB

**Celery 配置**: `--concurrency=4 --pool=gevent`(gevent 协程并发)

### 9.2 Nginx 配置

**文件**: [frontend/nginx.conf](file:///c:/Users/Zhuan/Desktop/new/frontend/nginx.conf)

**生产级配置要点**:
- **事件**:`worker_connections 1024`、`epoll`、`multi_accept`
- **HTTP**:`gzip`(6 级)+ `proxy_cache_path`(static 100m/30d、api 50m/5m)
- **80 端口**:301 重定向到 HTTPS
- **443 端口**:HTTP/2 + TLS 1.2/1.3 + ECDHE 密码套件
- **安全头**:X-Content-Type-Options、X-Frame-Options DENY、X-XSS-Protection、CSP、HSTS、Referrer-Policy、Permissions-Policy
- **路由**:
  - `/` → SPA fallback(`try_files $uri $uri/ /index.html`)
  - `/assets/` → 1 年强缓存 + `immutable`
  - `/api/` → 反向代理 `backend:8000`(60s 连接、300s 读超时)
  - `/socket.io/` → WebSocket 升级(86400s 长连接)
  - `/sse/` → SSE 关闭 buffering
  - `/health` → 代理后端健康检查
- **错误页**:404 → index.html、5xx → 50x.html

### 9.3 部署脚本 deploy.sh

**文件**: [deploy.sh](file:///c:/Users/Zhuan/Desktop/new/deploy.sh)

**`start` 子命令完整流程**:

1. `check_docker`:验证 docker + docker-compose 安装
2. `check_env`:若 `.env` 不存在则从 `.env.example` 复制
3. `create_directories`:创建 `backend/logs`、`frontend/ssl`、`postgres-init`、`redis-data`、`chroma-data`
4. `generate_ssl_certs`:用 openssl 生成 365 天有效的自签名证书(RSA 4096,CN=localhost)
5. `update_docker_config`:若 redis.conf / init.sql 不存在则内联生成
6. `build_frontend`:使用 npmmirror 镜像源 `npm ci --only=production` 加速构建
7. `start_services`:`docker-compose up -d --build`
8. `show_status`:等待 15 秒后展示服务状态和访问地址

---

## 10. 架构特点与已知问题

### 10.1 设计亮点

1. **K12 学段自适应**: 4 档年级(小学低/高、初中、高中),每个年级有独立 AI 角色(🦀/🤖/🔬/🎓)、问候语、推荐问题、system prompt
2. **流式对话体验**: SSE 流式输出 + TypingIndicator + 流式内容实时渲染
3. **可视化丰富**: 自实现 SVG 雷达图 / 趋势图 / 知识图谱(减少 recharts 依赖),4 种排序 + 2 种搜索 + 神经网络 + ML 训练流程可视化
4. **生产级 Nginx**: HTTP/2、HSTS、CSP、缓存策略、WebSocket/SSE 反代
5. **代码分割**: `React.lazy` + `Suspense` + `manualChunks` 双重优化
6. **安全沙箱**: Docker 隔离(无网络、限内存、nobody 用户)+ subprocess fallback
7. **多模型分工**: 主模型(deepseek-v3_2)、次模型(glm-5)、快速模型(step3.5-flash)、编程专用模型(minimax-m2.5)
8. **分级缓存策略**: 对话缓存 1 天、知识查询 30 分钟、知识点 1 小时、学习进度 6 小时
9. **精细限流**: 默认 60/min,登录 10/min,注册 5/min,聊天 30/min,代码执行 10/min,绘本生成 5/min
10. **完整测试体系**: E2E 测试 + 失败截图 + 控制台日志 + AI 修复闭环
11. **Mock 兜底机制**: 无 API Key 时自动进入 mock 模式,所有功能仍可演示

### 10.2 已知问题

#### 10.2.1 后端

| # | 问题 | 影响 |
|---|---|---|
| 1 | **双 Base / 双 database.py**:`app/core/database.py` 和 `app/db/database.py` 各有独立的 `declarative_base()`,新旧模型混用 | 表创建冲突风险 |
| 2 | **双 main.py**:根目录和 `app/` 下各一份 | 维护混乱,Dockerfile 用 `app.main:app` |
| 3 | **三重鉴权实现**:`core/security.py`、`utils/auth.py`、`utils/jwt_handler.py` 重复实现密码哈希与 JWT,算法不同(pbkdf2_sha256 vs sha256_crypt) | 算法不一致风险 |
| 4 | **双代码执行器**:`services/code_executor.py`(生产) 和 `sandbox/code_executor.py`(简陋,未使用) | 代码冗余 |
| 5 | **Alembic 未实际使用**:`versions/` 目录为空,数据库通过 `create_all` 创建 | 无法做 schema 演进 |
| 6 | **环境变量名不一致**:`.env.example` 用 `MAAS_API_KEY`,代码用 `YUANJING_API_KEY` | 配置失效 |
| 7 | **`init_knowledge.py` 的 bug**:调用 async 函数 `batch_import_knowledge_points` 但未 `await` | 知识库导入异常 |
| 8 | **`alembic/env.py` 引用旧 `models.py` 的 Base** | 迁移不完整 |
| 9 | **限流装饰器未实际应用**:`rate_limit.py` 定义了 `PER_USER_RATE_LIMITS`,但路由代码中未见 `@limiter.limit(...)` | 限流未生效 |

#### 10.2.2 前端

| # | 问题 | 影响 |
|---|---|---|
| 1 | **路由不一致**:侧边栏 `/coding`、`/quiz` vs App.tsx `/code`、`/games` | 点击会 404 |
| 2 | **类型重复**:`types/index.ts` 和 `types/user.ts` 重复定义 `User` 等 | 类型冲突风险 |
| 3 | **双 axios 实例**:`api/client.ts` 和 `utils/api.ts` 功能重叠 | 维护混乱 |
| 4 | **死代码**:`utils/storage.ts` 未被引用;`src/components/` 根目录的 `Layout.tsx`、`Sidebar.tsx`、`LazyImage.tsx`、`VirtualList.tsx` 与 `common/` 下重复 | 包体积增大 |
| 5 | **useChat 流式 bug**:`onComplete` 闭包内引用 `streamingContent` 旧值 | 最后一段内容可能丢失 |
| 6 | **`Topic` 类型冲突**:`types/index.ts` 和 `utils/api.ts` 各定义了一个不同的 `Topic` 接口 | 类型冲突 |

#### 10.2.3 部署

| # | 问题 | 影响 |
|---|---|---|
| 1 | **redis.conf 双版本**:根目录版本 `dir /data`,deploy.sh 内联版本 `dir ./` | 数据目录不一致 |
| 2 | **init.sql 双版本**:根目录使用 uuid-ossp 扩展,deploy.sh 内联版本使用 pg_trgm + btree_gin | 功能不同 |
| 3 | **端口不一致**:启动脚本检查 5177,take-screenshots.js 使用 5179,docker-compose 使用 5173/5174 | 多个开发端口 |
| 4 | **screenshot_all.py 硬编码路径**:截图目录硬编码到用户私有路径 | 跨机器不可用 |
| 5 | **MAAS_ENABLED 默认 false**:生产部署需手动切换为 true | AI 功能默认禁用 |

---

## 附录:关键文件路径速查

### 后端

| 类型 | 文件路径 |
|---|---|
| 入口 | [backend/app/main.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/main.py) |
| 配置 | [backend/app/core/config.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/core/config.py) |
| 路由聚合 | [backend/app/api/v1/router.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/api/v1/router.py) |
| 鉴权 | [backend/app/core/security.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/core/security.py) |
| 缓存 | [backend/app/core/cache.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/core/cache.py) |
| LLM 客户端 | [backend/app/core/maas_client.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/core/maas_client.py) |
| 数据库 | [backend/app/db/database.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/db/database.py) |
| User 模型 | [backend/app/models/user.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/models/user.py) |
| Quiz 模型 | [backend/app/models/quiz.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/models/quiz.py) |
| 知识库服务 | [backend/app/services/knowledge_base.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/services/knowledge_base.py) |
| 对话服务 | [backend/app/services/chat_service.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/services/chat_service.py) |
| 代码沙箱 | [backend/app/services/code_executor.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/services/code_executor.py) |
| 初始化 | [backend/app/init_db.py](file:///c:/Users/Zhuan/Desktop/new/backend/app/init_db.py) |
| 依赖 | [backend/requirements.txt](file:///c:/Users/Zhuan/Desktop/new/backend/requirements.txt) |
| Dockerfile | [backend/Dockerfile](file:///c:/Users/Zhuan/Desktop/new/backend/Dockerfile) |

### 前端

| 类型 | 文件路径 |
|---|---|
| 入口 | [frontend/src/main.tsx](file:///c:/Users/Zhuan/Desktop/new/frontend/src/main.tsx) |
| 路由 | [frontend/src/App.tsx](file:///c:/Users/Zhuan/Desktop/new/frontend/src/App.tsx) |
| 鉴权 Context | [frontend/src/context/AuthContext.tsx](file:///c:/Users/Zhuan/Desktop/new/frontend/src/context/AuthContext.tsx) |
| 聊天 Hook | [frontend/src/hooks/useChat.ts](file:///c:/Users/Zhuan/Desktop/new/frontend/src/hooks/useChat.ts) |
| 学段 Hook | [frontend/src/hooks/useGradeConfig.ts](file:///c:/Users/Zhuan/Desktop/new/frontend/src/hooks/useGradeConfig.ts) |
| API 客户端 | [frontend/src/api/client.ts](file:///c:/Users/Zhuan/Desktop/new/frontend/src/api/client.ts) |
| 业务 API 聚合 | [frontend/src/utils/api.ts](file:///c:/Users/Zhuan/Desktop/new/frontend/src/utils/api.ts) |
| 布局 | [frontend/src/components/common/Layout.tsx](file:///c:/Users/Zhuan/Desktop/new/frontend/src/components/common/Layout.tsx) |
| 配置 | [frontend/vite.config.ts](file:///c:/Users/Zhuan/Desktop/new/frontend/vite.config.ts) |
| Tailwind | [frontend/tailwind.config.js](file:///c:/Users/Zhuan/Desktop/new/frontend/tailwind.config.js) |
| Nginx | [frontend/nginx.conf](file:///c:/Users/Zhuan/Desktop/new/frontend/nginx.conf) |
| Dockerfile | [frontend/Dockerfile](file:///c:/Users/Zhuan/Desktop/new/frontend/Dockerfile) |
| package.json | [frontend/package.json](file:///c:/Users/Zhuan/Desktop/new/frontend/package.json) |

### 部署与测试

| 类型 | 文件路径 |
|---|---|
| Docker Compose | [docker-compose.yml](file:///c:/Users/Zhuan/Desktop/new/docker-compose.yml) |
| 部署脚本 | [deploy.sh](file:///c:/Users/Zhuan/Desktop/new/deploy.sh) |
| Redis 配置 | [redis.conf](file:///c:/Users/Zhuan/Desktop/new/redis.conf) |
| PostgreSQL 初始化 | [postgres-init/init.sql](file:///c:/Users/Zhuan/Desktop/new/postgres-init/init.sql) |
| Windows 启动/停止 | [launcher.py](file:///c:/Users/Zhuan/Desktop/new/launcher.py) |
| E2E 测试入口 | [tests/e2e/run_all.py](file:///c:/Users/Zhuan/Desktop/new/tests/e2e/run_all.py) |
| 测试配置 | [tests/e2e/conftest.py](file:///c:/Users/Zhuan/Desktop/new/tests/e2e/conftest.py) |
| 测试说明 | [tests/README.md](file:///c:/Users/Zhuan/Desktop/new/tests/README.md) |
| 环境变量模板 | [.env.example](file:///c:/Users/Zhuan/Desktop/new/.env.example) |
| 项目 README | [README.md](file:///c:/Users/Zhuan/Desktop/new/README.md) |

---

> **文档版本**: 1.0.0
> **最后更新**: 2026-07-20
> **维护说明**: 本文档基于代码库当前状态生成,后续若代码有重大变更,应同步更新对应章节。
