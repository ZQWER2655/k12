/**
 * 在线编程练习 - 选题页
 * 顶部可返回首页；左侧题目列表，右侧题目详情与示例。
 * 点击「去做题」跳转至 /coding/practice?exerciseId=xxx（真正的做题工作台）。
 */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageContainer from '@/components/PageContainer'
import PageHeader from '@/components/PageHeader'
import Button from '@/components/Button'
import ExerciseList from '@/components/coding/ExerciseList'
import ProblemPanel from '@/components/coding/ProblemPanel'
import { learningApi } from '@/api/learning'
import type { Exercise, GeneratedProblem } from '@/types/api'

const CACHE_PREFIX = 'k12_problem_v1_'

export default function Coding() {
  const navigate = useNavigate()

  const [exercises, setExercises] = useState<Exercise[]>([])
  const [listLoading, setListLoading] = useState(true)
  const [activeId, setActiveId] = useState<string | null>(null)

  const [exercise, setExercise] = useState<Exercise | null>(null)
  /** 按 exerciseId 存储的 AI 题目缓存（内存层，与 localStorage 同步） */
  const [problemMap, setProblemMap] = useState<Record<string, GeneratedProblem>>({})
  const [generatingId, setGeneratingId] = useState<string | null>(null)
  const [genErrorMap, setGenErrorMap] = useState<Record<string, string>>({})
  const [sourceMap, setSourceMap] = useState<Record<string, 'kb' | 'ai'>>({})

  /** 当前激活知识点的 AI 题（从 map 中取） */
  const problem = activeId ? (problemMap[activeId] ?? null) : null
  const generating = generatingId === activeId
  const genError = activeId ? (genErrorMap[activeId] ?? null) : null
  const source = activeId ? sourceMap[activeId] : undefined

  useEffect(() => {
    const load = async () => {
      try {
        const res = await learningApi.getExercises()
        setExercises(res.data.exercises)
      } catch (err) {
        console.error('加载题目失败', err)
      } finally {
        setListLoading(false)
      }
    }
    load()
  }, [])

  const selectExercise = (id: string) => {
    setActiveId(id)
    // 不再清空 problem！从 localStorage 尝试恢复该知识点的 AI 缓存
    try {
      const cached = localStorage.getItem(CACHE_PREFIX + id)
      if (cached) {
        const parsed = JSON.parse(cached) as GeneratedProblem
        setProblemMap((prev) => ({ ...prev, [id]: parsed }))
        setSourceMap((prev) => ({ ...prev, [id]: 'kb' }))
      }
      // genError 不需要恢复（切换后再看就没意义了）
    } catch {
      // 缓存读取失败则忽略，保持现状
    }
    const found = exercises.find((e) => e.id === id)
    setExercise(found ?? null)
  }

  const handleGenerate = async (ex?: Exercise | null) => {
    const target = ex ?? exercise
    if (!target) return
    setGeneratingId(target.id)
    setGenErrorMap((prev) => {
      const next = { ...prev }
      delete next[target.id]
      return next
    })
    try {
      // 【修复】移除缓存短路逻辑：每次点击都重新调 API 生成新题目
      // 旧的缓存会在新结果返回后被覆盖（见下方 localStorage.setItem）
      const res = await learningApi.generateProblem(target.id, target.title)
      if (res.data.problem) {
        setProblemMap((prev) => ({ ...prev, [target.id]: res.data.problem }))
        setSourceMap((prev) => ({ ...prev, [target.id]: res.data.knowledge_used ? 'kb' : 'ai' }))
        // 更新缓存为最新生成的题目
        const cacheKey = CACHE_PREFIX + target.id
        localStorage.setItem(cacheKey, JSON.stringify(res.data.problem))
      }
    } catch (err) {
      setGenErrorMap((prev) => ({ ...prev, [target.id]: err instanceof Error ? err.message : '生成失败' }))
    } finally {
      setGeneratingId(null)
    }
  }

  const goPractice = () => {
    if (activeId) navigate(`/coding/practice?exerciseId=${activeId}`)
  }

  return (
    <PageContainer>
      <PageHeader
        title="在线编程练习"
        subtitle="选择一道题目，查看题意与示例，再进入工作台写代码"
        action={
          <Button variant="secondary" onClick={() => navigate('/home')}>
            回首页
          </Button>
        }
      />

      <div className="mt-6 flex gap-6 lg:h-[calc(100vh-13rem)]">
        {/* 左侧：题目列表 */}
        <div className="flex w-72 shrink-0 flex-col overflow-hidden rounded-xl border border-line bg-white">
          <ExerciseList
            exercises={exercises}
            activeId={activeId ?? undefined}
            loading={listLoading}
            onSelect={selectExercise}
          />
        </div>

        {/* 右侧：题目详情 + 去做题 */}
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          {exercise ? (
            <ProblemPanel
              exercise={exercise}
              problem={problem}
              generating={generating}
              genError={genError ?? undefined}
              source={source}
              onGenerate={handleGenerate}
              className="min-h-0 flex-1"
            />
          ) : (
            <div className="flex min-h-0 flex-1 items-center justify-center rounded-xl border border-line bg-white text-14 text-ink-sub">
              从左侧选择一道题目开始
            </div>
          )}
          <div className="flex shrink-0 justify-end">
            <Button onClick={goPractice} disabled={!activeId || !problem}>
              去做题 →
            </Button>
          </div>
        </div>
      </div>
    </PageContainer>
  )
}
