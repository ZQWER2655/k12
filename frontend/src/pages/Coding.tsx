/**
 * 编程练习页（三栏）
 * - 左 ExerciseList（习题列表，星级难度）；中 CodeEditor + 运行/提交工具栏 + OutputPanel；右 TestResults + AITutor
 * - 运行 / 提交按钮绑定 learningApi.runCode / submitCode
 * - 支持 ?code=&lang= 预填（来自对话页「在编程中打开」）
 * - 仅用设计令牌、lucide 线性图标、framer-motion 动画
 */
import React, { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Play, CheckSquare, Code2, Terminal, Loader2 } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import type { GradeLevel } from '@/types'
import type { Exercise, TestCaseResult, GeneratedProblem } from '@/types/api'
import { learningApi } from '@/api/learning'
import PageContainer from '@/components/PageContainer'
import PageHeader from '@/components/PageHeader'
import ExerciseList from '@/components/coding/ExerciseList'
import OutputPanel from '@/components/coding/OutputPanel'
import TestResults from '@/components/coding/TestResults'
import AITutor from '@/components/coding/AITutor'
import ProblemPanel from '@/components/coding/ProblemPanel'
import Button from '@/components/Button'
import Badge from '@/components/Badge'
import Loading from '@/components/Loading'
import { cacheGet, cacheSet } from '@/lib/cache'

// Monaco 编辑器按需懒加载：进入编程页才加载，减少首屏体积；离开页面随组件卸载释放
const CodeEditor = React.lazy(() => import('@/components/coding/CodeEditor'))

export default function Coding() {
  const { user } = useAuth()
  const grade = (user?.grade_level ?? 'primary_low') as GradeLevel
  const [searchParams] = useSearchParams()
  const queryCode = searchParams.get('code')
  const queryLang = searchParams.get('lang')

  const [exercises, setExercises] = useState<Exercise[]>([])
  const [exercisesLoading, setExercisesLoading] = useState(true)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [activeExercise, setActiveExercise] = useState<Exercise | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)

  // [P2] 每个知识点独立的代码状态（按知识点 ID 隔离，避免切换时共享/重置）
  const [codes, setCodes] = useState<Record<string, string>>({})
  const [language, setLanguage] = useState(queryLang ?? 'python')

  // 编辑器内容：用户已写内容 > URL 预填（来自对话页「在编程中打开」）> 空（不预填模板）
  const currentCode = activeId
    ? (codes[activeId] ?? queryCode ?? '')
    : (queryCode ?? '')

  const [output, setOutput] = useState<string | undefined>(undefined)
  const [runError, setRunError] = useState<string | undefined>(undefined)
  const [timeUsed, setTimeUsed] = useState<number | undefined>(undefined)
  const [memoryUsed, setMemoryUsed] = useState<number | undefined>(undefined)
  const [runLoading, setRunLoading] = useState(false)

  const [results, setResults] = useState<TestCaseResult[]>([])
  const [allPassed, setAllPassed] = useState<boolean | undefined>(undefined)
  const [submitLoading, setSubmitLoading] = useState(false)

  // ③ AI 生成题目：状态 + localStorage 缓存（key 含用户ID）
  const [problems, setProblems] = useState<Record<string, GeneratedProblem>>({})
  const [problemSources, setProblemSources] = useState<Record<string, 'kb' | 'ai'>>({})
  const [generatingId, setGeneratingId] = useState<string | null>(null)
  const [genError, setGenError] = useState<string | undefined>(undefined)

  const problemKey = useCallback(
    (id: string) => `coding:problem:${user?.id ?? 'anon'}:${id}`,
    [user?.id],
  )

  // 加载习题列表（带短期内存缓存，避免重复请求）
  useEffect(() => {
    let alive = true
    setExercisesLoading(true)
    const cacheKey = `coding:exercises:${grade}`
    const cached = cacheGet<Exercise[]>(cacheKey)
    if (cached) {
      setExercises(cached)
      if (cached.length > 0 && !queryCode) {
        void selectExercise(cached[0].id)
      }
      setExercisesLoading(false)
      return
    }
    learningApi
      .getExercises(grade)
      .then((res) => {
        if (!alive) return
        cacheSet(cacheKey, res.data.exercises)
        setExercises(res.data.exercises)
        if (res.data.exercises.length > 0 && !queryCode) {
          void selectExercise(res.data.exercises[0].id)
        }
      })
      .catch(() => {
        if (alive) setExercises([])
      })
      .finally(() => {
        if (alive) setExercisesLoading(false)
      })
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grade])

  const selectExercise = useCallback(
    async (id: string) => {
      setActiveId(id)
      setDetailLoading(true)
      setResults([])
      setAllPassed(undefined)
      setGenError(undefined)
      setGeneratingId(null)
      // ③ 预加载已缓存的生成题目
      try {
        const raw = localStorage.getItem(problemKey(id))
        if (raw) setProblems((prev) => ({ ...prev, [id]: JSON.parse(raw) }))
      } catch {
        /* ignore */
      }
      try {
        const res = await learningApi.getExerciseById(id)
        const detail = res?.data?.exercise ?? (res?.data ?? undefined)
        // 详情接口可能不含 code_template，回退到已加载列表中同题数据，避免 undefined.code_template 崩溃
        const listEx = exercises.find((e) => e.id === id)
        const ex = { ...listEx, ...detail }
        setActiveExercise(ex)
        // 选中习题时不预填任何代码模板/起始代码，由用户自行编写（保留已写内容）
        setCodes((prev) => (id in prev ? prev : { ...prev, [id]: queryCode || '' }))
        setLanguage('python')
      } catch {
        setActiveExercise(null)
      } finally {
        setDetailLoading(false)
      }
    },
    [problemKey],
  )

  const handleRun = useCallback(async () => {
    setRunLoading(true)
    setOutput(undefined)
    setRunError(undefined)
    setTimeUsed(undefined)
    setMemoryUsed(undefined)
    try {
      const res = await learningApi.runCode(currentCode)
      const data = res.data
      setOutput(data.output || '')
      setRunError(data.error || undefined)
      setTimeUsed(data.time_used)
      setMemoryUsed(data.memory_used)
    } catch {
      setRunError('运行失败，请检查网络连接')
    } finally {
      setRunLoading(false)
    }
  }, [currentCode])

  const handleSubmit = useCallback(async () => {
    if (!activeId) return
    setSubmitLoading(true)
    setResults([])
    setAllPassed(undefined)
    try {
      const res = await learningApi.submitCode(activeId, currentCode)
      const data = res.data
      setResults(data.results)
      setAllPassed(data.all_passed)
    } catch {
      setRunError('提交失败，请稍后重试')
    } finally {
      setSubmitLoading(false)
    }
  }, [activeId, currentCode])

  // [P2] 编辑器内容变化时，仅更新当前知识点对应的代码
  const handleCodeChange = useCallback((value: string) => {
    if (activeId) setCodes((prev) => ({ ...prev, [activeId]: value }))
  }, [activeId])

  // ② AI 生成题目：调用后端并缓存
  const handleGenerate = useCallback(
    async (exercise: Exercise) => {
      setGeneratingId(exercise.id)
      setGenError(undefined)
      try {
        const res = await learningApi.generateProblem(exercise.id, exercise.title)
        const prob = res.data.problem
        setProblems((prev) => ({ ...prev, [exercise.id]: prob }))
        // 不把 AI 生成题目的 starter_code 注入编辑器，避免直接给出答案；
        // starter_code 仅作为题目参考在 ProblemPanel 中展示，由用户自行编写
        setProblemSources((prev) => ({
          ...prev,
          [exercise.id]: res.data.knowledge_used ? 'kb' : 'ai',
        }))
        try {
          localStorage.setItem(problemKey(exercise.id), JSON.stringify(prob))
        } catch {
          /* ignore */
        }
      } catch {
        setGenError('题目生成失败，请稍后重试')
      } finally {
        setGeneratingId(null)
      }
    },
    [problemKey],
  )

  return (
    <PageContainer animate>
      <PageHeader
        icon={<Code2 size={20} />}
        title="编程练习"
        subtitle={activeExercise ? activeExercise.title : '选择习题，动手编写并运行代码'}
        action={activeExercise ? <Badge tone="grade">{activeExercise.category}</Badge> : undefined}
      />

      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:h-[calc(100vh-13rem)]">
        {/* 左：习题列表 */}
        <aside className="shrink-0 overflow-hidden rounded-lg border border-line bg-white lg:w-72 lg:flex lg:flex-col lg:min-h-0">
          <div className="border-b border-line px-3 py-3 text-15 font-semibold text-ink">习题</div>
          <div className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
            <ExerciseList
              exercises={exercises}
              activeId={activeId ?? undefined}
              loading={exercisesLoading}
              onSelect={selectExercise}
            />
          </div>
        </aside>

        {/* 中：编辑器 + 运行/提交 + 输出 */}
        <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-3">
          <div className="flex items-center gap-2">
            <Button
              leftIcon={runLoading ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
              onClick={handleRun}
              disabled={runLoading}
            >
              {runLoading ? '运行中' : '运行'}
            </Button>
            <Button
              variant="secondary"
              leftIcon={submitLoading ? <Loader2 size={16} className="animate-spin" /> : <CheckSquare size={16} />}
              onClick={handleSubmit}
              disabled={submitLoading || !activeId}
            >
              {submitLoading ? '提交中' : '提交'}
            </Button>
            <span className="ml-auto text-13 text-ink-sub">{language}</span>
          </div>

          {activeExercise && (
              <ProblemPanel
                exercise={activeExercise}
                problem={activeId ? problems[activeId] ?? null : null}
                source={activeId ? problemSources[activeId] : undefined}
                generating={generatingId === activeId}
                genError={genError}
                onGenerate={handleGenerate}
                className="max-h-56 overflow-y-auto"
              />
          )}

          <div className="min-h-0 flex-1 overflow-hidden rounded-lg border border-line">
            <React.Suspense
              fallback={
                <div className="flex h-full items-center justify-center bg-white">
                  <Loading label="编辑器加载中…" />
                </div>
              }
            >
              <CodeEditor
                value={currentCode}
                onChange={handleCodeChange}
                language={language}
                height="100%"
                readOnly={detailLoading}
              />
            </React.Suspense>
          </div>

          {/* [布局优化] 运行输出固定 180px，内容超出时出现滚动条，不撑高页面 */}
          <div className="h-[180px] min-h-[180px] max-h-[180px] shrink-0">
            <OutputPanel
              output={output}
              error={runError}
              timeUsed={timeUsed}
              memoryUsed={memoryUsed}
              loading={runLoading}
              className="h-full"
            />
          </div>
        </section>

        {/* 右：AI 辅导（上半） + 判题结果（下半），两栏各 flex-1 等高 */}
        <aside className="flex shrink-0 flex-col gap-3 lg:w-80 lg:min-h-0">
          {activeId ? (
            <AITutor exerciseId={activeId} code={currentCode} className="min-h-0 flex-1" />
          ) : (
            <div className="card-base flex min-h-0 flex-1 flex-col items-center justify-center gap-2 p-card-y text-center">
              <Terminal size={26} className="text-grade" />
              <p className="text-15 font-medium text-ink">选择习题开始</p>
              <p className="text-13 text-ink-sub">从左侧挑选一道题，获取 AI 提示与讲解</p>
            </div>
          )}
          {/* [布局优化] 判题结果区与 AI 辅导区等高各占一半，内容超长内部滚动 */}
          <div className="flex min-h-0 flex-1 flex-col">
            <TestResults results={results ?? []} allPassed={allPassed} className="min-h-0 flex-1" />
          </div>
        </aside>
      </div>
    </PageContainer>
  )
}
