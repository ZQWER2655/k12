/**
 * 页面页头（标题 + 可选副标题 + 可选图标 + 右侧操作区）
 * - 大标题 text-24 font-semibold；副标题 text-13 浅灰
 * - 图标包裹块使用学段主题色（bg-grade-soft / text-grade）
 * - 仅用设计令牌
 */
import React from 'react'
import { cn } from '@/lib/cn'

export interface PageHeaderProps {
  title: React.ReactNode
  subtitle?: React.ReactNode
  icon?: React.ReactNode
  /** 右侧操作区（按钮、筛选等） */
  action?: React.ReactNode
  className?: string
}

export default function PageHeader({
  title,
  subtitle,
  icon,
  action,
  className,
}: PageHeaderProps) {
  return (
    <div className={cn('flex items-start justify-between gap-4', className)}>
      <div className="flex items-start gap-3">
        {icon && (
          <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-grade-soft text-grade">
            {icon}
          </span>
        )}
        <div>
          <h1 className="text-24 font-semibold leading-snug text-ink">{title}</h1>
          {subtitle && <p className="mt-1 text-13 text-ink-sub">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  )
}
