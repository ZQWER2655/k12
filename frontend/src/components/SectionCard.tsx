/**
 * 模块卡片（带标题头的卡片区块）
 * - 复用 Card 基础组件（白底 / 14px 圆角 / shadow-soft / hover 上浮）
 * - 标题 text-18 font-semibold，可选图标（学段色）与右侧操作区
 * - 仅用设计令牌
 */
import React, { useId } from 'react'
import Card from '@/components/Card'
import { cn } from '@/lib/cn'

export interface SectionCardProps {
  title?: React.ReactNode
  icon?: React.ReactNode
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
  bodyClassName?: string
  /** 是否启用卡片 hover 上浮，默认关闭（列表型模块通常不需要） */
  hover?: boolean
}

export default function SectionCard({
  title,
  icon,
  action,
  children,
  className,
  bodyClassName,
  hover = false,
}: SectionCardProps) {
  const titleId = useId()
  return (
    <Card hover={hover} className={className} aria-labelledby={title ? titleId : undefined}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-18 font-semibold text-ink">
            {icon && <span className="text-grade">{icon}</span>}
            {title && <span id={titleId}>{title}</span>}
          </div>
          {action && <div className="flex items-center gap-2">{action}</div>}
        </div>
      )}
      <div className={cn(bodyClassName)}>{children}</div>
    </Card>
  )
}
