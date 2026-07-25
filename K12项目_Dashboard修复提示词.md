# Dashboard（学习主页）前端修复提示词

> 请将以下提示词完整发给AI开发者，要求修复Dashboard页面的所有问题。
> 项目路径：`C:\Users\Zhuan\Desktop\new\frontend`

---

## 一、任务概述

修复 **Dashboard（学习主页）** 页面的所有布局和样式问题。当前页面存在严重的布局偏移、内容缺失、视觉层次不清等问题，需要完全重构。

## 二、当前问题清单（基于实际截图分析）

### 2.1 布局问题（P0）

| 问题 | 严重度 | 描述 |
|------|--------|------|
| 功能卡片严重偏右 | P0 | 顶部6个功能卡片整体向右偏移，左侧留下约30%-40%的空白死区 |
| 统计卡片被截断 | P0 | 底部统计卡片第一个被容器边缘截断，仅显示「数」字，图标完全不可见 |
| 横幅右侧贴边 | P0 | 顶部紫色横幅的「开始学习」按钮紧贴视口边缘，右侧padding几乎为0 |
| 空状态高度错位 | P1 | 「暂无学习记录」与「每日挑战」高度不一致，右侧下方出现大量空白 |
| 侧边栏底部截断 | P1 | 左侧边栏最底部出现半个字符/图标的残影 |

### 2.2 视觉问题（P1）

| 问题 | 描述 |
|------|------|
| 描述文字对比度不足 | 卡片副标题（如「动手实践编程...」）颜色过浅，可读性差 |
| 顶部标题未水平居中 | Header中的「高中(10-12年级)」相对于主内容区明显偏左 |
| 卡片内间距不一致 | 6个功能卡片的图标、标题、描述垂直间距不统一 |
| 骨架屏与背景融合 | 「每日挑战」内的骨架线颜色与背景过于接近，用户难以感知加载状态 |
| 图标风格不统一 | 功能卡片使用圆角矩形底色+白色图标，统计卡片却使用无底色线条图标 |

### 2.3 功能/内容缺失（P1）

| 缺失内容 | 预期 | 现状 |
|----------|------|------|
| 欢迎横幅文案 | 左侧应包含欢迎语、用户昵称 | 完全空白，仅有背景色 |
| 每日挑战详情 | 应包含挑战题目、难度、奖励、参与按钮 | 仅有骨架线占位符 |
| 首个统计卡片 | 应显示图标+完整指标名+数字 | 仅余「数」字，图标缺失 |
| 空状态引导操作 | 应有「立即开始」等直达按钮 | 仅文字提示，无操作按钮 |
| 快捷操作/推荐课程 | 应展示「继续学习」或「推荐课程」列表 | 未出现 |

## 三、修复要求

### 3.1 布局架构修复（最重要）

**问题根因**：外层Layout使用了错误的flex/grid布局，导致内容区偏移。

**修复目标**：
```
┌─────────────────────────────────────────┐
│ TopBar (h-16, fixed, z-30)              │
├──────────┬──────────────────────────────┤
│ Sidebar  │ Content (p-6)               │
│ (w-64)   │                             │
│          │  ┌──────────────────────┐   │
│          │  │ 欢迎横幅 (p-8)       │   │
│          │  └──────────────────────┘   │
│          │  ┌────┬────┬────┬────┐   │
│          │  │ 功 │ 能 │ 卡 │ 片 │   │  (grid-cols-4)
│          │  └────┴────┴────┴────┘   │
│          │  ┌────────┐ ┌────────┐   │
│          │  │ 继续学习 │ │ 每日挑战│   │
│          │  └────────┘ └────────┘   │
│          │  ┌────┬────┬────┬────┐   │
│          │  │ 统 │ 计 │ 卡 │ 片 │   │  (grid-cols-4)
│          │  └────┴────┴────┴────┘   │
│          │                             │
└──────────┴─────────────────────────────┘
```

**具体要求**：
1. 确保 Content 区域是 `flex-1`，不使用固定 margin-left
2. 所有卡片必须完整显示，不被截断
3. 横幅右侧必须有至少 24px 的 padding-right

### 3.2 欢迎横幅修复

**当前问题**：左侧文案区域空白，仅有右侧按钮

**修复后效果**：
```
┌────────────────────────────────────────┐
│                                        │
│  你好，小明！🌟        [每日任务] [开始学习 →]  │
│  高中 (10-12年级)  上次讨论：什么是机器学习      │
│                                        │
└────────────────────────────────────────┘
```

**代码要求**：
```tsx
<div className="bg-gradient-to-r from-purple-600 to-indigo-600 rounded-xl p-8">
  <div className="flex items-center justify-between">
    <div>
      <h1 className="text-2xl font-bold text-white mb-2">
        你好，{nickname}！{emoji}
      </h1>
      <p className="text-purple-100">
        {gradeInfo.label} · 上次讨论：{recentConversation.title}
      </p>
    </div>
    <div className="flex items-center gap-3">
      <button className="px-4 py-2 bg-white/20 text-white rounded-lg hover:bg-white/30">
        <Zap className="w-4 h-4" /> 每日任务
      </button>
      <button className="px-4 py-2 bg-white text-purple-600 rounded-lg hover:bg-purple-50">
        <BookOpen className="w-4 h-4" /> 开始学习 <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  </div>
</div>
```

### 3.3 功能卡片修复（6宫格）

**当前问题**：卡片偏右、无悬浮效果、图标风格不统一

**修复后效果**：
```
┌──────────┬──────────┬──────────┐
│   🤖     │   💻     │   📚     │
│ 智能问答  │ 编程练习  │ AI故事书 │
│ 遇到问题  │ 动手实践  │ 趣味故事 │
│ 随时问    │ 提升能力  │ 学知识  │
├──────────┼──────────┼──────────┤
│   🎬     │   🏆     │   📊     │
│ 动画演示  │ 趣味测试  │ 学习进度 │
│ 可视化   │ 边学边测  │ 追踪轨迹 │
│ 算法原理  │ 巩固知识  │ 见证成长 │
└──────────┴──────────┴──────────┘
```

**代码要求**：
```tsx
<div className="grid grid-cols-3 gap-4">
  {features.map((feature) => (
    <Link to={feature.path} key={feature.path}>
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 text-center
        hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer">
        <div className={`w-12 h-12 ${feature.color} rounded-xl flex items-center justify-center mx-auto mb-3`}>
          <feature.icon className="w-6 h-6 text-white" />
        </div>
        <h3 className="font-medium text-gray-900 mb-1">{feature.title}</h3>
        <p className="text-sm text-gray-500">{feature.description}</p>
      </div>
    </Link>
  ))}
</div>
```

**关键要求**：
- 使用 `grid-cols-3` 不是 `grid-cols-4`
- 每个卡片必须有 `hover:shadow-md hover:-translate-y-0.5` 悬浮效果
- 图标必须是圆角矩形底色 + 白色图标，风格统一
- 卡片内边距 `p-6`（24px），不能小于此值

### 3.4 继续学习 & 每日挑战修复

**当前问题**：「每日挑战」只有骨架线，「继续学习」空状态无操作按钮

**修复后效果**：
```
┌──────────────┐ ┌──────────────┐
│ ⏰ 继续学习   │ │ 🏆 每日挑战   │
│              │ │              │
│ 暂无学习记录  │ │ 完成今日学习  │
│ 开始你的第一  │ │ 任务，赢取    │
│ 次学习吧      │ │ 50积分奖励！  │
│              │ │              │
│ [开始学习]   │ │ [开始挑战 →] │
└──────────────┘ └──────────────┘
```

**代码要求**：
```tsx
// 继续学习 - 空状态
<EmptyState
  icon={MessageSquare}
  title="暂无学习记录"
  description="开始你的第一次学习吧"
  action={<Button onClick={() => navigate('/chat')}>开始学习</Button>}
/>

// 每日挑战 - 加载失败时显示空状态而非骨架屏
{dailyChallenge ? (
  <div className="bg-gradient-to-r from-yellow-50 to-orange-50 rounded-lg p-4">
    <div className="flex items-center justify-between mb-2">
      <h4 className="font-medium text-gray-900">{dailyChallenge.title}</h4>
      <span className="text-xs font-medium px-2 py-1 rounded-full bg-yellow-200 text-yellow-700">
        +{dailyChallenge.reward} 分
      </span>
    </div>
    <p className="text-sm text-gray-500 mb-3">{dailyChallenge.description}</p>
    <Link to="/quiz" className="inline-flex items-center text-sm font-medium text-purple-600 hover:text-purple-700">
      开始挑战 <ArrowRight className="w-4 h-4 ml-1" />
    </Link>
  </div>
) : (
  <EmptyState
    icon={Trophy}
    title="暂无挑战"
    description="每日挑战加载失败"
    action={<Button onClick={refetch}>重新加载</Button>}
  />
)}
```

### 3.5 统计卡片修复（4列）

**当前问题**：第一个卡片被截断、图标缺失、风格不统一

**修复后效果**：
```
┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐
│  📈  │ │  💬  │ │  ⭐  │ │  ⚡  │
│  12  │ │  48  │ │  256 │ │  3   │
│ 学习天数│ │ 问答次数│ │ 累计积分│ │ 连续天数│
└──────┘ └──────┘ └──────┘ └──────┘
```

**代码要求**：
```tsx
<div className="grid grid-cols-4 gap-4">
  {stats.map((stat) => (
    <div key={stat.label} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 text-center">
      <div className={`w-10 h-10 ${stat.bgColor} rounded-lg flex items-center justify-center mx-auto mb-3`}>
        <stat.icon className={`w-5 h-5 ${stat.color}`} />
      </div>
      <p className="text-2xl font-bold text-gray-900 mb-1">{stat.value}</p>
      <p className="text-xs text-gray-500">{stat.label}</p>
    </div>
  ))}
</div>
```

**关键要求**：
- 使用 `grid-cols-4`（大屏幕）/ `grid-cols-2`（小屏幕）
- 每个卡片必须有图标（圆角矩形底色 + 彩色图标）
- 数字必须完整显示，不能被截断
- 标签文字颜色使用 `text-gray-500` 不是 `text-gray-400`

### 3.6 文字对比度修复

**所有描述文字必须使用以下颜色标准**：

| 元素 | 颜色 | Tailwind |
|------|------|----------|
| 卡片标题 | #1A1A2E | text-gray-900 |
| 卡片描述 | #4A5568 | text-gray-600 |
| 辅助文字 | #6B7280 | text-gray-500 |
| 禁用/提示 | #9CA3AF | text-gray-400 |

**禁止**使用 `text-gray-300` 或更浅的颜色作为正文。

## 四、需要修改的文件

| 文件路径 | 修改内容 |
|---------|----------|
| `src/pages/Dashboard.tsx` | 主要修复文件，重构所有模块 |
| `src/components/common/BaseCard.tsx` | 增强卡片样式（阴影、圆角、悬浮效果） |
| `src/components/common/EmptyState.tsx` | 添加action按钮支持 |
| `src/components/common/LoadingSkeleton.tsx` | 增强骨架屏动画和对比度 |
| `src/components/common/Layout.tsx` | 修复Content区域布局 |
| `src/components/common/Sidebar.tsx` | 修复底部截断问题 |

## 五、验收标准

修复完成后，Dashboard 页面必须满足：

1. ✅ 所有卡片完整显示，不被截断
2. ✅ 欢迎横幅左侧显示欢迎语和用户信息
3. ✅ 6个功能卡片排列整齐，有悬浮效果
4. ✅ 继续学习和每日挑战高度一致，内容完整
5. ✅ 4个统计卡片全部显示，包含图标和数字
6. ✅ 所有文字清晰可读，对比度达标
7. ✅ 布局在 1280px+ 屏幕下正常显示
8. ✅ 空状态有操作按钮，不中断用户路径

## 六、参考截图

基于实际截图，当前最严重的问题是：
1. 左侧 30% 空白（布局偏移）
2. 统计卡片截断（overflow 问题）
3. 欢迎横幅文案缺失（可能是 flex 布局问题）

请优先修复这三个问题，然后再优化细节。

---

> 请 AI 开发者按照以上要求修复 Dashboard 页面，修复后请提供修改后的完整代码。
