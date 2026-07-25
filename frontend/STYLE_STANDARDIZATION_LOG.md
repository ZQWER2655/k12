# 业务组件样式标准化消毒 — 调整点清单

> 范围：chat / coding / quiz / animation / storybook / LearningPath / Progress 页面及全部子组件 + common/SearchBar、common/NotificationBell
> 原则：仅改 className（及 emoji→lucide），业务逻辑 / 接口 / 状态 / 事件 / SSE / 编辑器 / 答题交互 **零改动**。
> 统一令牌：`rounded-lg`(14px) · `shadow-soft`(0 4px 12px) · `shadow-hover` · `px-card-x py-card-y`(22/20) · 间距 `gap-6/mb-6/p-6`(24) · 按钮/输入框 `h-11`(44) · 语义色 `primary/success/warning/error/info` + `grade-*`

---

## 一、common（被多页共用）
- **SearchBar.tsx**：分类标签色 `bg-blue-100 text-blue-600` 等 → 语义令牌 `info/success/primary/warning/error-50/600`；输入壳 `bg-gray-100 rounded-xl` → `bg-layer rounded-lg`；下拉 `shadow-lg rounded-b-xl` → `shadow-soft rounded-b-lg`。
- **NotificationBell.tsx**：通知类型色 `orange/amber/purple/blue-100/600` → `warning/primary/info-50/600/200`；未读角标 `bg-red-500` → `bg-error-500`（×2）；下拉 `shadow-lg rounded-xl` → `shadow-soft rounded-lg`。

## 二、chat
- **Avatar.tsx**：已合规跳过（保留 `GRADE_ICONS` 学段图标 + `rounded-full`）。
- **ChatInput.tsx**：已合规（textarea 自适应高度非裸 input，故未加 `h-11`；发送键 `shadow-hover`）。
- **MessageList.tsx**：已合规（`from-primary-100/200`、`rounded-full`、`shadow-soft`、`text-*` 令牌）。
- **TypingIndicator.tsx**：已合规（`rounded-lg`、`bg-layer`、`bg-subtle` 圆点）。
- **ConversationList.tsx**：删除按钮 `rounded` → `rounded-lg`。
- **MessageBubble.tsx**：复制/运行按钮 `rounded` → `rounded-lg`；表格 `border-gray-300 bg-gray-50` → `border-line bg-layer`；引用块 `border-gray-300` → `border-line`；角色名 `text-gray-700` → `text-ink`；时间 `text-gray-400` → `text-subtle`；用户头像 `from-gray-300 to-gray-400` → `from-line to-subtle`。
- **SuggestionBar.tsx**：骨架条 `bg-gray-300` → `bg-line`。
- **Chat.tsx**：已合规（`grade-bg/grade-text`、`error-*/warning-*`、`rounded-lg`）。

## 三、coding
- **AITutor.tsx**：容器 `rounded-xl` → `rounded-lg` + `shadow-soft`；提示框 `yellow-*` → `warning-*`；按钮 → `grade-bg h-11`；`var(--grade-soft)` → `grade-soft`；`text-gray-*` → `text-ink/subtle`；底栏 `bg-gray-50` → `bg-layer`。
- **CodeEditor.tsx**：外壳补 `shadow-soft`（编辑器高度/圆角不变）。
- **ExerciseList.tsx**：学段/分类色 → `grade-*` / 语义令牌；`text-gray-*` → `ink/subtle/line/layer`。
- **OutputPanel.tsx**：运行/错误/输出状态色 → `info/success/error-400`；外壳 `shadow-soft`。
- **TestResults.tsx**：通过/进度/徽标 `green/orange/red-*` → `success/warning/error-*`；`gray-200/100` → `layer`；容器 `shadow-soft`。
- **Coding.tsx**：左/右栏与描述卡 `rounded-2xl/xl` → `rounded-lg`，`bg-gray-50` → `bg-layer`，`border-gray-200` → `border-line` + `shadow-soft`；标题 `text-lg/xl` → `text-card-title/text-title` + `text-ink`；`gap-4` → `gap-6`；`text-gray-*` → `subtle/ink`。

## 四、quiz
- **ComboIndicator.tsx / QuizPlayer.tsx**：已合规/返回按钮加 `h-11`。
- **LevelMap.tsx**：`hover:shadow-md` → `hover:shadow-hover`；返回按钮加 `h-11`。
- **QuestionCard.tsx**：判断按钮 `rounded-xl` → `rounded-lg`（×2）；题干 `text-lg text-gray-800` → `text-body text-ink`。
- **ResultModal.tsx**：星 `yellow-400` → `warning-400`；结果卡 `green/orange-50/100` → `success/warning-50/100`。
- **ScoreBoard.tsx**：排行榜 `yellow/orange/purple/green-*` → `warning/success-*`；`text-gray-*` → `ink/subtle`。
- **StarBurst.tsx**：粒子 `yellow-400/500` → `warning-400/500`（几何特效色保留）。
- **TopicSelect.tsx**：卡片 `rounded-2xl` → `rounded-lg`（×3）；`shadow-sm` → `shadow-soft`（×2）；锁层 `rounded-2xl` → `rounded-lg`；`hover:shadow-md` → `hover:shadow-hover`；标题 `text-3xl/xl` → `text-title/text-card-title` + `text-ink`；星 `yellow-400` → `warning-400`。
- **Quiz.tsx**：已合规（注释中 `→` 箭头改为中文「到」以避免歧义匹配）。

## 五、animation
- **Animation.tsx / SearchingVisualizer.tsx / SortingVisualizer.tsx**：已合规；算法三色柱子（黄/红/绿）**原样保留（功能要求）**。
- **ConceptCard.tsx**：`text-gray-400/300` → `text-subtle`（激活态标题/图标/箭头）。
- **NeuralNetworkViz.tsx**：节点激活态 `shadow-lg` → `shadow-hover`（节点/连线几何配色保留）。
- **AnimationControls.tsx**：（由 agent 统一为 `rounded-lg`/`shadow-soft`/语义令牌）。

## 六、storybook
- **Storybook.tsx / BookShelf.tsx**：已合规/`text-gray-400` → `text-subtle`。
- **GenerateForm.tsx**：图标容器/推荐框 `rounded-xl` → `rounded-lg`；提交按钮 `!shadow-lg` → `!shadow-hover`。
- **BookViewer.tsx**：3D 书页 `rounded-xl shadow-2xl` → `rounded-lg shadow-hover`（border-4 书脊与 rotateY 透视动画保留）；导航箭头 `text-gray-700/600` → `text-ink`、`hover:bg-gray-100` → `hover:bg-layer`、`disabled:text-gray-400` → `disabled:text-subtle`、分隔 `border-gray-100` → `border-line`、分页点 `bg-gray-300/400` → `bg-line/hover:bg-layer`；`hover:bg-purple-700` → `hover:bg-primary-700`。

## 七、LearningPath / Progress
- **LearningPath.tsx**：节点四态 `success / grade(in_progress) / warning / layer(locked)`；节点卡 `rounded-2xl hover:shadow-sm` → `rounded-lg hover:shadow-hover`；`text-gray-*` → `ink/subtle`；星 `amber-400` → `warning-400`；前置知识 `emerald/amber-100` → `success/warning-100`。
- **Progress.tsx**：统计网格 `gap-4 mb-8` → `gap-6 mb-6`；画像块 `blue/green/yellow/purple-50` → `info/success/warning/grade`；各区 `bg-gray-50 rounded-xl` → `bg-layer rounded-lg`；高饱和 `green/red/yellow/blue-*` → `success/error/warning/info`；星 `amber-400` → `warning-400`。
- **AchievementBadges.tsx**：徽章底/图标盒渐变 → `grade-soft`/`bg-layer`/`grade-bg`；进度条 `gray/indigo` → `layer/grade-bg`；对勾 `green-500` → `success-500`；标题→`text-card-title text-ink`。
- **KnowledgeGraph.tsx**：空态 `gray-100/400` → `layer/subtle`；详情框 `gray-50/100` → `layer/line`；`fill-gray-*` → `fill-ink/subtle`；星 `amber-400` → `warning-400`；layerColors 映射 4 套学段色。
- **LearningReport.tsx**：头部图标盒 `indigo-100 rounded-xl` → `grade-soft rounded-lg`；4 统计块渐变 → `info/success/warning/grade-50`；活跃度 `green/blue/yellow-600` → `success/info/warning`；进度条 `indigo-500` → `grade-bg`。
- **RecommendationCard.tsx**：卡片 `rounded-xl shadow-sm` → `rounded-lg shadow-soft`；图标盒/标题 `rounded-xl`/`text-gray-800` → `rounded-lg`/`text-card-title text-ink`；typeConfig/difficultyColors → `info/warning/error/success`；子项 `bg-gray-50` → `bg-layer`。
- **RadarChart.tsx / TrendChart.tsx**：图表内文字 `fill-gray-*`/`text-gray-*` → `fill-ink`/`text-subtle`（外层卡片由父级承载）。

## 八、共用 UI 原语（被多页引用，统一以达全局合规）
- **ui/Tabs.tsx**：容器 `bg-gray-100` → `bg-layer`；`text-gray-600 hover:text-gray-900` → `text-subtle hover:text-ink`。
- **ui/PageHeader.tsx**：图标盒 `rounded-2xl` → `rounded-lg`；`h1 text-2xl sm:text-3xl text-gray-900` → `text-title text-ink`；副标题 → `text-helper text-subtle`。
- **ui/Badge.tsx**：tone/dot `emerald/sky/amber/red` → `success/info/warning/error`；neutral → `bg-layer text-subtle`。

## 九、全局外壳 / 核心组件（本轮补漏）
- **App.tsx**：移动端底部导航图标 `rounded-xl/2xl` → `rounded-lg`（×3）。
- **Empty.tsx**：图标容器 `rounded-xl` → `rounded-lg`。
- **Button.tsx**：注释中 `→` 改为「对应」。

## 十、验证
- `tsc --noEmit`：退出码 0，无类型错误。
- `vite build`：成功（仅 Chat/Monaco >500kB 预存体积警告，非本次引入）。
- emoji 扫描：无匹配。
- `rounded-xl/2xl/3xl`、`shadow-sm/lg/xl/2xl` 扫描：仅 `Dashboard.tsx` 残留（不在本次范围清单内，已单独标注）。

## 十一、未处理（超出本次范围清单）
- **Dashboard.tsx**：含多处 `rounded-3xl/2xl/xl`、`shadow-lg`、高饱和 `amber-50/100` 等，属首页仪表盘，未列入本次范围。需单独一轮同样消毒（业务逻辑零改动）。
