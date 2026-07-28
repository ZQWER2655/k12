/**
 * 统计数字卡片
 * - 复用 Card（hover 上浮）；标签 text-13 浅灰，数值 text-24 加粗
 * - 图标块使用学段主题色；数值切换带 framer-motion 滑入
 * - trend 趋势文本，tone 控制语义色（跟随学段 / 中性）
 * - 仅用设计令牌
 */
import React from 'react'
import { motion } from 'framer-motion'
import Card from '@/components/Card'
import { cn } from '@/lib/cn'

export type StatTrendTone = 'up' | 'down' | 'flat'

export interface StatCardProps {
  label: React.ReactNode
  value: React.ReactNode
  icon?: React.ReactNode
  trend?: React.ReactNode
  trendTone?: StatTrendTone
  className?: string
}

const TREND_CLASSES: Record<StatTrendTone, string> = {
  up: 'text-grade',
  down: 'text-ink-sub',
  flat: 'text-ink-sub',
}

export default function StatCard({
  label,
  value,
  icon,
  trend,
  trendTone = 'flat',
  className,
}: StatCardProps) {
  return (
    <Card hover className={cn('flex flex-col gap-3', className)}>
      <div className="flex items-center justify-between">
        <span className="text-13 text-ink-sub">{label}</span>
        {icon && (
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-grade-soft text-grade">
            {icon}
          </span>
        )}
      </div>
      <motion.div
        key={String(value)}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
        className="text-24 font-semibold text-ink"
      >
        {value}
      </motion.div>
      {trend && <span className={cn('text-13', TREND_CLASSES[trendTone])}>{trend}</span>}
    </Card>
  )
}
