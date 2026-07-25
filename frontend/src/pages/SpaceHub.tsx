/**
 * 我的空间（Hub 页）
 * 个人学习数据中心：学习概览、错题本、学习记录、AI学习计划
 * 卡片导航到各子功能页
 */
import React, { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Target,
  Star,
  Clock,
  Flame,
  BookX,
  Notebook,
  CalendarClock,
  BarChart3,
  ChevronRight,
  type LucideIcon,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { learningApi } from '@/api/learning'
import PageContainer from '@/components/PageContainer'
import PageHeader from '@/components/PageHeader'
import SectionCard from '@/components/SectionCard'
import StatCard from '@/components/StatCard'
import type { ProgressData, ReportData } from '@/types/api'

interface SpaceCard {
  path: string
  title: string
  desc: string
  icon: LucideIcon
  gradient: string
}

const SPACE_CARDS: SpaceCard[] = [
  {
    path: '/space/error-book',
    title: '错题本',
    desc: '自动收录错题，按知识点分类，生成专项练习',
    icon: BookX,
    gradient: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
  },
  {
    path: '/space/records',
    title: '学习记录',
    desc: 'AI 问答、练习、错题记录，支持关键词检索',
    icon: Notebook,
    gradient: 'linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%)',
  },
  {
    path: '/space/plan',
    title: 'AI 学习计划',
    desc: '智能诊断学习短板，量身定制每日/每周计划',
    icon: CalendarClock,
    gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  },
  {
    path: '/progress',
    title: '学习报告',
    desc: '完整学习数据可视化，趋势分析与成长曲线',
    icon: BarChart3,
    gradient: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
  },
]

export default function SpaceHub() {
  const { user } = useAuth()
  const [progress, setProgress] = useState<ProgressData | null>(null)
  const [report, setReport] = useState<ReportData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    Promise.all([
      learningApi.getProgress().catch(() => null),
      learningApi.getReport('week').catch(() => null),
    ]).then(([p, r]) => {
      if (!alive) return
      if (p) setProgress(p.data)
      if (r) setReport(r.data)
      setLoading(false)
    })
    return () => {
      alive = false
    }
  }, [])

  // 累计陪伴天数
  const daysWithUs = useMemo(() => {
    if (!user?.created_at) return 1
    const diff = Date.now() - new Date(user.created_at).getTime()
    return Math.max(1, Math.floor(diff / 86400000))
  }, [user?.created_at])

  return (
    <PageContainer animate>
      <PageHeader
        icon={<Target size={20} />}
        title={`${user?.nickname ?? '同学'}的个人空间`}
        subtitle="你的学习数据中心，记录每一步成长"
      />

      {/* 核心指标 */}
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="完成知识点"
          value={progress ? `${progress.completed_count}/${progress.total_nodes}` : '—'}
          icon={<Target size={18} />}
          trend={progress ? `进度 ${progress.progress_percentage}%` : undefined}
          trendTone="up"
        />
        <StatCard
          label="累计星星"
          value={progress?.total_stars ?? '—'}
          icon={<Star size={18} />}
        />
        <StatCard
          label="本周学习天数"
          value={report?.total_learning_days ?? '—'}
          icon={<Flame size={18} />}
        />
        <StatCard
          label="陪伴天数"
          value={daysWithUs}
          icon={<Clock size={18} />}
          trend={`自 ${user?.created_at ? new Date(user.created_at).toLocaleDateString('zh-CN') : '—'}`}
          trendTone="up"
        />
      </div>

      {/* 功能卡片 */}
      <div className="mt-section grid grid-cols-1 gap-4 sm:grid-cols-2">
        {SPACE_CARDS.map((card, i) => {
          const Icon = card.icon
          return (
            <motion.div
              key={card.path}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: i * 0.06 }}
            >
              <Link
                to={card.path}
                className="group flex items-center gap-4 rounded-xl border border-line bg-white p-5 shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:shadow-hover"
              >
                <div
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl text-white"
                  style={{ background: card.gradient }}
                >
                  <Icon size={26} />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-16 font-semibold text-ink">{card.title}</h3>
                  <p className="mt-0.5 line-clamp-1 text-13 text-ink-sub">{card.desc}</p>
                </div>
                <ChevronRight size={20} className="text-ink-sub transition-transform group-hover:translate-x-1" />
              </Link>
            </motion.div>
          )
        })}
      </div>

      {/* 本周学习趋势 */}
      <SectionCard title="本周学习概览" icon={<BarChart3 size={18} />} className="mt-section">
        {loading ? (
          <div className="h-32 animate-shimmer rounded-lg bg-gradient-to-r from-line via-surface to-line bg-[length:200%_100%]" />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-lg bg-surface p-4 text-center">
              <p className="text-13 text-ink-sub">本周时长</p>
              <p className="mt-1 text-20 font-bold text-ink">{report?.period_duration ?? 0}<span className="text-13 font-normal text-ink-sub"> 分</span></p>
            </div>
            <div className="rounded-lg bg-surface p-4 text-center">
              <p className="text-13 text-ink-sub">学习记录</p>
              <p className="mt-1 text-20 font-bold text-ink">{report?.period_records ?? 0}<span className="text-13 font-normal text-ink-sub"> 条</span></p>
            </div>
            <div className="rounded-lg bg-surface p-4 text-center">
              <p className="text-13 text-ink-sub">平均得分</p>
              <p className="mt-1 text-20 font-bold text-ink">{report?.average_score?.toFixed(1) ?? '—'}</p>
            </div>
            <div className="rounded-lg bg-surface p-4 text-center">
              <p className="text-13 text-ink-sub">连续打卡</p>
              <p className="mt-1 text-20 font-bold text-ink">{user?.streak_days ?? 0}<span className="text-13 font-normal text-ink-sub"> 天</span></p>
            </div>
          </div>
        )}
      </SectionCard>
    </PageContainer>
  )
}
