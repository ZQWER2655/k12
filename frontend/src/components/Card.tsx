/**
 * 统一卡片组件（唯一真源）
 * - 白底 + 14px 圆角 + shadow-soft 基础阴影（来自 .card-base 设计原语）
 * - 默认 hover 上浮（framer-motion y 位移）+ shadow-hover 阴影过渡
 * - padding 默认开启，使用统一卡片内边距令牌
 * - 可作可点击卡片（透传 onClick 等原生属性）
 */
import React from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/cn'

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hover?: boolean
  padding?: boolean
}

export default function Card({
  hover = true,
  padding = true,
  className,
  children,
  ...rest
}: CardProps) {
  return (
    <motion.div
      className={cn(
        'card-base',
        padding && 'px-card-x py-card-y',
        hover && 'transition-all duration-200 hover:shadow-hover',
        className,
      )}
      whileHover={hover ? { y: -4 } : undefined}
      {...(rest as React.ComponentProps<typeof motion.div>)}
    >
      {children}
    </motion.div>
  )
}
