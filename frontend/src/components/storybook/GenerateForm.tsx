/**
 * 故事书生成表单
 * - 主题（必填）+ 学段 + 页数；提交回调上抛 GenerateRequest
 * - 纯设计令牌；提交中禁用并显示加载态
 */
import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Sparkles, Loader2 } from 'lucide-react'
import type { GenerateRequest } from '@/api/storybook'
import { cn } from '@/lib/cn'

export interface GenerateFormProps {
  onGenerate: (req: GenerateRequest) => void
  loading?: boolean
  gradeOptions?: Array<{ value: string; label: string }>
  defaultGrade?: string
  className?: string
}

const PAGE_OPTIONS = [4, 6, 8, 10]

export default function GenerateForm({
  onGenerate,
  loading,
  gradeOptions = [],
  defaultGrade,
  className,
}: GenerateFormProps) {
  const [topic, setTopic] = useState('')
  const [grade, setGrade] = useState(defaultGrade ?? gradeOptions[0]?.value ?? '')
  const [pages, setPages] = useState(6)

  const canSubmit = topic.trim().length > 0 && !loading

  const submit = () => {
    if (!canSubmit) return
    onGenerate({ topic: topic.trim(), grade_level: grade || undefined, num_pages: pages })
  }

  return (
    <div className={cn('card-base flex flex-col gap-4 p-card-x', className)}>
      <div className="flex items-center gap-2">
        <Sparkles size={18} className="text-grade" />
        <h3 className="text-18 font-semibold text-ink">生成 AI 故事书</h3>
      </div>

      <label className="flex flex-col gap-1.5">
        <span className="text-13 font-medium text-ink">故事主题</span>
        <input
          type="text"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="例如：会飞的小猫探险"
          className="w-full rounded-lg border border-line bg-white px-4 py-3 text-15 text-ink outline-none transition-colors focus:border-primary"
        />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5">
          <span className="text-13 font-medium text-ink">学段</span>
          <select
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            className="w-full rounded-lg border border-line bg-white px-3 py-3 text-15 text-ink outline-none transition-colors focus:border-primary"
          >
            {gradeOptions.length === 0 && <option value="">不限定</option>}
            {gradeOptions.map((g) => (
              <option key={g.value} value={g.value}>
                {g.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-13 font-medium text-ink">页数</span>
          <select
            value={pages}
            onChange={(e) => setPages(Number(e.target.value))}
            className="w-full rounded-lg border border-line bg-white px-3 py-3 text-15 text-ink outline-none transition-colors focus:border-primary"
          >
            {PAGE_OPTIONS.map((p) => (
              <option key={p} value={p}>
                {p} 页
              </option>
            ))}
          </select>
        </label>
      </div>

      <motion.button
        type="button"
        onClick={submit}
        disabled={!canSubmit}
        whileHover={canSubmit ? { scale: 1.02 } : undefined}
        whileTap={canSubmit ? { scale: 0.98 } : undefined}
        className={cn(
          'flex items-center justify-center gap-2 rounded-lg py-3 text-15 font-medium transition-colors duration-200',
          canSubmit ? 'bg-primary text-white hover:shadow-hover' : 'cursor-not-allowed bg-surface text-ink-sub opacity-60',
        )}
      >
        {loading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
        {loading ? '生成中…' : '开始生成'}
      </motion.button>
    </div>
  )
}
