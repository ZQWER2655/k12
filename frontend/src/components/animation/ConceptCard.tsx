/**
 * 概念卡片
 * - 展示动画详情：标题 / 描述 / 难度 / 分类 / 标签 / 步骤
 * - 难度与标签用 Badge（grade 色调）；步骤用编号徽标
 * - activeStep 可选：与左侧动画播放进度同步高亮对应步骤并自动滚动
 */
import React, { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { Sparkles } from 'lucide-react'
import type { AnimationDetail } from '@/api/animation'
import { cn } from '@/lib/cn'
import Badge from '@/components/Badge'

export interface ConceptCardProps {
  concept: AnimationDetail
  className?: string
  activeStep?: number
}

const DIFFICULTY_LABEL: Record<string, string> = {
  easy: '入门',
  medium: '进阶',
  hard: '挑战',
}

export default function ConceptCard({ concept, className, activeStep }: ConceptCardProps) {
  const listRef = useRef<HTMLOListElement>(null)

  useEffect(() => {
    if (activeStep == null || !listRef.current) return
    const el = listRef.current.querySelector<HTMLElement>(`[data-step="${activeStep}"]`)
    el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [activeStep])

  return (
    <div className={cn('card-base flex flex-col gap-3 p-card-x', className)}>
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-grade-soft text-grade">
          <Sparkles size={18} />
        </div>
        <div className="min-w-0">
          <h3 className="text-18 font-semibold text-ink">{concept.title}</h3>
          <p className="text-13 text-ink-sub">
            {concept.category}
            {concept.subcategory ? ` · ${concept.subcategory}` : ''}
            {typeof concept.duration === 'number' ? ` · 约 ${concept.duration}s` : ''}
          </p>
        </div>
      </div>

      {concept.description && (
        <p className="text-15 leading-relaxed text-ink-sub">{concept.description}</p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {concept.difficulty && (
          <Badge tone="grade">{DIFFICULTY_LABEL[concept.difficulty] ?? concept.difficulty}</Badge>
        )}
        {(concept.tags ?? []).map((tag) => (
          <Badge key={tag} tone="default">
            #{tag}
          </Badge>
        ))}
      </div>

      {(concept.steps ?? []).length > 0 && (
        <ol ref={listRef} className="flex flex-col gap-2">
          {(concept.steps ?? []).map((s, i) => {
            const active = activeStep === i
            return (
              <motion.li
                key={s.step}
                data-step={i}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.25, delay: i * 0.04 }}
                className={cn(
                  'flex items-start gap-2 rounded-lg px-2 py-1.5 transition-colors',
                  active ? 'bg-grade-soft' : '',
                )}
              >
                <span
                  className={cn(
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-13 font-semibold',
                    active ? 'bg-grade text-white' : 'bg-grade-soft text-grade',
                  )}
                >
                  {s.step}
                </span>
                <span className="text-13 leading-relaxed text-ink-sub">{s.text}</span>
              </motion.li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
