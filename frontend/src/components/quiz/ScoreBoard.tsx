/**
 * 得分板
 * - 展示 得分 / 星数 / 积分 / 正确数；图标用 Trophy / Star / Coins / CheckCircle2
 * - 纯设计令牌；未传的字段自动隐藏
 */
import React from 'react'
import { Trophy, Star, Coins, CheckCircle2 } from 'lucide-react'
import { cn } from '@/lib/cn'

export interface ScoreBoardProps {
  score: number
  stars?: number
  points?: number
  correctCount?: number
  totalCount?: number
  className?: string
}

export default function ScoreBoard({
  score,
  stars,
  points,
  correctCount,
  totalCount,
  className,
}: ScoreBoardProps) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-4 rounded-lg border border-line bg-white px-4 py-2.5',
        className,
      )}
    >
      <div className="flex items-center gap-1.5">
        <Trophy size={16} className="text-grade" />
        <span className="text-15 font-semibold text-ink">{score}</span>
      </div>
      {typeof stars === 'number' && (
        <div className="flex items-center gap-1.5">
          <Star size={16} className="fill-grade text-grade" />
          <span className="text-15 font-medium text-ink">{stars}</span>
        </div>
      )}
      {typeof points === 'number' && (
        <div className="flex items-center gap-1.5">
          <Coins size={16} className="text-grade" />
          <span className="text-15 font-medium text-ink">{points}</span>
        </div>
      )}
      {typeof correctCount === 'number' && typeof totalCount === 'number' && (
        <div className="flex items-center gap-1.5">
          <CheckCircle2 size={16} className="text-grade" />
          <span className="text-13 text-ink-sub">
            {correctCount}/{totalCount}
          </span>
        </div>
      )}
    </div>
  )
}
