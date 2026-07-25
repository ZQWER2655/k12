/**
 * 星级评分（仅 lucide Star 线性图标，禁止卡通星星）
 * - 只读模式：根据 value 渲染填充星（支持半星 overlay 动画）
 * - 交互模式：hover 高亮 + 点击回调 onChange；填充动画用 framer-motion
 * - 填充色跟随学段主题色（fill-grade / text-grade）
 * - 仅用设计令牌
 */
import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Star } from 'lucide-react'
import { cn } from '@/lib/cn'

export interface StarRatingProps {
  value: number
  max?: number
  onChange?: (value: number) => void
  size?: number
  className?: string
  /** 只读模式是否支持半星显示 */
  allowHalf?: boolean
}

export default function StarRating({
  value,
  max = 5,
  onChange,
  size = 18,
  className,
  allowHalf = false,
}: StarRatingProps) {
  const [hover, setHover] = useState<number | null>(null)
  const interactive = typeof onChange === 'function'
  const display = hover ?? value

  return (
    <div className={cn('inline-flex items-center gap-1', className)} role="radiogroup" aria-label="评分">
      {Array.from({ length: max }, (_, i) => {
        const idx = i + 1
        const filled = display >= idx
        const half = allowHalf && !filled && display >= idx - 0.5
        const Tag = interactive ? 'button' : 'span'
        return (
          <Tag
            key={idx}
            {...(interactive
              ? {
                  type: 'button' as const,
                  role: 'radio',
                  'aria-checked': filled || half,
                  onClick: () => onChange?.(idx),
                }
              : {})}
            aria-label={`${idx} 星`}
            onMouseEnter={() => interactive && setHover(idx)}
            onMouseLeave={() => interactive && setHover(null)}
            className={cn(
              'relative inline-flex transition-transform duration-150',
              interactive ? 'cursor-pointer hover:scale-110' : 'cursor-default',
            )}
          >
            <Star size={size} className="text-line" />
            {(filled || half) && (
              <motion.span
                initial={{ width: 0 }}
                animate={{ width: half ? '50%' : '100%' }}
                transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
                className="absolute inset-y-0 left-0 overflow-hidden"
              >
                <Star size={size} className="fill-grade text-grade" />
              </motion.span>
            )}
          </Tag>
        )
      })}
    </div>
  )
}
