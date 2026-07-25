/**
 * 首页仪表盘
 * - 学段主题欢迎横幅（PageHeader + 学段图标 + 问候语）
 * - 6 个统一功能快捷卡片（Card + 图标 + 跳转）
 * - 继续学习模块（推荐）、今日挑战卡片
 * - recharts 迷你趋势图；StatCard 展示核心指标
 * - 仅用设计令牌、lucide 线性图标、framer-motion 动画
 */
import React, { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  MessageSquare,
  Code2,
  Trophy,
  GitBranch,
  BookOpen,
  BarChart3,
  Compass,
  Flame,
  Target,
  Star,
  Sparkles,
  type LucideIcon,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useGradeConfig } from '@/hooks/useGradeConfig'
import type { GradeLevel } from '@/types'
import type { ProgressData, ReportData, Recommendations } from '@/types/api'
import { learningApi } from '@/api/learning'
import PageContainer from '@/components/PageContainer'
import PageHeader from '@/components/PageHeader'
import SectionCard from '@/components/SectionCard'
import StatCard from '@/components/StatCard'
import Badge from '@/components/Badge'
import RecommendationCard from '@/components/progress/RecommendationCard'
import TrendChart from '@/components/progress/TrendChart'
import type { TrendDatum } from '@/components/progress/TrendChart'
import { cn } from '@/lib/cn'

interface QuickLink {
  path: string
  label: string
  desc: string
  icon: LucideIcon
}

const QUICK_LINKS: QuickLink[] = [
  { path: '/chat', label: 'AI 对话', desc: '提问 · 探索', icon: MessageSquare },
  { path: '/coding', label: '编程练习', desc: '代码 · 运行', icon: Code2 },
  { path: '/quiz', label: '闯关测验', desc: '答题 · 星级', icon: Trophy },
  { path: '/animation', label: '算法动画', desc: '可视化', icon: GitBranch },
  { path: '/storybook', label: 'AI 绘本', desc: '阅读 · 朗读', icon: BookOpen },
  { path: '/progress', label: '学习报告', desc: '数据 · 成就', icon: BarChart3 },
]

export default function Dashboard() {
  const { user } = useAuth()
  const { getGradeInfo, getGreeting } = useGradeConfig()
  const grade = (user?.grade_level ?? 'primary_low') as GradeLevel
  const gradeInfo = getGradeInfo(grade)

  const [progress, setProgress] = useState<ProgressData | null>(null)
  const [report, setReport] = useState<ReportData | null>(null)
  const [recs, setRecs] = useState<Recommendations | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    setLoading(true)
    Promise.all([
      learningApi.getProgress(),
      learningApi.getReport('week'),
      learningApi.getPersonalizedRecommendations(),
    ])
      .then(([p, r, rec]) => {
        if (!alive) return
        setProgress(p.data)
        setReport(r.data)
        setRecs(rec.data)
      })
      .catch(() => {
        // 接口失败时保留空态，不阻塞页面渲染
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [])

  const trendData: TrendDatum[] = useMemo(
    () =>
      (report?.trend_data ?? []).map((t) => ({
        date: t.date,
        count: t.count,
        duration: t.duration,
        avg_score: t.avg_score,
      })),
    [report],
  )

  const nextItems = recs?.next ?? []
  const challengeItem = recs?.challenge?.[0] ?? null

  return (
    <PageContainer>
      <PageHeader
        icon={<gradeInfo.icon size={20} />}
        title={`${user?.nickname ?? '同学'}，你好`}
        subtitle={getGreeting(grade)}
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
          icon={<Sparkles size={18} />}
          trend={report ? `记录 ${report.period_records} 条` : undefined}
        />
        <StatCard
          label="本周时长"
          value={report ? `${report.period_duration} 分` : '—'}
          icon={<Compass size={18} />}
        />
      </div>

      {/* 功能快捷卡片 */}
      <div className="mt-section grid grid-cols-2 gap-3 sm:grid-cols-3">
        {QUICK_LINKS.map((link, i) => {
          const Icon = link.icon
          return (
            <motion.div
              key={link.path}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: i * 0.04 }}
            >
              <Link
                to={link.path}
                className="card-base flex items-center gap-3 transition-all duration-200 hover:shadow-hover"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-grade-soft text-grade">
                  <Icon size={20} />
                </span>
                <div className="min-w-0">
                  <div className="text-15 font-semibold text-ink">{link.label}</div>
                  <div className="truncate text-13 text-ink-sub">{link.desc}</div>
                </div>
              </Link>
            </motion.div>
          )
        })}
      </div>

      {/* 继续学习 + 今日挑战 */}
      <div className="mt-section grid grid-cols-1 gap-3 lg:grid-cols-3">
        <SectionCard
          title="继续学习"
          icon={<BookOpen size={18} />}
          className="lg:col-span-2"
          bodyClassName="grid grid-cols-1 gap-3 sm:grid-cols-2"
        >
          {loading ? (
            <div className="col-span-full h-24 animate-shimmer rounded-lg bg-gradient-to-r from-line via-surface to-line bg-[length:200%_100%]" />
          ) : nextItems.length > 0 ? (
            nextItems.slice(0, 4).map((item) => (
              <RecommendationCard key={item.id} item={item} />
            ))
          ) : (
            <p className="col-span-full py-6 text-center text-13 text-ink-sub">
              暂无推荐，去探索更多内容吧
            </p>
          )}
        </SectionCard>

        <SectionCard title="今日挑战" icon={<Flame size={18} />}>
          {challengeItem ? (
            <div className="flex flex-col gap-3">
              <Badge tone="grade">挑战</Badge>
              <p className="text-15 font-semibold text-ink">{challengeItem.title}</p>
              {challengeItem.description && (
                <p className="text-13 text-ink-sub">{challengeItem.description}</p>
              )}
              <Link
                to="/quiz"
                className="flex items-center justify-center gap-1 rounded-lg bg-primary py-2.5 text-15 font-medium text-white transition-colors hover:shadow-hover"
              >
                发起挑战
                <Flame size={16} />
              </Link>
            </div>
          ) : (
            <p className="py-6 text-center text-13 text-ink-sub">今日挑战即将上线</p>
          )}
        </SectionCard>
      </div>

      {/* 本周学习趋势 */}
      <SectionCard
        title="本周学习趋势"
        icon={<BarChart3 size={18} />}
        className={cn('mt-section')}
      >
        {trendData.length > 0 ? (
          <TrendChart data={trendData} series="count" />
        ) : (
          <p className="py-6 text-center text-13 text-ink-sub">暂无趋势数据</p>
        )}
      </SectionCard>
    </PageContainer>
  )
}
