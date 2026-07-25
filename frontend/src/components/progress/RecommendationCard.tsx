/**
 * 个性化推荐卡片
 * - 展示推荐主题的标题 / 描述 / 学科 / 难度 / 推荐理由
 * - 右上角类型徽标；底部“开始”按钮触发 onStart
 */
import React from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, Sparkles } from 'lucide-react'
import type { RecommendationItem } from '@/types/api'
import { cn } from '@/lib/cn'
import Badge from '@/components/Badge'
import StarRating from '@/components/StarRating'

export interface RecommendationCardProps {
  item: RecommendationItem
  onStart?: (id: string) => void
  className?: string
}

const TYPE_LABEL: Record<string, string> = {
  next: '推荐',
  review: '复习',
  challenge: '挑战',
}

export default function RecommendationCard({ item, onStart, className }: RecommendationCardProps) {
  return (
    <motion.div
      whileHover={{ y: -3 }}
      className={cn('card-base flex flex-col gap-2 p-card-x', className)}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-15 font-medium text-ink">{item.title}</span>
        {item.type && (
          <Badge tone="grade">{TYPE_LABEL[item.type] ?? item.type}</Badge>
        )}
      </div>

      {item.description && <p className="text-13 text-ink-sub">{item.description}</p>}

      <div className="flex items-center gap-3 text-13 text-ink-sub">
        <span>{item.subject_area}</span>
        <StarRating value={item.difficulty} max={5} size={12} />
      </div>

      {item.reason && (
        <p className="flex items-start gap-1.5 text-13 text-grade">
          <Sparkles size={14} className="mt-0.5 shrink-0" />
          <span>{item.reason}</span>
        </p>
      )}

      <button
        type="button"
        onClick={() => onStart?.(item.id)}
        className="mt-1 flex items-center justify-center gap-1 rounded-lg bg-primary py-2.5 text-15 font-medium text-white transition-colors hover:shadow-hover"
      >
        开始
        <ArrowRight size={16} />
      </button>
    </motion.div>
  )
}
