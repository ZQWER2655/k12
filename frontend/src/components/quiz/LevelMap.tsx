/**
 * 关卡地图（某主题下的关卡节点）
 * - 横向可滚动的圆形节点，节点间用线条连接
 * - 锁定关卡显示 Lock；已通关显示 CheckCircle2；最佳星级用 StarRating
 */
import React from 'react'
import { motion } from 'framer-motion'
import { Lock, CheckCircle2 } from 'lucide-react'
import type { QuizLevel } from '@/types/api'
import { cn } from '@/lib/cn'
import StarRating from '@/components/StarRating'

export interface LevelMapProps {
  levels: QuizLevel[]
  onSelect: (level: number) => void
  activeLevel?: number
  loading?: boolean
}

export default function LevelMap({ levels, onSelect, activeLevel, loading }: LevelMapProps) {
  if (loading && levels.length === 0) {
    return (
      <div className="flex gap-2 overflow-hidden p-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="h-20 w-16 shrink-0 rounded-lg bg-gradient-to-r from-line via-surface to-line bg-[length:200%_100%] animate-shimmer"
          />
        ))}
      </div>
    )
  }

  return (
    <div className="flex items-center gap-0 overflow-x-auto p-2">
      {levels.map((lv, i) => {
        const locked = !lv.unlocked
        const active = lv.level === activeLevel
        return (
          <React.Fragment key={lv.level}>
            {i > 0 && <div className="h-0.5 w-6 shrink-0 bg-line" />}
            <motion.button
              type="button"
              disabled={locked}
              onClick={() => !locked && onSelect(lv.level)}
              whileHover={locked ? undefined : { scale: 1.05 }}
              whileTap={locked ? undefined : { scale: 0.97 }}
              className={cn(
                'flex shrink-0 flex-col items-center gap-1 rounded-lg border px-3 py-2 transition-colors duration-200',
                locked
                  ? 'cursor-not-allowed border-line bg-surface opacity-70'
                  : active
                    ? 'border-primary bg-grade-soft'
                    : 'border-line bg-white hover:border-primary',
              )}
            >
              <div
                className={cn(
                  'flex h-10 w-10 items-center justify-center rounded-full',
                  locked ? 'bg-line text-ink-sub' : 'bg-grade-soft text-grade',
                )}
              >
                {locked ? <Lock size={18} /> : <span className="text-15 font-bold text-grade">{lv.level}</span>}
              </div>
              <StarRating value={lv.best_stars} max={3} size={12} />
              {lv.completed && <CheckCircle2 size={12} className="text-grade" />}
            </motion.button>
          </React.Fragment>
        )
      })}
    </div>
  )
}
