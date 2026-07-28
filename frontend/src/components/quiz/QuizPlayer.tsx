/**
 * 测验播放器（编排整场测验）
 * - 维护当前题索引、答题集合、连击数；题目间 framer-motion 滑动切换
 * - 答对触发星爆（StarBurst）+ 连击（ComboIndicator）；结束调用 onSubmit 出结果
 * - 结束后展示 ResultModal；不改写任何 api 逻辑，submit 通过 onsubmit 回调上抛
 */
import React, { useState, useCallback } from 'react'
import { motion, AnimatePresence, useAnimationControls } from 'framer-motion'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import type { QuizData, QuizResult, QuizQuestion } from '@/types/api'
import { cn } from '@/lib/cn'
import QuestionCard, { type QuestionValue } from './QuestionCard'
import StarBurst from './StarBurst'
import ComboIndicator from './ComboIndicator'
import ResultModal from './ResultModal'
import { useAnnouncer } from '@/components/LiveRegion'

export interface QuizPlayerProps {
  quiz: QuizData
  onSubmit: (
    answers: Array<{ question_id: string; answer: QuestionValue }>,
  ) => Promise<QuizResult>
  onFinish?: (result: QuizResult) => void
  onExit?: () => void
  className?: string
}

const slideVariants = {
  enter: (dir: number) => ({ x: dir > 0 ? 40 : -40, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir: number) => ({ x: dir > 0 ? -40 : 40, opacity: 0 }),
}

function isPrimitiveCorrect(q: QuizQuestion, v: QuestionValue | undefined): boolean {
  if (q.type === 'match' || v === undefined) return false
  return String(v) === String(q.correct_answer)
}

export default function QuizPlayer({ quiz, onSubmit, onFinish, onExit, className }: QuizPlayerProps) {
  const questions = quiz.questions ?? []
  const [current, setCurrent] = useState(0)
  const [answers, setAnswers] = useState<Record<string, QuestionValue>>({})
  const [dir, setDir] = useState(1)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<QuizResult | null>(null)
  const [burst, setBurst] = useState(false)
  const [combo, setCombo] = useState(0)
  const shakeControls = useAnimationControls()
  const announcer = useAnnouncer()

  // 答题结果朗读播报
  React.useEffect(() => {
    if (result) {
      announcer.announce(
        `本次测验完成，得分 ${result.score} 分，共答对 ${result.correct_count} 题，共 ${result.total_count} 题`,
        true,
      )
    }
  }, [result, announcer])

  const q = questions[current]
  const keyOf = (qq: QuizQuestion, i: number) => qq.id ?? String(i)
  const selected: QuestionValue | undefined = q ? answers[keyOf(q, current)] : undefined

  const handleSelect = useCallback(
    (value: QuestionValue) => {
      if (!q || submitting) return
      const key = keyOf(q, current)
      setAnswers((prev) => ({ ...prev, [key]: value }))
    },
    [q, current, submitting],
  )

  const canNext = selected !== undefined && !submitting
  const isLast = questions.length > 0 && current === questions.length - 1

  const goPrev = () => {
    if (current === 0 || submitting) return
    setDir(-1)
    setCurrent((c) => c - 1)
  }

  const finish = useCallback(async () => {
    setSubmitting(true)
    try {
      const payload = questions.map((qq, i) => ({
        question_id: keyOf(qq, i),
        answer: answers[keyOf(qq, i)] ?? '',
      }))
      const res = await onSubmit(payload)
      setResult(res)
      onFinish?.(res)
    } finally {
      setSubmitting(false)
    }
  }, [questions, answers, onSubmit, onFinish])

  const goNext = () => {
    if (!canNext || !q) return
    const correct = isPrimitiveCorrect(q, selected)
    if (correct) {
      setCombo((c) => c + 1)
      setBurst(true)
      window.setTimeout(() => setBurst(false), 700)
    } else {
      setCombo(0)
      // 答错卡片抖动（作用于外层容器，与切题滑动互不干扰）
      void shakeControls.start({
        x: [0, -10, 10, -8, 8, -4, 4, 0],
        transition: { duration: 0.45, ease: 'easeInOut' },
      })
    }
    if (isLast) {
      void finish()
    } else {
      setDir(1)
      setCurrent((c) => c + 1)
    }
  }

  if (questions.length === 0) {
    return (
      <div className="flex items-center justify-center rounded-lg border border-line bg-white p-8 text-13 text-ink-sub">
        本测验暂无题目
      </div>
    )
  }

  return (
    <div className={cn('flex flex-col', className)}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onExit}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-white text-ink-sub transition-colors hover:border-primary hover:text-grade"
            aria-label="退出测验"
          >
            <X size={16} />
          </button>
          <h2 className="truncate text-18 font-semibold text-ink">{quiz.title}</h2>
        </div>
        <ComboIndicator combo={combo} />
      </div>

      <motion.div
        animate={shakeControls}
        className="relative overflow-hidden rounded-lg border border-line bg-white p-card-x"
      >
        <StarBurst show={burst} className="pointer-events-none absolute inset-0 z-10 m-auto h-0 w-0" />
        <AnimatePresence mode="wait" custom={dir} initial={false}>
          <motion.div
            key={current}
            custom={dir}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.25, ease: 'easeInOut' }}
          >
            <QuestionCard
              question={q}
              index={current}
              total={questions.length}
              value={selected}
              onSelect={handleSelect}
              disabled={submitting}
            />
          </motion.div>
        </AnimatePresence>
      </motion.div>

      <div className="mt-4 flex items-center justify-between">
        <button
          type="button"
          onClick={goPrev}
          disabled={current === 0 || submitting}
          className={cn(
            'flex items-center gap-1 rounded-lg border px-4 py-2.5 text-15 font-medium transition-colors duration-200',
            current === 0 || submitting
              ? 'cursor-not-allowed border-line bg-surface text-ink-sub opacity-60'
              : 'border-line bg-white text-ink hover:border-primary',
          )}
        >
          <ChevronLeft size={16} />
          上一题
        </button>

        <span className="text-13 text-ink-sub">
          {current + 1} / {questions.length}
        </span>

        <motion.button
          type="button"
          onClick={goNext}
          disabled={!canNext}
          whileHover={canNext ? { scale: 1.02 } : undefined}
          whileTap={canNext ? { scale: 0.98 } : undefined}
          className={cn(
            'flex items-center gap-1 rounded-lg px-4 py-2.5 text-15 font-medium transition-colors duration-200',
            canNext
              ? 'bg-primary text-white hover:shadow-hover'
              : 'cursor-not-allowed bg-surface text-ink-sub opacity-60',
          )}
        >
          {isLast ? (submitting ? '提交中…' : '提交') : '下一题'}
          {!isLast && <ChevronRight size={16} />}
        </motion.button>
      </div>

      <ResultModal
        open={result !== null}
        result={result as QuizResult}
        onRetry={onExit}
        onClose={onExit}
      />
    </div>
  )
}
