/**
 * 测验结果弹窗
 * - 展示 得分 / 星数 / 正确数 / 最高连击 / 获得积分
 * - 通过 / 未通过用语义徽标；星数用 StarRating；纯设计令牌 + framer-motion 弹入
 */
import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Trophy, RotateCcw, X, Flame, Coins } from 'lucide-react'
import type { QuizResult } from '@/types/api'
import { cn } from '@/lib/cn'
import StarRating from '@/components/StarRating'

export interface ResultModalProps {
  open: boolean
  result: QuizResult | null
  onRetry?: () => void
  onClose?: () => void
  className?: string
}

export default function ResultModal({ open, result, onRetry, onClose, className }: ResultModalProps) {
  return (
    <AnimatePresence>
      {open && result && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/20 p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className={cn(
              'card-base w-full max-w-md p-card-x',
              className,
            )}
            initial={{ opacity: 0, scale: 0.9, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 16 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-grade-soft text-grade">
                  <Trophy size={22} />
                </div>
                <div>
                  <h3 className="text-18 font-semibold text-ink">
                    {result.is_passed ? '挑战成功' : '挑战完成'}
                  </h3>
                  <span
                    className={cn(
                      'mt-0.5 inline-block rounded-full px-2 py-0.5 text-13 font-medium',
                      result.is_passed ? 'bg-grade-soft text-grade' : 'bg-surface text-ink-sub',
                    )}
                  >
                    {result.is_passed ? '已通关' : '未达通关线'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-sub transition-colors hover:bg-surface hover:text-ink"
                aria-label="关闭"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-4 flex items-center justify-center gap-2">
              <StarRating value={result.stars} max={3} size={28} />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-line bg-surface p-3 text-center">
                <div className="text-24 font-bold text-ink">{result.score}</div>
                <div className="text-13 text-ink-sub">得分 / {result.total_score}</div>
              </div>
              <div className="rounded-lg border border-line bg-surface p-3 text-center">
                <div className="text-24 font-bold text-ink">
                  {result.correct_count}
                  <span className="text-15 text-ink-sub">/{result.total_count}</span>
                </div>
                <div className="text-13 text-ink-sub">答对题数</div>
              </div>
              <div className="flex items-center justify-center gap-2 rounded-lg border border-line bg-surface p-3">
                <Flame size={16} className="text-grade" />
                <span className="text-15 font-medium text-ink">最高连击 {result.max_combo}</span>
              </div>
              <div className="flex items-center justify-center gap-2 rounded-lg border border-line bg-surface p-3">
                <Coins size={16} className="text-grade" />
                <span className="text-15 font-medium text-ink">+{result.points_earned} 积分</span>
              </div>
            </div>

            <div className="mt-5 flex gap-3">
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-line bg-white py-2.5 text-15 font-medium text-ink transition-colors hover:border-primary"
                >
                  <RotateCcw size={16} />
                  再来一次
                </button>
              )}
              {onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 rounded-lg bg-primary py-2.5 text-15 font-medium text-white transition-colors hover:shadow-hover"
                >
                  完成
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
