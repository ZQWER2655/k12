/**
 * 6 大 AI 智能体配置（面向编程/AI/IT 学习方向）
 * 总调度中枢 + 6 个专项独立智能体，各司其职、可联动协作
 */
import type { LucideIcon } from 'lucide-react'
import { Target, GraduationCap, Calendar, FolderOpen, Search, Trophy, Dumbbell } from 'lucide-react'

export interface AIAgent {
  id: string
  name: string
  icon: LucideIcon
  shortDesc: string
  desc: string
  capabilities: string[]
  suggestions: string[]
  gradient: string
}

export const AI_AGENTS: AIAgent[] = [
  {
    id: 'dispatcher',
    name: '总调度中枢',
    icon: Target,
    shortDesc: '不知道找谁？我来帮你指路',
    desc: '统一入口，根据你的需求智能推荐最合适的智能体',
    capabilities: ['需求理解', '智能体推荐', '功能引导'],
    suggestions: ['我该怎么开始学编程？', '帮我制定一个学习计划', '我有一段代码想让你看看'],
    gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  },
  {
    id: 'programming_teacher',
    name: '编程授课导师',
    icon: GraduationCap,
    shortDesc: '一对一讲知识点，替代补课老师',
    desc: '分科专业授课，讲知识点、公式推导、代码拆解，零基础也能听懂',
    capabilities: ['知识点精讲', '分层教学', '实时答疑', '代码纠错', '单元复习'],
    suggestions: ['讲解一下 Python 的列表和字典', '什么是递归？给个例子', 'for 循环和 while 循环有什么区别？'],
    gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
  },
  {
    id: 'study_planner',
    name: '学习规划师',
    icon: Calendar,
    shortDesc: '量身定制学习方案，解决拖延',
    desc: '学情诊断、分周期计划、动态调整，把大目标拆解为可执行小目标',
    capabilities: ['学情诊断', '每日/周计划', '目标拆解', '动态调整', '资源推荐'],
    suggestions: ['帮我制定一周的 Python 学习计划', '我每天只有1小时，怎么安排？', '怎样在3个月内学会做AI项目？'],
    gradient: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
  },
  {
    id: 'material_manager',
    name: '学习资料管家',
    icon: FolderOpen,
    shortDesc: '整理、归类、检索所有学习素材',
    desc: '资料自动分类、文档处理、思维导图生成、错题本整理',
    capabilities: ['资料分类', '笔记提炼', '思维导图', '智能检索', '错题整理'],
    suggestions: ['帮我整理一下 Python 基础知识的思维导图', '怎么组织我的代码笔记？', '把这段笔记提炼成背诵提纲'],
    gradient: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
  },
  {
    id: 'code_reviewer',
    name: '代码审查官',
    icon: Search,
    shortDesc: '审查代码质量，提出优化建议',
    desc: '检查命名规范、Bug 检测、性能优化、最佳实践、代码重构',
    capabilities: ['质量审查', 'Bug 检测', '性能优化', '最佳实践', '测试建议'],
    suggestions: ['帮我审查这段代码有什么问题', '这段代码怎么优化性能？', '检查一下我的函数命名规不规范'],
    gradient: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
  },
  {
    id: 'algorithm_coach',
    name: '算法竞赛教练',
    icon: Trophy,
    shortDesc: '培养算法思维，突破竞赛瓶颈',
    desc: '题目分析、解题策略、复杂度分析、竞赛技巧、专项训练',
    capabilities: ['题目分析', '解题策略', '复杂度分析', '竞赛技巧', '专项训练'],
    suggestions: ['讲解一下动态规划的思路', '这道题怎么从暴力解法优化？', '推荐一些入门的算法竞赛题'],
    gradient: 'linear-gradient(135deg, #f6d365 0%, #fda085 100%)',
  },
  {
    id: 'growth_mentor',
    name: '成长陪伴导师',
    icon: Dumbbell,
    shortDesc: '关注心态与习惯，陪你走过低谷',
    desc: '心态调节、学习习惯、动力激励、方法指导、成长复盘',
    capabilities: ['心态调节', '习惯养成', '动力激励', '方法指导', '成长复盘'],
    suggestions: ['最近学不进去怎么办？', 'bug 调了一下午没出来好挫败', '怎么坚持每天学习编程？'],
    gradient: 'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)',
  },
]

export function getAgentById(id: string): AIAgent {
  return AI_AGENTS.find((a) => a.id === id) ?? AI_AGENTS[0]
}
