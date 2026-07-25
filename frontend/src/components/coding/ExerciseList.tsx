/**
 * 练习题列表（左侧栏）
 * - 选中项学段色浅底 + 主色边框；难度用 StarRating 只读展示（仅 Star 图标）
 * - 加载骨架用 shimmer；hover 轻微右移
 */
import React, { memo } from 'react'
import { motion } from 'framer-motion'
import { Code2 } from 'lucide-react'
import type { Exercise } from '@/types/api'
import { cn } from '@/lib/cn'
import StarRating from '@/components/StarRating'

export interface ExerciseListProps {
  exercises: Exercise[]
  activeId?: string
  onSelect: (id: string) => void
  loading?: boolean
}

function ExerciseListBase({ exercises, activeId, onSelect, loading }: ExerciseListProps) {
  if (loading && exercises.length === 0) {
    return (
      <div className="space-y-2 p-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="h-16 rounded-lg bg-gradient-to-r from-line via-surface to-line bg-[length:200%_100%] animate-shimmer"
          />
        ))}
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-1 p-2">
      {exercises.map((ex) => {
        const active = ex.id === activeId
        return (
          <motion.button
            key={ex.id}
            type="button"
            onClick={() => onSelect(ex.id)}
            whileHover={{ x: 2 }}
            className={cn(
              'flex w-full flex-col gap-1 rounded-lg border px-3 py-3 text-left transition-colors duration-200',
              active ? 'border-primary bg-grade-soft' : 'border-line bg-white hover:border-primary',
            )}
          >
            <div className="flex items-center gap-2">
              <Code2 size={16} className="shrink-0 text-grade" />
              <span className="flex-1 truncate text-15 font-medium text-ink">{ex.title}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="truncate text-13 text-ink-sub">{ex.category}</span>
              <StarRating value={ex.difficulty} max={5} size={14} />
            </div>
          </motion.button>
        )
      })}
    </div>
  )
}

export default memo(ExerciseListBase)
