/**
 * AI 学习中心（Hub 页）
 * 整合 6 大学习功能 + 入口卡片导航
 * 卡片点击跳转到对应功能页（保留原有路由）
 */
import React from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  MessageSquare,
  Code2,
  Trophy,
  GitBranch,
  BookOpen,
  BarChart3,
  BookMarked,
  type LucideIcon,
} from 'lucide-react'
import PageContainer from '@/components/PageContainer'
import PageHeader from '@/components/PageHeader'
import { cn } from '@/lib/cn'

interface LearnCard {
  path: string
  title: string
  desc: string
  icon: LucideIcon
  gradient: string
}

const LEARN_CARDS: LearnCard[] = [
  {
    path: '/chat',
    title: 'AI 对话',
    desc: '6 大智能体联动协作，编程答疑、学习规划、资料管理一站搞定',
    icon: MessageSquare,
    gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  },
  {
    path: '/coding',
    title: '编程学习',
    desc: '在线代码编辑器，支持 Python 实时运行、智能提示与自动判题',
    icon: Code2,
    gradient: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
  },
  {
    path: '/quiz',
    title: '闯关测验',
    desc: '游戏化答题闯关，按知识点分层挑战，赢取星星与积分',
    icon: Trophy,
    gradient: 'linear-gradient(135deg, #f6d365 0%, #fda085 100%)',
  },
  {
    path: '/animation',
    title: '算法动画',
    desc: '排序、搜索等经典算法可视化演示，看懂算法每一步',
    icon: GitBranch,
    gradient: 'linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%)',
  },
  {
    path: '/storybook',
    title: 'AI 绘本',
    desc: 'AI 自动生成互动绘本，支持语音朗读，寓教于乐',
    icon: BookOpen,
    gradient: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
  },
  {
    path: '/materials',
    title: '教学资源',
    desc: '按学段推荐视频、课件与文档，多模态学习材料一站获取',
    icon: BookMarked,
    gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
  },
  {
    path: '/progress',
    title: '学习报告',
    desc: '学习数据可视化分析，掌握成长趋势与薄弱环节',
    icon: BarChart3,
    gradient: 'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)',
  },
]

export default function LearnHub() {
  return (
    <PageContainer animate>
      <PageHeader
        icon={<Code2 size={20} />}
        title="AI 学习中心"
        subtitle="多模态学习模块，覆盖编程实践、智能答疑、教学资源与成长追踪"
      />

      <div className="mt-section grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {LEARN_CARDS.map((card, i) => {
          const Icon = card.icon
          return (
            <motion.div
              key={card.path}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: i * 0.06 }}
            >
              <Link
                to={card.path}
                className="group block overflow-hidden rounded-xl border border-line bg-white shadow-soft transition-all duration-200 hover:-translate-y-1 hover:shadow-hover"
              >
                {/* 顶部渐变条 */}
                <div className="h-2" style={{ background: card.gradient }} />
                <div className="p-5">
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-xl text-white"
                    style={{ background: card.gradient }}
                  >
                    <Icon size={24} />
                  </div>
                  <h3 className="mt-4 text-17 font-semibold text-ink">{card.title}</h3>
                  <p className="mt-1.5 line-clamp-2 text-14 text-ink-sub">{card.desc}</p>
                  <div className="mt-4 flex items-center gap-1 text-14 font-medium text-grade opacity-0 transition-opacity group-hover:opacity-100">
                    开始学习
                  </div>
                </div>
              </Link>
            </motion.div>
          )
        })}
      </div>
    </PageContainer>
  )
}
