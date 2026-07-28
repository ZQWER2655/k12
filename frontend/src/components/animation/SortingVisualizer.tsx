/**
 * 排序算法可视化（柱状图）
 * - 柱高随数值变化用 framer-motion 平滑过渡
 * - 三色状态标记：比较=黄(amber)、交换=红、完成=绿(emerald)，其余为中性底
 * - 语义色使用 Tailwind 预设调色板工具类（与 Badge 语义色一致），非硬编码 hex
 */
import React from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/cn'

export interface SortingVisualizerProps {
  data: number[]
  /** 正在比较的下标（黄色） */
  comparingIndices?: number[]
  /** 正在交换的下标（红色） */
  swappingIndices?: number[]
  /** 已排定的下标（绿色） */
  sortedIndices?: number[]
  className?: string
}

export default function SortingVisualizer({
  data,
  comparingIndices = [],
  swappingIndices = [],
  sortedIndices = [],
  className,
}: SortingVisualizerProps) {
  const max = Math.max(1, ...data)
  const comparingSet = new Set(comparingIndices)
  const swappingSet = new Set(swappingIndices)
  const sortedSet = new Set(sortedIndices)

  // 优先级：交换(红) > 比较(黄) > 完成(绿) > 中性
  const barClass = (i: number): string => {
    if (swappingSet.has(i)) return 'bg-red-500'
    if (comparingSet.has(i)) return 'bg-amber-400'
    if (sortedSet.has(i)) return 'bg-emerald-500'
    return 'bg-surface border border-line'
  }

  return (
    <div
      className={cn('flex items-end gap-1 rounded-lg border border-line bg-white p-4', className)}
      style={{ height: 260 }}
    >
      {data.map((val, i) => (
        <motion.div
          key={i}
          className={cn('flex-1 rounded-t-lg', barClass(i))}
          animate={{ height: `${(val / max) * 100}%` }}
          transition={{ duration: 0.3, ease: 'easeInOut' }}
        />
      ))}
    </div>
  )
}
