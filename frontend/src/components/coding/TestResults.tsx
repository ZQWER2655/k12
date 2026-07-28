/**
 * 判题结果 — 简洁版
 * - 全部通过：绿色 ✅ + 通过数 + AI 鼓励评价
 * - 未通过：红色 ❌ + 通过数 + AI 一句话点评（基于标准答案）
 * - 不再逐用例展开输入/期望/实际/Traceback（避免布局溢出）
 */
import React from 'react'
import { motion } from 'framer-motion'
import { CheckCircle2, XCircle, Sparkles } from 'lucide-react'
import type { TestCaseResult } from '@/types/api'
import { cn } from '@/lib/cn'

export interface TestResultsProps {
  results?: TestCaseResult[]
  allPassed?: boolean
  aiReview?: string          // ← 新增：AI 基于标准答案的评价（通过/未通过都有）
  errorSummary?: string      // 兼容保留：未通过时的简短错误提示（无 aiReview 时降级使用）
  className?: string
}

export default function TestResults({ results, allPassed, aiReview, errorSummary, className }: TestResultsProps) {
  const totalCases = results?.length ?? 0
  const passedCases = results?.filter(r => r.passed).length ?? 0

  // 未提交过
  if (!results || results.length === 0) {
    return (
      <div className={cn(
        'rounded-lg border border-line bg-white p-4 text-center text-13 text-ink-sub',
        className
      )}>
        提交代码后查看判题结果
      </div>
    )
  }

  // 全部通过
  if (allPassed) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className={cn('rounded-lg border border-grade/30 bg-grade-soft/30 p-4', className)}
      >
        <div className="flex items-center gap-2">
          <CheckCircle2 size={20} className="text-grade" />
          <span className="text-15 font-semibold text-grade">全部通过！</span>
        </div>
        <p className="mt-1 text-13 text-ink-sub">
          {passedCases}/{totalCases} 个测试用例通过 🎉
        </p>
        {aiReview && (
          <div className="mt-3 flex gap-2 rounded-lg bg-white p-3">
            <Sparkles size={16} className="mt-0.5 shrink-0 text-amber-500" />
            <p className="text-13 leading-relaxed text-ink">{aiReview}</p>
          </div>
        )}
      </motion.div>
    )
  }

  // 未通过 — 优先显示 AI 评价，降级使用 errorSummary
  const reviewText = aiReview || errorSummary
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={cn('rounded-lg border border-red-200 bg-red-50/50 p-4', className)}
    >
      {/* 状态标题 */}
      <div className="flex items-center gap-2">
        <XCircle size={20} className="text-red-500" />
        <span className="text-15 font-semibold text-red-500">存在错误</span>
      </div>

      {/* 通过率 */}
      <p className="mt-1 text-13 text-ink-sub">
        通过：{passedCases}/{totalCases}
      </p>

      {/* AI 一句话点评 / 错误总结 */}
      {reviewText ? (
        <div className="mt-3 flex gap-2 rounded-lg bg-white p-3">
          <Sparkles size={16} className="mt-0.5 shrink-0 text-amber-500" />
          <p className="text-13 leading-relaxed text-ink">{reviewText}</p>
        </div>
      ) : (
        <p className="mt-3 text-13 text-ink-sub/70 italic">
          请检查代码逻辑后重新提交
        </p>
      )}
    </motion.div>
  )
}
