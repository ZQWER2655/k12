/**
 * 查找算法可视化
 * - 将数据渲染为单元格网格；当前探查单元格高亮，命中单元格用 grade 绿
 * - 由 props 驱动（activeIndex / foundIndex），页面负责推进算法步骤
 */
import React from 'react'
import { motion } from 'framer-motion'
import { Check } from 'lucide-react'
import { cn } from '@/lib/cn'

export interface SearchingVisualizerProps {
  data: number[]
  target: number
  activeIndex?: number | null
  foundIndex?: number | null
  className?: string
}

export default function SearchingVisualizer({
  data,
  target,
  activeIndex,
  foundIndex,
  className,
}: SearchingVisualizerProps) {
  return (
    <div className={cn('flex flex-col gap-3 rounded-lg border border-line bg-white p-4', className)}>
      <div className="flex items-center gap-2 text-13 text-ink-sub">
        <span>目标值</span>
        <span className="rounded-full bg-grade-soft px-2 py-0.5 font-semibold text-grade">{target}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {data.map((val, i) => {
          const found = foundIndex === i
          const active = activeIndex === i
          return (
            <motion.div
              key={i}
              animate={{ scale: active || found ? 1.08 : 1 }}
              transition={{ duration: 0.2 }}
              className={cn(
                'flex h-12 w-12 items-center justify-center rounded-lg border text-15 font-medium transition-colors duration-200',
                found
                  ? 'border-grade bg-grade-soft text-grade'
                  : active
                    ? 'border-primary bg-grade-soft text-grade'
                    : 'border-line bg-white text-ink',
              )}
            >
              {found ? <Check size={18} className="text-grade" /> : val}
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
