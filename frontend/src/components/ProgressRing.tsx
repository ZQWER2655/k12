/**
 * 环形进度（SVG + framer-motion 描边动画）
 * - value 0-100；进度色默认跟随学段主题色（var(--grade)）
 * - 中心可放置内容（如百分比文字）；track 使用 line 边框色令牌
 * - 仅用设计令牌
 */
import React from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/cn'

export interface ProgressRingProps {
  /** 进度值 0-100 */
  value: number
  size?: number
  strokeWidth?: number
  className?: string
  /** 中心内容（如百分比文字） */
  children?: React.ReactNode
  /** 自定义进度色，默认跟随学段 var(--grade) */
  color?: string
  trackClassName?: string
  /** 无障碍标签，默认「进度 X%」 */
  label?: string
}

export default function ProgressRing({
  value,
  size = 88,
  strokeWidth = 8,
  className,
  children,
  color,
  trackClassName,
  label,
}: ProgressRingProps) {
  const clamped = Math.max(0, Math.min(100, value))
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - clamped / 100)
  const ariaLabel = label ?? `进度 ${clamped}%`

  return (
    <div
      className={cn('relative inline-flex items-center justify-center', className)}
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={ariaLabel}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className={cn('stroke-line', trackClassName)}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          stroke={color ?? 'var(--grade, #6C5CE7)'}
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.8, ease: [0.4, 0, 0.2, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  )
}
