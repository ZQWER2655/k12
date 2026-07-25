/**
 * 页面容器（统一最大宽 + 居中留白）
 * - 复用 .page-container 设计原语（max-w-page=1400px / 左右 2rem 留白）
 * - 进场使用 framer-motion 轻量滑入，避免原生 CSS 动画
 * - 仅用设计令牌，禁止硬编码尺寸
 */
import React from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/cn'

export interface PageContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 是否启用进场滑入动画 */
  animate?: boolean
}

export default function PageContainer({
  animate = true,
  className,
  children,
  ...rest
}: PageContainerProps) {
  return (
    <motion.div
      className={cn('page-container py-section', className)}
      initial={animate ? { opacity: 0, y: 12 } : false}
      animate={animate ? { opacity: 1, y: 0 } : undefined}
      transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
      {...(rest as React.ComponentProps<typeof motion.div>)}
    >
      {children}
    </motion.div>
  )
}
