/**
 * 判题结果列表
 * - 逐用例展示 输入/期望/实际，通过绿（grade）失败红
 * - framer-motion 逐条滑入（stagger）
 */
import React from 'react'
import { motion } from 'framer-motion'
import { CheckCircle2, XCircle } from 'lucide-react'
import type { TestCaseResult } from '@/types/api'
import { cn } from '@/lib/cn'

export interface TestResultsProps {
  results?: TestCaseResult[]
  allPassed?: boolean
  className?: string
}

export default function TestResults({ results, allPassed, className }: TestResultsProps) {
  if (!results || results.length === 0) {
    return (
      <div className={cn('rounded-lg border border-line bg-white p-4 text-center text-13 text-ink-sub', className)}>
        提交代码后查看判题结果
      </div>
    )
  }
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {allPassed !== undefined && (
        <div className={cn('mb-1 text-15 font-semibold', allPassed ? 'text-grade' : 'text-red-500')}>
          {allPassed ? '全部通过' : '存在未通过用例'}
        </div>
      )}
      {results.map((r, i) => (
        <motion.div
          key={r.case_index}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: i * 0.05 }}
          className="rounded-lg border border-line bg-white p-3"
        >
          <div className="flex items-center gap-2">
            {r.passed ? (
              <CheckCircle2 size={16} className="shrink-0 text-grade" />
            ) : (
              <XCircle size={16} className="shrink-0 text-red-500" />
            )}
            <span className="text-15 font-medium text-ink">
              用例 #{r.case_index + 1}
              {r.hidden ? '（隐藏）' : ''}
            </span>
          </div>
          <div className="mt-2 space-y-1 text-13">
            <div className="text-ink-sub">
              <span className="text-ink">输入：</span>
              {r.input}
            </div>
            <div className="text-ink-sub">
              <span className="text-ink">期望：</span>
              {r.expected}
            </div>
            <div className="text-ink-sub">
              <span className="text-ink">实际：</span>
              {r.actual}
            </div>
            {r.error && <div className="text-red-500">错误：{r.error}</div>}
          </div>
        </motion.div>
      ))}
    </div>
  )
}
