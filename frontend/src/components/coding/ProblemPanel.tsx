/**
 * 题目描述面板（修复 P1）
 * - 渲染标题 / 分类 / 难度 / 题目描述 / 示例（来自非隐藏测试用例）。
 * - 复用项目设计令牌（card / border-line / grade 配色），不破坏三栏布局。
 * - ② 每个知识点/习题增加「✨ 生成题目」按钮，调用后端 AI 生成适龄原创题并渲染。
 */
import React, { useCallback } from 'react'
import { Sparkles } from 'lucide-react'
import { cn } from '@/lib/cn'
import type { Exercise, GeneratedProblem } from '@/types/api'
import Button from '@/components/Button'

interface ProblemPanelProps {
  exercise: Exercise
  /** ② 已生成的 AI 题目（来自 localStorage 缓存或实时生成） */
  problem?: GeneratedProblem | null
  /** 该习题是否正在生成 */
  generating?: boolean
  /** 生成失败时的错误提示 */
  genError?: string
  /** 生成题目的来源：kb=知识库，ai=AI */
  source?: 'kb' | 'ai'
  /** 点击「生成题目」回调 */
  onGenerate?: (exercise: Exercise) => void
  className?: string
}

function DifficultyStars({ level }: { level: number }) {
  const clamped = Math.max(1, Math.min(5, level))
  return (
    <span className="text-amber-500" title={`难度 ${clamped}/5`}>
      {'★'.repeat(clamped)}
      <span className="text-ink-sub">{'☆'.repeat(5 - clamped)}</span>
    </span>
  )
}

export default function ProblemPanel({
  exercise,
  problem,
  generating,
  genError,
  source,
  onGenerate,
  className,
}: ProblemPanelProps) {
  const examples = (exercise.test_cases || []).filter((t) => !t.hidden)

  const handleGenerate = useCallback(() => {
    onGenerate?.(exercise)
  }, [onGenerate, exercise])

  return (
    <div
      className={cn(
        'shrink-0 rounded-lg border border-line bg-white p-4 overflow-y-auto',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-15 font-semibold text-ink">{exercise.title}</h2>
        <div className="flex shrink-0 items-center gap-2 text-13 text-ink-sub">
          <span className="rounded-full bg-grade-soft px-2 py-0.5 text-grade">
            {exercise.category}
          </span>
          <DifficultyStars level={exercise.difficulty} />
        </div>
      </div>

      {exercise.description && (
        <p className="mt-2 whitespace-pre-wrap text-14 leading-relaxed text-ink-sub">
          {exercise.description}
        </p>
      )}

      {examples.length > 0 && (
        <div className="mt-3">
          <div className="mb-1 text-13 font-medium text-ink">示例</div>
          <div className="space-y-1">
            {examples.map((ex, i) => (
              <div
                key={i}
                className="rounded-lg bg-surface px-3 py-2 font-mono text-13 leading-relaxed text-ink"
              >
                {ex.input ? <div>输入：{ex.input}</div> : null}
                <div>输出：{ex.expected}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ② 生成题目入口 */}
      <div className="mt-3 flex items-center gap-2">
        <Button
          size="sm"
          variant="secondary"
          leftIcon={<Sparkles size={15} className="text-grade" />}
          onClick={handleGenerate}
          loading={generating}
          disabled={!onGenerate || generating}
        >
          {generating ? '生成中…' : '✨ 生成题目'}
        </Button>
      </div>

      {genError && (
        <p className="mt-2 text-13 text-red-500">{genError}</p>
      )}

      {/* ② AI 生成题目展示区 — 常驻显示 */}
      <div className="mt-3 min-h-[120px] rounded-lg border border-grade/30 bg-grade-soft/40 p-4">
        {problem ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-13 font-medium text-ink">
                AI 生成题目：{problem.title}
              </span>
              {problem.difficulty && (
                <span className="rounded-full bg-grade-soft px-2 py-0.5 text-12 text-grade">
                  {problem.difficulty}
                </span>
              )}
              {source && (
                <span className="rounded-full border border-line px-2 py-0.5 text-12 text-ink-sub">
                  来源：{source === 'kb' ? '知识库' : 'AI'}
                </span>
              )}
            </div>
            {problem.description && (
              <p className="mt-1 whitespace-pre-wrap text-13 leading-relaxed text-ink-sub">
                {problem.description}
              </p>
            )}
            {problem.test_cases && problem.test_cases.length > 0 && (
              <div className="mt-2 space-y-1">
                {problem.test_cases[0]?.input ? (
                  <div className="font-mono text-12 text-ink-sub">
                    输入：{problem.test_cases[0].input}
                  </div>
                ) : null}
                <div className="font-mono text-12 text-ink-sub">
                  输出：{problem.test_cases[0]?.expected}
                </div>
              </div>
            )}
            {problem.starter_code && (
              <pre className="mt-2 overflow-x-auto rounded-lg bg-surface p-2 font-mono text-12 text-ink">
                {problem.starter_code}
              </pre>
            )}
            {problem.hints && problem.hints.length > 0 && (
              <div className="mt-2">
                <div className="text-12 font-medium text-ink">提示</div>
                <ul className="list-disc pl-4 text-12 leading-relaxed text-ink-sub">
                  {problem.hints.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              </div>
            )}
          </>
        ) : (
          /* 无 AI 题时的占位 */
          <div className="flex min-h-[96px] items-center justify-center text-13 text-ink-sub/60">
            <Sparkles size={14} className="mr-1.5 opacity-50" />
            点击上方「✨ 生成题目」获取 AI 出题
          </div>
        )}
      </div>
    </div>
  )
}
