# 前端全量重写前置信息收集 — 逐条答复（基于真实代码核查）

> 说明：以下每条答复均来自对 `frontend/` 当前代码的实地走查（`package.json`、`src/api/*`、`src/context/AuthContext.tsx`、`src/App.tsx`、`src/types/*`、`src/mock/*`、`vite.config.ts`、`.env` 等）。协议类问题给出的是**当前已落地的契约**，重写时需原样保留。

---

## 一、后端接口相关信息

### 1. 完整后端 API 接口清单
统一前缀 `baseURL = import.meta.env.VITE_API_URL || '/api/v1'`（`src/api/client.ts`）。鉴权走 `Authorization: Bearer <token>`（请求拦截器注入）；响应拦截器对 `401` 清除 token 并跳转 `/login`。

| 模块 | 方法 | 路径 | 说明 |
|---|---|---|---|
| 认证 | POST | `/auth/register` | 注册，入参 `UserRegisterInput{username,password,grade_level,nickname?}`，返回 `LoginResponse{access_token,token_type,user}` |
| 认证 | POST | `/auth/login` | 登录，入参 `UserLoginInput{username,password}` |
| 认证 | GET | `/auth/me` | 取当前用户 `User` |
| 认证 | PUT | `/auth/profile` | 改资料 `UserProfileUpdateInput{nickname?,grade_level?,avatar?,learning_style?}` |
| 认证 | — | `/auth/logout` | 实际为前端清 token + 跳登录（无独立接口） |
| 学段 | GET | `/grades/info` | 学段列表 `GradeInfo[]` |
| 学段 | GET | `/grades/info/:key` | 单学段详情 |
| 对话 | POST | `/chat/send` | 非流式，返回 `{conversation_id,message,suggestions}` |
| 对话 | POST | `/chat/send/stream` | **SSE 流式**（见第 2 题） |
| 对话 | GET | `/chat/conversations` | 对话列表 |
| 对话 | GET | `/chat/conversations/:id` | 对话详情（含 messages） |
| 对话 | DELETE | `/chat/conversations/:id` | 删对话 |
| 对话 | GET | `/chat/suggestions?limit=` | 推荐问题 |
| 测验 | GET | `/quiz/topics?grade=` | 主题列表 |
| 测验 | GET | `/quiz/topics/:id/levels` | 闯关关卡 |
| 测验 | POST | `/quiz/generate` | AI 出题（非流式） |
| 测验 | POST | `/quiz/generate/ai` | AI 出题（流式/异步） |
| 测验 | POST | `/quiz/answer` | 单题作答 |
| 测验 | POST | `/quiz/submit` | 交卷，返回 `QuizResult` |
| 测验 | GET | `/quiz/progress` | 进度 |
| 测验 | GET | `/quiz/leaderboard?limit=` | 排行榜 |
| 绘本 | POST | `/storybook/generate` | 生成，`{success,storybook}` |
| 绘本 | GET | `/storybook/list?page=&size=` | 书架 |
| 绘本 | GET | `/storybook/:id` | 单本详情 |
| 绘本 | POST | `/storybook/:id/tts` | 生成语音，`{page_numbers?}` |
| 动画 | GET | `/animation/list?category=&subcategory=` | 列表 |
| 动画 | GET | `/animation/:id` | 详情（含 steps/data/structure） |
| 动画 | POST | `/animation/:id/explain?grade_level=` | 讲解生成 |
| 动画 | GET | `/animation/categories/list` | 分类 |
| 学习 | GET | `/learning/path` | 知识路径 |
| 学习 | GET | `/learning/progress` | 进度 |
| 学习 | POST | `/learning/complete` | 完成知识点 |
| 学习 | GET | `/learning/recommend` | 推荐 |
| 学习 | GET | `/learning/recommendation` | 个性化推荐 |
| 学习 | GET | `/learning/profile` | 学习画像 |
| 学习 | GET | `/learning/report?period=week\|month` | 报告 |
| 学习 | POST | `/learning/recommend/next\|review\|challenge` | 三类推荐 |
| 学习 | GET | `/code/exercises?grade=` | 编程题列表 |
| 学习 | GET | `/code/exercises/:id` | 单题 |
| 学习 | POST | `/code/run` | 运行 `{code,stdin?}` |
| 学习 | POST | `/code/submit` | 提交判题 |
| 学习 | POST | `/code/hint` | AI 提示 |
| 学习 | GET | `/code/explanation/:id` | 代码讲解 |
| 知识 | GET | `/knowledge/topics?grade_level=` | 知识点 |
| 知识 | GET | `/knowledge/topics/:id` | 详情 |
| 知识 | GET | `/knowledge/search?query=&grade_level=` | 搜索（RAG 检索入口） |
| 知识 | GET | `/learning/graph` | 知识图谱 nodes/edges |

**全局错误码规则**：无独立错误码枚举；统一靠 HTTP 状态码 + 响应体 `{detail?|message?}`（见 `AuthContext` 解析 `error.response.data.detail || .message`）。`401` 由响应拦截器统一处理。

### 2. SSE 流式对话 `/api/v1/chat/send/stream` 规则（**重写须原样保留**）
- **请求头**：`Authorization: Bearer <token>`、`Content-Type: application/json`
- **请求体**：`{ message: string, conversation_id?: number|null }`（JSON，`fetch` POST）
- **事件格式**：服务端按行推送 `data: <chunk>\n`，结束以 `data: [DONE]\n` 终止；前端 `TextDecoder` 逐行解析，遇 `data: ` 前缀累加内容（`src/api/chat.ts` sendMessageStream）
- **断线重连**：**当前无自动重连**逻辑（单次 fetch + `AbortController`，仅支持主动取消）
- **超时**：axios 实例 `timeout:30000`，但 SSE 走原生 `fetch`（不经过 axios），**流本身无显式超时**
- **结论**：这是当前固定契约。若重写，请**保留**：POST + JSON body + `data:` 行协议 + `[DONE]` 终止符；是否要补"重连/超时"属于可选增强，但**不得改变既有成功路径的解析格式**。

### 3. 文件/图片/音频上传接口
**经核查：当前代码不存在独立上传接口。**
- `User.avatar` 为 `string|null`（URL 字符串），无 `multipart/form-data` 上传端点；
- 绘本配图、TTS 音频均由后端生成并返回 `image_url` / `audio_url`，前端仅 `<img src>` / `new Audio(url)` 引用（`BookViewer.tsx` 用 `audio_url` 播放）；
- `src` 中无 `FormData` / `new FormData()` 用法（grep 已验证）。
- **静态资源访问域名**：由后端随数据返回相对/绝对 URL，前端无独立 CDN 配置；vite 仅对 `/api`、`/ws` 做了 `localhost:8000` 代理。
> 重写提示：若后端新增上传，请按 `FormData` + `multipart` 约定补充；当前阶段无此契约，不必臆造。

### 4. 学段枚举值
**固定为 4 个，确认不变**：`primary_low | primary_high | middle_school | high_school`（`types/index.ts` 的 `GradeLevel` 联合类型；`VALID_GRADE_LEVELS` 在 `auth.ts` 中做常量收窄）。后端仅返回 `string` 学段标识，前端 `parseGradeLevel` 安全转换为联合类型。

### 5. 各业务接口特殊返回格式 / 拦截逻辑
- **登录/注册**：返回 `{access_token, token_type, user}`，前端存 localStorage（见下）。
- **个人资料修改**：`PUT /auth/profile`，返回完整 `User`，刷新本地缓存。
- **学习进度保存**：`POST /learning/complete` + `GET /learning/progress`，无特殊拦截。
- **答题提交**：`POST /quiz/submit` 返回 `QuizResult{score,stars,correct_count,results[],combo,max_combo,is_passed,points_earned}`；提交为**整卷一次性提交**（数组 answers），非逐题（逐题另有 `/quiz/answer`）。
- **代码运行**：`POST /code/run` → `RunCodeResponse{success,output,error,time_used,memory_used}`；提交判题 `POST /code/submit` → `SubmitCodeResponse{total_cases,passed_cases,all_passed,results[]}`。
- **AI 绘本生成**：`POST /storybook/generate` → `{success, storybook{pages:[{page,text,image_url,audio_url?,scene_description?}]}}`，返回即完整数据（非流式）。
- **算法动画配套**：`GET /animation/:id` 返回 `steps[]`、`data?`、`structure?`（神经网络层级）；`POST /animation/:id/explain` 返回讲解。
- **RAG 检索**：`/knowledge/search` 为检索入口；对话 `/chat/send` 的非流式返回含 `sources[]`（引用片段 + score）。
- 无特殊拦截逻辑（除统一 401 处理）。

### 6. Mock 与真实 MaaS 切换逻辑
- **机制**：`src/mock/index.ts` 的 `setupMock()` 仅在 `import.meta.env.DEV` 下生效（`main.tsx` 调用），并通过 `localStorage.getItem('k12_disable_mock') === '1'` 作为关闭开关。**生产构建不包含任何 mock 行为**。
- **DEV = Mock**：axios 注入自定义 adapter 命中本地路由；`window.fetch` 打补丁覆盖 `/chat/*`（含 SSE 模拟，`data: ` 逐字 + `[DONE]`）。
- **PROD = 真实**：axios 直连 `VITE_API_URL`（默认 `/api/v1`，经 vite 代理到 `localhost:8000`）。
- **请求地址/入参/返回结构**：Mock 与真实**完全一致**（同一套 api 函数、同一路径、同一 TS 类型）。切换对业务代码零侵入。
- **结论**：✅ 满足"前端请求地址、入参、返回结构完全一致，无需改动业务代码"。重写时**保留此 DEV-only mock 机制**即可，`api/*` 模块不必感知环境差异。

### 7. 鉴权规则
- **存储位置**：JWT 仅存 `localStorage`，键 `k12_ai_token`（token）+ `k12_ai_user`（用户 JSON）；封装于 `src/utils/storage.ts`。**无 Cookie**。
- **过期自动刷新**：**当前无刷新逻辑**（无 refresh token、拦截器不做 401 静默刷新）。`401` 直接清 token + `window.location.href='/login'` 全页跳转。
- **未登录拦截**：`App.tsx` 的 `ProtectedRoute`（未登录→`/login`）、`PublicRoute`（已登录→`/dashboard`）。
- **结论**：规则固定。重写时**建议**顺带补 refresh（可选增强），但不得改变"token 仅 localStorage + 401 兜底跳转"的既有契约。

---

## 二、路由与完整业务功能清单

### 1. 完整路由对照表（`App.tsx`）
| 路径 | 页面组件 | 守卫 |
|---|---|---|
| `/login` | `Login` | PublicRoute |
| `/dashboard` | `Dashboard` | ProtectedRoute |
| `/learning-path` | `LearningPath` | Protected |
| `/chat` | `Chat` | Protected |
| `/coding` | `Coding` | Protected |
| `/quiz` | `Quiz` | Protected |
| `/animation` | `Animation` | Protected |
| `/storybook` | `Storybook` | Protected |
| `/progress` | `Progress` | Protected |
| `/lessons` | `LessonsPage`（精品课程，内联于 App.tsx） | Protected |
| `/records` | `RecordsPage`（学习记录，内联于 App.tsx） | Protected |
| `/settings` | `SettingsPage`（设置，内联于 App.tsx） | Protected |
| `/` | → 重定向 `/dashboard` | — |
| `*` | 404 页（内联） | — |

- **隐藏页面**：无独立弹窗路由 / 内嵌子路由；但 `/lessons`、`/records`、`/settings` 是真实路由（由 Sidebar 或页面内入口可达），易被忽略——重写时勿遗漏。
- 页面均 `lazy()` 动态导入（代码分割）。

### 2. 各页面必保留核心功能（✅ 已存在，标注可简化项）
- **登录注册页**：登录/注册切换、表单实时校验、学段选择（4 卡）、JWT 登录落库、错误柔和提示。`initialTopic` 透传（学习路径入口带话题跳转聊天）。→ 业务逻辑全留。
- **首页仪表盘**：学段欢迎横幅、6 个快捷功能卡、继续学习卡、今日挑战卡、统计卡（recharts 迷你图）。
- **AI 对话聊天页**：三栏（280px 历史 + 主区 + 推荐）、SSE 流式、消息滑入、Markdown 高亮+复制+「跳转编程」、历史增删、导出、推荐问题标签、Enter 发送 / Shift+Enter 换行。
- **编程练习页**：三栏（题列表 + Monaco + 输出/测试/AI 提示）、运行/判题/提示、难度星级。
- **趣味测验闯关页**：主题选择→闯关地图→答题→结果弹窗；选择题/判断题/填空题/拖拽匹配题；星级、连击、粒子、抖动动效；排行榜。
- **算法动画演示页**：分类列表 + 可视化区 + 控制栏（播放/暂停/倍速/单步/重置）；三色标记（比较黄/交换红/已排序绿）；神经网络流动。
- **AI 故事绘本页**：书架列表 + 3D 翻书阅读器 + 生成表单 + TTS 朗读。
- **学习路径/进度页**：知识图谱树、雷达图、趋势折线、成就徽章、推荐卡、月度报告。

> 可简化项：纯装饰性文案/插画可调整；**功能逻辑、接口、状态一律不可删**。

### 3. 全局常驻功能
- ✅ 侧边栏折叠切换（`Sidebar`）
- ✅ 顶部学段切换（`TopBar` 下拉「切换学段」）
- ✅ 用户头像下拉菜单（个人资料/切换学段/退出登录）
- ✅ 全局通知铃铛（`NotificationBell` 组件，挂在 `TopBar`）
- ✅ 积分展示（`TopBar` 显示 `total_score`）
- ⚠️ **每日挑战任务**：当前为 `Dashboard` 内「今日挑战」卡片，**并非全局常驻栏**。重写时若要求全局常驻需新增；否则按现状保留在 Dashboard。

### 4. 多模态专属功能（100% 保留）
- ✅ TTS 文字朗读（`BookViewer` 用 `audio_url`）
- ✅ Markdown 代码块高亮 + 复制（`MessageBubble`）
- ✅ 代码一键跳转编程页（`MessageBubble`「跳转编程环境运行」）
- ✅ 流式打字动画（`useChat` streamingContent + Typewriter）
- ✅ 闯关星级粒子动效（`StarBurst` / `ComboIndicator`）
- ✅ 3D 绘本翻页（`BookViewer` 的 `rotateY` 透视动画）
- ✅ 算法动态连线 / 分步可视化（`SortingVisualizer` / `SearchingVisualizer` / `NeuralNetworkViz`）

---

## 三、前端技术栈硬性约束

### 1. 技术栈固定性（`package.json` 实测）
- React `^18.2.0`、TypeScript `^5.3.3`、Vite `^5.1.0`、Tailwind `^4.3.3`、framer-motion `^11.0.3`、lucide-react `^0.314.0` —— **确认固定**。
- **未列但已在使用**：`axios`（非流式请求）、`react-markdown` + `remark-gfm`（对话渲染）、`react-syntax-highlighter`（代码高亮）。这些属"配套依赖"，重写应保留。
- **禁止第三方组件库**：✅ 当前无 Ant Design / Element UI。
- ⚠️ **socket.io-client `^4.6.1` 在 dependencies 中，但经 grep 确认 src 内无任何 import（未使用）**。vite 代理配置了 `/ws`，但前端未接入。→ 重写时可**安全移除**该依赖（除非后端 WS 推送需要，当前未用）。

### 2. 第三方依赖版本锁定
- `@monaco-editor/react ^4.7.0`、`recharts ^2.10.4`、`socket.io-client ^4.6.1`（未用）均用 `^` 宽松锁定。
- 问卷要求"不能升级/降级"——当前非严格 pin（非 `1.2.3` 精确）。**建议重写时保持 `^` 现有主版本**，不强行降级；monaco/recharts 属必要重型依赖，保留。

### 3. 全局状态管理
- ✅ 仅 `AuthContext`（`src/context/AuthContext.tsx`）管用户 + 学段全局状态。
- 无 Zustand / Redux。`useChat`、`useGradeConfig` 为局部 hook，非全局 store。
- 重写须延续"仅 AuthContext + 局部 hook"模式。

### 4. 构建校验要求
- `package.json` scripts：`"build": "tsc && vite build"`（先类型检查后打包）。
- ✅ `tsc --noEmit` 零错误、`vite build` 无致命错误为硬门槛。
- 已配置 `manualChunks`（vendor/ui/charts/motion）做体积拆分；monaco 体积大，建议保持**懒加载**（`@monaco-editor/react` 默认按需），无需额外精简。

### 5. 本地存储规则
- ✅ Token 仅 `localStorage`（键 `k12_ai_token` / `k12_ai_user`），**无 Cookie**。规则固定，重写沿用。

---

## 四、UI 视觉规范约束

### 1. 学段配色（实测与设计令牌一致）
- `primary_low #FF6B6B`、`primary_high #4ECDC4`、`middle_school #45B7D1`、`high_school #96CEB4`、全局主色 `#6C5CE7` —— **与问卷完全一致**，已写入 `tailwind.config.js` 与 `useGradeConfig.ts`。
- **是否允许微调明度/饱和度**：当前为精确值，且全站（CSS 变量 `--grade` / `GRADE_CONFIG.color`）统一引用。**建议不微调**，以保持学段色在四端一致；若微调须同步改 `tailwind.config.js` 与 `useGradeConfig.color` 两处。

### 2. Emoji / 卡通禁令
- ✅ 全站图标已统一 lucide-react；经 emoji 扫描无残留。
- ⚠️ 残留风险点：`Bot` 图标仍出现在 `App.tsx` 的 `SettingsPage` 头像（`Bot` 是 lucide 线性图标，非 emoji，但属"机器人"语义，与"弱化 AI 痕迹"略有冲突）。重写时建议将此类 `Bot` 替换为 `BookOpen` 或学段图标。

### 3. 全局尺寸硬规范（已落地为令牌）
- 圆角 `lg = 14px`；`shadow-soft = 0 4px 12px rgba(0,0,0,0.06)`；`hover = 0 8px 24px rgba(0,0,0,0.10)`。
- 卡片内边距 `px-card-x(22) py-card-y(20)`；模块间距 `section(24)`；按钮/输入框 `h-11(44px)`。
- ✅ 全部已在 `tailwind.config.js` + `index.css` 实现，重写直接复用即可。

### 4. 动画清单（必须实现）
- ✅ 卡片 hover 上浮（`transition-all hover:-translate-y-0.5 hover:shadow-hover`）
- ✅ 消息滑入（`MessageList` motion）
- ✅ 答对粒子扩散（`StarBurst`）、答错抖动（`QuestionCard` / `QuizPlayer`）
- ✅ 3D 绘本翻页（`BookViewer`）
- ✅ 算法动态连线（`NeuralNetworkViz`）、分步可视化
- ✅ 图表加载动画（recharts + framer-motion）
- 全部基于 framer-motion。重写须保留，不得简化删减。

### 5. 页面布局尺寸（已落地）
- ✅ 侧边栏 240px（`w-60`）、内容区最大 1400px（`PageContainer` 的 `max-w-[1400px]`）、登录页左右 6:4（`Login.tsx` 左 60% / 右 40%）。

### 6. 风格定位
- ✅ 商用轻量化专业教育系统；渐变仅用于登录 hero 与少量强调，无大面积花哨渐变、无卡通装饰。重写遵循同一定位。

### 7. 响应式断点
- ✅ 仅 `768px`（Tailwind `md`）一处切换：`<md` 时 `Sidebar` 隐藏、底部导航栏（`App.tsx` 底部 `fixed` 导航）出现；其余尺寸仅自适应缩放，无额外断点。重写沿用单断点策略。

---

## 五、全量删除重写操作约束

### 1. 重构方案
- 当前结构：`src/pages/*`（9 页 + App 内联 3 页）、`src/components/{common,ui,chat,coding,quiz,animation,storybook,progress}`、`src/api/*`、`src/context`、`src/hooks`、`src/mock`、`src/types`、`src/utils`、`src/lib`。
- 若确认"删除全部 src 从零重建"，请明确：是**仅删页面/组件层**（保留 `api/`、`context/`、`types/`、`mock/`、`utils/` 这些与后端契约强绑定的基础设施），还是**全删**（含 api 层也重写，但需保证契约不变）。**强烈建议保留 `api/*`、`types/*`、`context/AuthContext`、`mock/`、`utils/storage` 不动**——它们是后端契约的唯一真源，重写 UI 层即可。

### 2. 旧代码兼容 / 导入路径
- 现有别名：`@` → `src`（`vite.config.ts` resolve.alias）。
- 既有 `common/*`、`ui/*` 已存在**薄再导出壳**（如 `common/BaseCard` re-export `components/Card`）。全新重写后，若仍沿用 `common/`、`ui/` 目录结构，业务 import 路径可不变；若改为全新目录约定，则需同步更新页面 import——**重写提示词应明确目录约定**。

### 3. 全局配置文件重写
- 以下**建议全新重写**（纯 UI/入口层，不影响后端契约）：`tailwind.config.js`、`src/index.css`、`src/App.tsx`（路由 + 全局 Layout + 底部导航）、`src/components/Layout|Sidebar|TopBar`、通用组件 `Card/Button/Input/Empty/Loading/GlobalModal`。
- `src/api/client.ts`（axios 实例 + 拦截器）**建议保留**，仅当重写整套请求层时才动。

### 4. 后端兼容约束
- ✅ 后端不动，前端接口路径 / 入参 / 回调 100% 原样保留（见第一节清单）。重写**只重构视觉层**，api 调用逻辑零改动。

### 5. 验收标准
- ✅ 强制：切换全部 4 学段、遍历所有页面、全部业务功能正常运行、无功能丢失，作为验收红线。

---

## 六、代码输出交付要求

### 1. 输出形式
- **推荐分阶段输出**（降低单次上下文压力、便于逐段验收）：
  1) 全局配置：`tailwind.config.js` + `index.css` + `vite.config.ts` + `.env`
  2) 基础设施：`api/client.ts`、`context/AuthContext.tsx`、`types/*`、`mock/*`、`utils/*`（可沿用，不需重写）
  3) 公共通用组件：`Layout/Sidebar/TopBar/Card/Button/Input/Empty/Loading/GlobalModal`
  4) 逐业务页面 + 子组件（按 `chat→coding→quiz→animation→storybook→learningPath/progress→dashboard→login` 顺序）
- 一次性输出全套亦可，但 token 量大、易遗漏，不推荐。

### 2. 代码规范强制要求
- ✅ 组件拆分复用、杜绝重复硬编码 className、统一 Tailwind 设计令牌（`rounded-lg`/`shadow-soft`/`text-ink`/`grade-*` 等）、关键逻辑加注释——全部强制执行。

### 3. 不合格重写红线
- 出现以下任意一条必须无偿重做：页面内 Emoji、卡片非 14px 圆角、无统一柔和阴影、元素间距混乱、业务功能丢失、TS 类型报错、混用多套风格图标。

---

## 附：重写前务必保留的"不可动"清单（契约锚点）
1. `src/api/*` —— 全部接口路径/入参/返回类型（第一节表格）
2. `src/types/index.ts` 的 `GradeLevel` 四枚举 + `LoginResponse/User` 结构
3. SSE 协议：`POST /chat/send/stream` + `data:` 行 + `[DONE]` 终止
4. `src/context/AuthContext.tsx` 的 `useAuth` 接口签名（login/register/updateProfile/logout）
5. `src/utils/storage.ts` 的 localStorage 键名（`k12_ai_token` / `k12_ai_user`）
6. `src/mock/index.ts` 的 DEV-only mock 路由（保证无后端可预览）
7. `vite.config.ts` 的 `/api`、`/ws` 代理与 `manualChunks`
