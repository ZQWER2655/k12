/**
 * 学习报告页
 * - RadarChart 能力雷达（topic_progress）、TrendChart 学习时长折线（trend_data）
 * - AchievementBadges 成就徽章、LearningReport 周/月报、RecommendationCard 个性化推荐
 * - 调用 learningApi.getReport(周期) / getPersonalizedRecommendations
 * - 仅用设计令牌、lucide 线性图标、framer-motion 动画
 */
import React, { useState, useEffect, useMemo } from 'react'
import { BarChart3, Radar as RadarIcon, TrendingUp, Award, Sparkles } from 'lucide-react'
import type { ReportData, Recommendations, RecommendationItem } from '@/types/api'
import type { Achievement } from '@/components/progress/AchievementBadges'
import { learningApi } from '@/api/learning'
import PageContainer from '@/components/PageContainer'
import PageHeader from '@/components/PageHeader'
import SectionCard from '@/components/SectionCard'
import Tabs from '@/components/Tabs'
import Loading from '@/components/Loading'
import AchievementBadges from '@/components/progress/AchievementBadges'
import LearningReport from '@/components/progress/LearningReport'
import RecommendationCard from '@/components/progress/RecommendationCard'

// recharts 图表按需懒加载：进入学习报告页才加载，离开页面随组件卸载释放实例
const RadarChart = React.lazy(() => import('@/components/progress/RadarChart'))
const TrendChart = React.lazy(() => import('@/components/progress/TrendChart'))
type RadarDatum = { label: string; value: number }
type TrendDatum = { date: string; count: number; duration: number; avg_score: number }

type Period = 'week' | 'month'

export default function Progress() {
  const [period, setPeriod] = useState<Period>('week')
  const [report, setReport] = useState<ReportData | null>(null)
  const [recs, setRecs] = useState<Recommendations | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    setLoading(true)
    Promise.all([learningApi.getReport(period), learningApi.getPersonalizedRecommendations()])
      .then(([r, rec]) => {
        if (!alive) return
        setReport(r.data)
        setRecs(rec.data)
      })
      .catch(() => {
        if (alive) {
          setReport(null)
          setRecs(null)
        }
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [period])

  const radarData: RadarDatum[] = useMemo(
    () => (report?.topic_progress ?? []).map((t) => ({ label: t.topic, value: t.value })),
    [report],
  )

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

  const achievements: Achievement[] = useMemo(
    () =>
      (report?.achievements ?? []).map((a) => ({
        id: a.id,
        name: a.name,
        description: a.description,
        icon: a.icon,
      })),
    [report],
  )

  const recommendations: RecommendationItem[] = useMemo(() => {
    if (!recs) return []
    return [...recs.next, ...recs.review, ...recs.challenge].slice(0, 6)
  }, [recs])

  return (
    <PageContainer animate>
      <PageHeader
        icon={<BarChart3 size={20} />}
        title="学习报告"
        subtitle="回顾你的学习历程，发现成长与方向"
        action={
          <Tabs
            items={[
              { key: 'week', label: '周报' },
              { key: 'month', label: '月报' },
            ]}
            activeKey={period}
            onChange={(k) => setPeriod(k as Period)}
          />
        }
      />

      <div
        className="mt-6"
        role="tabpanel"
        id={period}
        aria-labelledby={`tab-${period}`}
      >
        {report ? (
          <LearningReport report={report} />
        ) : (
          <div className="h-32 animate-shimmer rounded-lg bg-gradient-to-r from-line via-surface to-line bg-[length:200%_100%]" />
        )}
      </div>

      <div className="mt-section grid grid-cols-1 gap-4 lg:grid-cols-2">
        <SectionCard title="能力分布" icon={<RadarIcon size={18} />}>
          {radarData.length > 0 ? (
            <React.Suspense fallback={<div className="flex h-64 items-center justify-center"><Loading /></div>}>
              <RadarChart data={radarData} />
            </React.Suspense>
          ) : (
            <p className="py-10 text-center text-13 text-ink-sub">暂无能力数据</p>
          )}
        </SectionCard>

        <SectionCard title="学习趋势" icon={<TrendingUp size={18} />}>
          {trendData.length > 0 ? (
            <React.Suspense fallback={<div className="flex h-64 items-center justify-center"><Loading /></div>}>
              <TrendChart data={trendData} series="duration" />
            </React.Suspense>
          ) : (
            <p className="py-10 text-center text-13 text-ink-sub">暂无趋势数据</p>
          )}
        </SectionCard>
      </div>

      <SectionCard title="成就徽章" icon={<Award size={18} />} className="mt-section">
        <AchievementBadges achievements={achievements} />
      </SectionCard>

      <SectionCard title="个性化推荐" icon={<Sparkles size={18} />} className="mt-section" bodyClassName="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {recommendations.length > 0 ? (
          recommendations.map((item) => <RecommendationCard key={item.id} item={item} />)
        ) : (
          <p className="col-span-full py-6 text-center text-13 text-ink-sub">暂无推荐内容</p>
        )}
      </SectionCard>
    </PageContainer>
  )
}
