/**
 * 测验主题选择（左侧栏）
 * - 已解锁主题可点击进入；锁定主题显示所需星数
 * - 选中项学段色浅底 + 主色边框；最佳星级用 StarRating
 * - 加载骨架用 shimmer
 */
import React from 'react'
import { motion } from 'framer-motion'
import { Lock, ChevronRight, Target } from 'lucide-react'
import type { QuizTopic } from '@/types/api'
import { cn } from '@/lib/cn'
import StarRating from '@/components/StarRating'

export interface TopicSelectProps {
  topics: QuizTopic[]
  userStars: number
  onSelect: (topicId: string) => void
  activeId?: string
  loading?: boolean
}

export default function TopicSelect({
  topics,
  userStars,
  onSelect,
  activeId,
  loading,
}: TopicSelectProps) {
  if (loading && topics.length === 0) {
    return (
      <div className="space-y-2 p-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-20 rounded-lg bg-gradient-to-r from-line via-surface to-line bg-[length:200%_100%] animate-shimmer"
          />
        ))}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2 p-2">
      {topics.map((topic) => {
        const locked = !topic.unlocked
        const active = topic.id === activeId
        return (
          <motion.button
            key={topic.id}
            type="button"
            disabled={locked}
            onClick={() => !locked && onSelect(topic.id)}
            whileHover={locked ? undefined : { x: 2 }}
            className={cn(
              'flex items-center gap-3 rounded-lg border px-4 py-3 text-left transition-colors duration-200',
              locked
                ? 'cursor-not-allowed border-line bg-surface opacity-70'
                : active
                  ? 'border-primary bg-grade-soft'
                  : 'border-line bg-white hover:border-primary',
            )}
          >
            <div
              className={cn(
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
                locked ? 'bg-line text-ink-sub' : 'bg-grade-soft text-grade',
              )}
            >
              {locked ? <Lock size={18} /> : <Target size={18} />}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-15 font-medium text-ink">{topic.name}</div>
              <div className="truncate text-13 text-ink-sub">{topic.description}</div>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              {locked ? (
                <span className="text-13 text-ink-sub">需 {topic.unlock_stars} 星</span>
              ) : (
                <>
                  <StarRating value={topic.best_stars ?? 0} max={3} size={12} />
                  <ChevronRight size={16} className="text-ink-sub" />
                </>
              )}
            </div>
          </motion.button>
        )
      })}
      {topics.length === 0 && !loading && (
        <div className="px-4 py-8 text-center text-13 text-ink-sub">暂无可选主题</div>
      )}
    </div>
  )
}
