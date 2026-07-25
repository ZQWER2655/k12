/**
 * 学习路径页
 * - KnowledgeGraph 知识图谱，三色状态节点（锁定灰 / 进行中 学段色 / 完成绿）
 * - statusMap 由 learningApi.getLearningPath 的 PathNode.status 派生，不改底层 types
 * - 绑定学习进度接口，展示总体进度与知识点列表
 * - 仅用设计令牌、lucide 线性图标、framer-motion 动画
 */
import React, { useState, useEffect, useMemo } from 'react'
import { Compass, CheckCircle2, Circle, Lock, Map } from 'lucide-react'
import type { KnowledgeGraphData, PathNode } from '@/types/api'
import type { KnowledgeNodeStatus } from '@/components/progress/KnowledgeGraph'
import { knowledgeApi } from '@/api/knowledge'
import { learningApi } from '@/api/learning'
import PageContainer from '@/components/PageContainer'
import PageHeader from '@/components/PageHeader'
import SectionCard from '@/components/SectionCard'
import KnowledgeGraph from '@/components/progress/KnowledgeGraph'
import ProgressRing from '@/components/ProgressRing'
import Badge from '@/components/Badge'
import { useToast } from '@/components/Toast'
import { cn } from '@/lib/cn'

function normalizeStatus(status: string): KnowledgeNodeStatus {
  const s = status.toLowerCase()
  if (s === 'completed' || s === 'mastered' || s === 'done') return 'completed'
  if (s === 'in_progress' || s === 'available' || s === 'current' || s === 'unlocked') return 'in_progress'
  return 'locked'
}

const STATUS_BADGE: Record<KnowledgeNodeStatus, { tone: 'default' | 'grade' | 'success'; label: string }> = {
  locked: { tone: 'default', label: '未解锁' },
  in_progress: { tone: 'grade', label: '进行中' },
  completed: { tone: 'success', label: '已完成' },
}

export default function LearningPath() {
  const toast = useToast()
  const [graph, setGraph] = useState<KnowledgeGraphData | null>(null)
  const [path, setPath] = useState<PathNode[] | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    setLoading(true)
    Promise.all([knowledgeApi.getKnowledgeGraph(), learningApi.getLearningPath()])
      .then(([g, lp]) => {
        if (!alive) return
        setGraph(g.data)
        setPath(lp.data.path)
      })
      .catch(() => {
        if (alive) {
          setGraph(null)
          setPath(null)
          toast.warning('学习路径加载失败', '知识图谱暂不可用，请稍后重试')
        }
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [])

  const statusMap = useMemo<Record<string, KnowledgeNodeStatus>>(() => {
    const map: Record<string, KnowledgeNodeStatus> = {}
    ;(path ?? []).forEach((p) => {
      map[p.id] = normalizeStatus(p.status)
    })
    return map
  }, [path])

  const completed = useMemo(
    () => (path ?? []).filter((p) => normalizeStatus(p.status) === 'completed').length,
    [path],
  )
  const total = path?.length ?? 0
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0

  const legend = [
    { icon: <Lock size={14} />, label: '未解锁', cls: 'text-ink-sub' },
    { icon: <Circle size={14} />, label: '进行中', cls: 'text-grade' },
    { icon: <CheckCircle2 size={14} />, label: '已完成', cls: 'text-emerald-500' },
  ]

  return (
    <PageContainer animate>
      <PageHeader icon={<Compass size={20} />} title="学习路径" subtitle="跟随学段图谱，逐步解锁知识点" />

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* 进度概览 */}
        <SectionCard title="总体进度" icon={<Map size={18} />}>
          <div className="flex items-center gap-4">
            <ProgressRing value={percentage}>
              <span className="text-24 font-bold text-ink">{percentage}%</span>
            </ProgressRing>
            <div className="flex flex-col gap-1">
              <span className="text-15 font-medium text-ink">已完成 {completed} / {total}</span>
              <span className="text-13 text-ink-sub">继续学习以点亮更多节点</span>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            {legend.map((l) => (
              <span key={l.label} className={cn('flex items-center gap-1.5 text-13', l.cls)}>
                {l.icon}
                {l.label}
              </span>
            ))}
          </div>
        </SectionCard>

        {/* 知识图谱 */}
        <SectionCard
          title="知识图谱"
          icon={<Compass size={18} />}
          className="lg:col-span-2"
          bodyClassName="flex items-center justify-center"
        >
          {loading ? (
            <div className="h-80 w-full animate-shimmer rounded-lg bg-gradient-to-r from-line via-surface to-line bg-[length:200%_100%]" />
          ) : graph ? (
            <KnowledgeGraph data={graph} statusMap={statusMap} className="w-full" />
          ) : (
            <p className="py-12 text-center text-13 text-ink-sub">暂无图谱数据</p>
          )}
        </SectionCard>
      </div>

      {/* 知识点列表 */}
      <SectionCard title="知识点" icon={<Map size={18} />} className="mt-section" bodyClassName="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {path && path.length > 0 ? (
          path.map((p) => {
            const status = normalizeStatus(p.status)
            const badge = STATUS_BADGE[status]
            return (
              <div
                key={p.id}
                className={cn(
                  'flex items-center justify-between gap-2 rounded-lg border border-line bg-white px-3 py-2.5',
                )}
              >
                <span className="min-w-0 flex-1 truncate text-15 text-ink">{p.title}</span>
                <Badge tone={badge.tone}>{badge.label}</Badge>
              </div>
            )
          })
        ) : (
          <p className="col-span-full py-6 text-center text-13 text-ink-sub">暂无知识点</p>
        )}
      </SectionCard>
    </PageContainer>
  )
}
