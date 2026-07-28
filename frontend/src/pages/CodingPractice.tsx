/**
 * 在线编程练习 - 做题工作台（/coding/practice?exerciseId=xxx）
 *
 * 三栏布局（PC 桌面端保持三栏，窄屏横向可滚动）：
 *   左：题目面板 ProblemPanel（可内部滚动）
 *   中：CodeEditor（上，flex-1, min-h-[55vh]） + 交互式运行终端（下，PyCharm 终端模式）
 *   右：AITutor（上，flex-1） + TestResults（下）
 *
 * 整页高度 = 100vh - 顶栏(约 4rem)；页面级禁止整页滚动，仅各面板内部滚动。
 */
import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Play, Send } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import Button from '@/components/Button'
import { useToast } from '@/components/Toast'
import CodeEditor from '@/components/coding/CodeEditor'
import AITutor from '@/components/coding/AITutor'
import TestResults from '@/components/coding/TestResults'
import { learningApi } from '@/api/learning'
import type { Exercise, GeneratedProblem, TestCaseResult } from '@/types/api'

const CACHE_PREFIX = 'k12_problem_v1_'

export default function CodingPractice() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { success, error: toastError } = useToast()
  const exerciseId = searchParams.get('exerciseId')

  const [exercise, setExercise] = useState<Exercise | null>(null)
  const [loadingExercise, setLoadingExercise] = useState(true)

  const [problem, setProblem] = useState<GeneratedProblem | null>(null)

  const [codes, setCodes] = useState<Record<string, string>>({})

  const [results, setResults] = useState<Record<string, TestCaseResult[]>>({})
  const [allPassed, setAllPassed] = useState(false)
  const [errorSummary, setErrorSummary] = useState<string>('')
  const [aiReview, setAiReview] = useState<string>('')  // AI 基于标准答案的评价（通过/未通过都有）
  const [submitLoading, setSubmitLoading] = useState(false)
  // 交互式执行状态（PyCharm 终端模式）
  const [interactiveOutput, setInteractiveOutput] = useState('')
  const [waitingForInput, setWaitingForInput] = useState(false)
  const [interactiveSessionId, setInteractiveSessionId] = useState<string | null>(null)
  const [currentInput, setCurrentInput] = useState('')
  const [isRunning, setIsRunning] = useState(false)

  const sessionStartRef = useRef<number | null>(null)

  useEffect(() => {
    if (!exerciseId) return
    const load = async () => {
      try {
        const res = await learningApi.getExerciseById(exerciseId)
        setExercise(res.data.exercise)
        // 问题5：编辑器始终从空白开始
        setCodes((prev) => ({ ...prev, [exerciseId]: '' }))
        // 从 localStorage 恢复该习题可能已生成的 AI 题（只读展示）
        try {
          const cached = localStorage.getItem(CACHE_PREFIX + exerciseId)
          if (cached) setProblem(JSON.parse(cached) as GeneratedProblem)
        } catch {
          /* 忽略损坏缓存 */
        }
      } catch (err) {
        console.error('加载题目失败', err)
      } finally {
        setLoadingExercise(false)
      }
    }
    load()
  }, [exerciseId])

  if (!exerciseId) return <Navigate to="/coding" replace />
  if (loadingExercise) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center text-ink-sub">
        加载中…
      </div>
    )
  }
  if (!exercise) return <Navigate to="/coding" replace />

  const currentCode = codes[exerciseId] ?? ''
  const currentResults = results[exerciseId] ?? []

  const handleCodeChange = (v: string) => {
    if (!exerciseId) return
    setCodes((prev) => ({ ...prev, [exerciseId]: v }))
  }

  const handleRun = async () => {
    if (!exerciseId || !exercise) return
    setIsRunning(true)
    setResults((prev) => ({ ...prev, [exerciseId]: [] }))
    setWaitingForInput(false)
    setInteractiveOutput('')
    setInteractiveSessionId(null)
    setCurrentInput('')
    try {
      const res = await learningApi.runInteractive(currentCode)
      const data = res.data
      // running=true 表示子进程仍在运行（等待输入 / 死循环 / 超长计算），需保留会话与停止按钮
      const keepAlive = !!data.running
      if (data.waiting_for_input) {
        setWaitingForInput(true)
      } else {
        setWaitingForInput(false)
      }
      if (keepAlive && data.session_id) {
        setInteractiveSessionId(data.session_id)
      } else {
        setInteractiveSessionId(null)
      }
      if (data.output) {
        setInteractiveOutput(data.output)
      }
      if (data.error) {
        setInteractiveOutput((prev) => (prev ? prev + '\n' : '') + `❌ ${data.error}`)
      }
      setIsRunning(keepAlive)
    } catch (err) {
      setInteractiveOutput(`❌ ${err instanceof Error ? err.message : '运行失败'}`)
      setAllPassed(false)
      setIsRunning(false)
    }
  }

  const handleSendInput = async () => {
    if (!interactiveSessionId || !currentInput.trim()) return
    const input = currentInput
    setCurrentInput('')
    // 立即回显用户输入（终端风格）
    setInteractiveOutput((prev) => (prev ? prev + '\n' : '') + `> ${input}`)
    try {
      const res = await learningApi.sendInput(interactiveSessionId, input)
      const data = res.data
      const keepAlive = !!data.running
      if (data.waiting_for_input) {
        setWaitingForInput(true)
      } else {
        setWaitingForInput(false)
      }
      if (keepAlive && data.session_id) {
        setInteractiveSessionId(data.session_id)
      } else {
        setInteractiveSessionId(null)
      }
      if (data.output) {
        setInteractiveOutput((prev) => (prev ? prev + '\n' : '') + data.output)
      }
      if (data.error) {
        setInteractiveOutput((prev) => (prev ? prev + '\n' : '') + `❌ ${data.error}`)
      }
      setIsRunning(keepAlive)
    } catch (err) {
      setInteractiveOutput((prev) => (prev ? prev + '\n' : '') + `❌ ${err instanceof Error ? err.message : '发送输入失败'}`)
    }
  }

  const handleSubmit = async () => {
    if (!exerciseId) return
    setSubmitLoading(true)
    try {
      // 如果当前有 AI 生成的题目，将其 test_cases 传给后端用于判题（否则回退原习题）
      const aiTestCases = problem?.test_cases?.length ? problem.test_cases : undefined
      const res = await learningApi.submitCode(
        exerciseId,
        currentCode,
        undefined,
        aiTestCases,
        problem?.reference_code,  // 标准答案，供后端 AI 评价参考
      )
      const d = res.data
      const newResults: TestCaseResult[] = d.results ?? []
      setResults((prev) => ({ ...prev, [exerciseId]: newResults }))
      setAllPassed(d.all_passed)
      setErrorSummary(d.error_summary || '')
      setAiReview(d.ai_review || '')
      if (d.all_passed) {
        if (!sessionStartRef.current) sessionStartRef.current = Date.now()
        const secs = Math.round((Date.now() - sessionStartRef.current) / 1000)
        success('🎉 全部通过', `用时 ${secs} 秒`)
      } else {
        const passed = newResults.filter((r) => r.passed).length
        success('提交完成', `通过 ${passed}/${newResults.length} 个测试用例`)
      }
    } catch (err) {
      toastError('提交失败', err instanceof Error ? err.message : '提交失败')
    } finally {
      setSubmitLoading(false)
    }
  }

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col overflow-hidden px-4">
      <PageHeader
        title="在线编程练习"
        subtitle={exercise.title}
        className="shrink-0"
        action={
          <Button variant="ghost" leftIcon={<ArrowLeft size={16} />} onClick={() => navigate('/coding')}>
            返回
          </Button>
        }
      />

      <div className="flex min-h-0 flex-1 gap-4 overflow-x-auto overflow-y-hidden pb-4 pt-2">
        {/* 左：题目面板（纯展示，无生成功能） */}
        <aside className="w-72 shrink-0 overflow-y-auto rounded-xl border border-line bg-white p-4 lg:w-80">
          {/* 原习题信息 */}
          <h2 className="text-15 font-semibold text-ink">{exercise.title}</h2>
          <div className="mt-1 flex items-center gap-2 text-13 text-ink-sub">
            <span className="rounded-full bg-grade-soft px-2 py-0.5 text-grade">{exercise.category}</span>
            <span className="text-amber-500">{'★'.repeat(Math.max(1, Math.min(5, exercise.difficulty)))}</span>
            <span className="text-ink-sub">{'☆'.repeat(5 - Math.max(1, Math.min(5, exercise.difficulty)))}</span>
          </div>

          {exercise.description && (
            <p className="mt-2 whitespace-pre-wrap text-14 leading-relaxed text-ink-sub">
              {exercise.description}
            </p>
          )}

          {(exercise.test_cases || []).filter((t) => !t.hidden).length > 0 && (
            <div className="mt-3">
              <div className="mb-1 text-13 font-medium text-ink">示例</div>
              {(exercise.test_cases || []).filter((t) => !t.hidden).map((ex, i) => (
                <div key={i} className="mb-1 rounded-lg bg-surface px-3 py-2 font-mono text-13 text-ink">
                  {ex.input ? <div>输入：{ex.input}</div> : null}
                  <div>输出：{ex.expected}</div>
                </div>
              ))}
            </div>
          )}

          {/* 如果有 AI 生成的题目，追加显示（只读） */}
          {problem && (
            <div className="mt-3 rounded-lg border border-grade/30 bg-grade-soft/40 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-13 font-medium text-ink">AI 生成题目：{problem.title}</span>
                {problem.difficulty && (
                  <span className="rounded-full bg-grade-soft px-2 py-0.5 text-12 text-grade">{problem.difficulty}</span>
                )}
              </div>
              {problem.description && (
                <p className="mt-1 whitespace-pre-wrap text-13 leading-relaxed text-ink-sub">{problem.description}</p>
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
                    {problem.hints.map((h, i) => <li key={i}>{h}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}
        </aside>

        {/* 中：编辑器 + 输出 */}
        <div className="flex min-w-[380px] flex-1 flex-col gap-4">
          <div className="flex min-h-[55vh] flex-1 flex-col overflow-hidden rounded-xl border border-line bg-white">
            {/* 编辑器工具栏 — 左上角放置运行/提交按钮 */}
            <div className="flex items-center justify-between border-b border-line px-3 py-2">
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleRun}
                  loading={isRunning}
                  leftIcon={<Play size={14} />}
                >
                  运行
                </Button>
                <Button
                  size="sm"
                  onClick={handleSubmit}
                  loading={submitLoading}
                  leftIcon={<Send size={14} />}
                >
                  提交
                </Button>
              </div>
              <span className="text-12 text-ink-sub">Python</span>
            </div>

            <CodeEditor value={currentCode} onChange={handleCodeChange} language="python" height="100%" />
          </div>

          {/* 交互式运行输出区（PyCharm 终端模式） */}
          <div className="flex min-h-[120px] flex-col overflow-hidden rounded-lg border border-line bg-white">
            <div className="flex items-center justify-between border-b border-line px-3 py-2">
              <span className="text-13 font-medium text-ink">运行输出</span>
              {(isRunning || interactiveSessionId) && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    if (interactiveSessionId) {
                      learningApi.killSession(interactiveSessionId)
                      setInteractiveSessionId(null)
                      setWaitingForInput(false)
                      setIsRunning(false)
                      setInteractiveOutput((prev) => (prev ? prev + '\n' : '') + '🛑 已终止')
                    }
                  }}
                >
                  🛑 停止
                </Button>
              )}
            </div>
            <div className="flex-1 overflow-auto p-3 font-mono text-13 leading-relaxed text-ink">
              {interactiveOutput
                ? interactiveOutput.split('\n').map((line, i) => (
                    <div key={i} className="whitespace-pre-wrap">
                      {line}
                    </div>
                  ))
                : <span className="text-ink-sub/50">运行代码以查看输出…</span>}
            </div>
            {waitingForInput && (
              <div className="flex shrink-0 items-center gap-2 border-t border-line px-3 py-2">
                <input
                  autoFocus
                  value={currentInput}
                  onChange={(e) => setCurrentInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSendInput()
                  }}
                  placeholder="输入后回车发送（模拟 input()）"
                  className="flex-1 rounded-md border border-line bg-surface px-2 py-1 font-mono text-13 text-ink outline-none"
                />
                <Button size="sm" onClick={handleSendInput}>
                  发送
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* 右：AI 学伴 + 测试结果 */}
        <div className="flex w-80 shrink-0 flex-col gap-4 lg:w-96">
          <AITutor
            exerciseId={exerciseId}
            code={currentCode}
            referenceCode={problem?.reference_code}
            className="min-h-0 flex-1"
          />
          <div className="shrink-0">
            <TestResults
              results={currentResults}
              allPassed={allPassed}
              aiReview={aiReview || undefined}
              errorSummary={errorSummary || undefined}
              className="w-full"
            />
          </div>
        </div>
      </div>
    </div>
  )
}
