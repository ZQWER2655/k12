/**
 * 单题卡片（支持 choice / bool / fill / match 四种题型）
 * - 选中态用学段主色浅底；showResult 时用 grade 绿标记正确、red 标记用户错选
 * - 选项字母 A/B/C… 仅用设计令牌；match 用下拉配对
 * - 完全由 props 驱动，不持有答题逻辑
 */
import React, { memo } from 'react'
import { motion, Reorder } from 'framer-motion'
import { Check, X, GripVertical } from 'lucide-react'
import type { QuizQuestion, MatchPair } from '@/types/api'
import { cn } from '@/lib/cn'

export type QuestionValue = string | number | MatchPair[]

export interface QuestionCardProps {
  question: QuizQuestion
  index: number
  total: number
  value: QuestionValue | undefined
  onSelect: (value: QuestionValue) => void
  disabled?: boolean
  showResult?: boolean
  isCorrect?: boolean
}

/**
 * 拖拽配对：左列固定，右列可上下拖拽（framer-motion Reorder）。
 * 每一行「左项 ↔ 当前右项」按位置对齐即为一对，拖动右列改变配对。
 */
function MatchInput({
  pairs,
  value,
  onChange,
  disabled,
}: {
  pairs: MatchPair[]
  value?: MatchPair[]
  onChange: (v: MatchPair[]) => void
  disabled?: boolean
}) {
  const leftItems = pairs.map((p) => p.item)
  const defaultRight = pairs.map((p) => p.match)

  // 右列当前顺序：优先取用户已保存的顺序，否则用默认顺序
  const order: string[] =
    value && value.length === defaultRight.length
      ? value.map((p) => p.match)
      : defaultRight

  const emit = (nextOrder: string[]) => {
    onChange(leftItems.map((item, i) => ({ item, match: nextOrder[i] })))
  }

  return (
    <div className="flex gap-3">
      {/* 左列：固定项 */}
      <div className="flex flex-1 flex-col gap-3">
        {leftItems.map((item) => (
          <div
            key={item}
            className="flex h-12 items-center rounded-lg border border-line bg-surface px-3 text-15 text-ink"
          >
            {item}
          </div>
        ))}
      </div>

      {/* 右列：可拖拽排序，与左列同高对齐 */}
      <Reorder.Group
        axis="y"
        values={order}
        onReorder={emit}
        className="flex flex-1 flex-col gap-3"
        as="div"
      >
        {order.map((match) => (
          <Reorder.Item
            key={match}
            value={match}
            drag={!disabled && 'y'}
            whileDrag={{ scale: 1.03, boxShadow: 'var(--tw-shadow, 0 8px 24px rgba(0,0,0,0.10))' }}
            className={cn(
              'flex h-12 items-center gap-2 rounded-lg border border-line bg-white px-3 text-15 text-ink',
              disabled ? 'cursor-not-allowed opacity-70' : 'cursor-grab active:cursor-grabbing hover:border-primary',
            )}
            as="div"
          >
            <GripVertical size={16} className="shrink-0 text-ink-sub" />
            <span className="flex-1">{match}</span>
          </Reorder.Item>
        ))}
      </Reorder.Group>
    </div>
  )
}

function QuestionCardBase({
  question,
  index,
  total,
  value,
  onSelect,
  disabled,
  showResult,
  isCorrect,
}: QuestionCardProps) {
  const correctAnswer = question.correct_answer

  const optionClass = (state: 'selected' | 'correct' | 'wrong' | 'idle') =>
    cn(
      'flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left text-15 transition-colors duration-200',
      showResult && state === 'correct' && 'border-grade bg-grade-soft text-grade',
      showResult && state === 'wrong' && 'border-red-500 bg-red-50 text-red-500',
      !showResult && state === 'selected' && 'border-primary bg-grade-soft',
      !showResult && state === 'idle' && 'border-line bg-white hover:border-primary',
    )

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <span className="text-13 text-ink-sub">
          第 {index + 1} 题 / 共 {total} 题
        </span>
        {showResult && (
          <span
            className={cn(
              'flex items-center gap-1 text-13 font-medium',
              isCorrect ? 'text-grade' : 'text-red-500',
            )}
          >
            {isCorrect ? <Check size={14} /> : <X size={14} />}
            {isCorrect ? '回答正确' : '回答错误'}
          </span>
        )}
      </div>

      <h3 className="text-18 font-semibold leading-relaxed text-ink">{question.content}</h3>

      {question.type === 'choice' &&
        question.options?.map((opt, i) => {
          const selectedIdx = typeof value === 'number' ? value : -1
          const isCorrectOpt =
            typeof correctAnswer === 'number'
              ? correctAnswer === i
              : correctAnswer === opt
          const isSel = selectedIdx === i
          const state: 'selected' | 'correct' | 'wrong' | 'idle' = showResult
            ? isCorrectOpt
              ? 'correct'
              : isSel
                ? 'wrong'
                : 'idle'
            : isSel
              ? 'selected'
              : 'idle'
          return (
            <motion.button
              key={i}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(i)}
              whileHover={disabled ? undefined : { x: 2 }}
              className={optionClass(state)}
            >
              <span
                className={cn(
                  'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-13',
                  isSel ? 'border-primary bg-primary text-white' : 'border-line text-ink-sub',
                )}
              >
                {String.fromCharCode(65 + i)}
              </span>
              <span className="flex-1 text-ink">{opt}</span>
              {showResult && isCorrectOpt && <Check size={16} className="shrink-0 text-grade" />}
              {showResult && isSel && !isCorrectOpt && <X size={16} className="shrink-0 text-red-500" />}
            </motion.button>
          )
        })}

      {question.type === 'bool' && (
        <div className="flex gap-3">
          {[
            { label: '对', val: 'true' },
            { label: '错', val: 'false' },
          ].map((o) => {
            const isSel = String(value) === o.val
            const isCorrectOpt = String(correctAnswer) === o.val
            const state: 'selected' | 'correct' | 'wrong' | 'idle' = showResult
              ? isCorrectOpt
                ? 'correct'
                : isSel
                  ? 'wrong'
                  : 'idle'
              : isSel
                ? 'selected'
                : 'idle'
            return (
              <motion.button
                key={o.val}
                type="button"
                disabled={disabled}
                onClick={() => onSelect(o.val)}
                whileHover={disabled ? undefined : { y: -2 }}
                className={cn('flex-1 py-3 text-15 font-medium', optionClass(state))}
              >
                {o.label}
              </motion.button>
            )
          })}
        </div>
      )}

      {question.type === 'fill' && (
        <input
          type="text"
          value={typeof value === 'string' ? value : ''}
          disabled={disabled}
          onChange={(e) => onSelect(e.target.value)}
          placeholder="输入你的答案"
          className="w-full rounded-lg border border-line bg-white px-4 py-3 text-15 text-ink outline-none transition-colors focus:border-primary"
        />
      )}

      {question.type === 'match' &&
        Array.isArray(correctAnswer) &&
        (correctAnswer as MatchPair[]).length > 0 && (
          <MatchInput
            pairs={correctAnswer as MatchPair[]}
            value={Array.isArray(value) ? value : undefined}
            onChange={onSelect}
            disabled={disabled}
          />
        )}

      {question.explanation && showResult && (
        <div className="rounded-lg border border-line bg-surface p-3">
          <span className="text-13 font-semibold text-ink">解析：</span>
          <span className="text-13 leading-relaxed text-ink-sub">{question.explanation}</span>
        </div>
      )}
    </div>
  )
}

export default memo(QuestionCardBase)
