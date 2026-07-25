/**
 * 空状态组件（唯一真源）
 * - 学段色浅底圆形图标 + 18px 标题 + 13px 辅助说明
 * - 可附带操作区（如"去添加"按钮）
 */
import React from 'react'
import { cn } from '@/lib/cn'

export interface EmptyProps {
  icon?: React.ReactNode
  title?: string
  description?: string
  action?: React.ReactNode
  className?: string
}

export default function Empty({
  icon,
  title = '暂无内容',
  description,
  action,
  className,
}: EmptyProps) {
  return (
    <div
      className={cn(
        'card-base flex flex-col items-center justify-center px-card-x py-card-y text-center',
        className,
      )}
    >
      {icon && (
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-grade-soft text-grade">
          {icon}
        </div>
      )}
      <p className="text-18 font-semibold text-ink">{title}</p>
      {description && <p className="mt-2 text-13 text-ink-sub">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
