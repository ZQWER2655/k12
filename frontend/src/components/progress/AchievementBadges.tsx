/**
 * 成就徽章墙
 * - 展示已解锁成就：图标 + 名称 + 描述；进入时错落滑入
 * - 空态提示；纯设计令牌
 */
import React from 'react'
import { motion } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'
import { Award } from 'lucide-react'
import { cn } from '@/lib/cn'

export interface Achievement {
  id: string
  name: string
  description: string
  icon: LucideIcon
}

export interface AchievementBadgesProps {
  achievements: Achievement[]
  className?: string
}

export default function AchievementBadges({ achievements, className }: AchievementBadgesProps) {
  if (achievements.length === 0) {
    return (
      <div className="card-base flex flex-col items-center justify-center gap-2 py-card-y text-center">
        <Award size={26} className="text-grade" />
        <p className="text-15 font-medium text-ink">暂无成就</p>
        <p className="text-13 text-ink-sub">继续学习以解锁更多徽章</p>
      </div>
    )
  }

  return (
    <div className={cn('grid grid-cols-2 gap-3 sm:grid-cols-3', className)}>
      {achievements.map((a, i) => {
        const Icon = a.icon
        return (
          <motion.div
            key={a.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: i * 0.04 }}
            className="card-base flex flex-col items-center gap-2 p-4 text-center"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-grade-soft text-grade">
              <Icon size={22} />
            </div>
            <span className="text-15 font-medium text-ink">{a.name}</span>
            <span className="text-13 text-ink-sub">{a.description}</span>
          </motion.div>
        )
      })}
    </div>
  )
}
