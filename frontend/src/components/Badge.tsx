/**
 * 徽标（小标签）
 * - 圆角 full（9999px），text-13；tone 控制语义配色
 * - grade 跟随学段主题色；语义色使用 Tailwind 默认调色板工具类
 * - 仅用设计令牌 / 调色板工具类，禁止写死色值
 */
import React from 'react'
import { cn } from '@/lib/cn'

export type BadgeTone = 'default' | 'grade' | 'success' | 'warning' | 'danger'

export interface BadgeProps {
  tone?: BadgeTone
  children: React.ReactNode
  icon?: React.ReactNode
  className?: string
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  default: 'bg-surface text-ink-sub',
  grade: 'bg-grade-soft text-grade',
  success: 'bg-emerald-50 text-emerald-600',
  warning: 'bg-amber-50 text-amber-600',
  danger: 'bg-red-50 text-red-500',
}

export default function Badge({ tone = 'default', children, icon, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-13 font-medium',
        TONE_CLASSES[tone],
        className,
      )}
    >
      {icon && <span className="inline-flex shrink-0">{icon}</span>}
      {children}
    </span>
  )
}
