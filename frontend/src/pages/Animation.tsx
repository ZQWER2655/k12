/**
 * 动画演示页（算法可视化）
 * [G-04 动画差异化] 渲染按动画 id -> viz 注册表分发，每个算法使用原理相符的独立渲染器，
 * 不再共用"冒泡/二分"单一模板。三栏布局与分步播放器保持不变。
 */
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  ArrowLeft,
  BookOpen,
  Clock,
  GraduationCap,
  Layers,
  Loader2,
  Network,
  Search,
  Sparkles,
  Tag,
} from 'lucide-react'
import { animationApi, type Category, type AnimationItem } from '@/api/animation'
import AnimationControls from '@/components/animation/AnimationControls'
import ConceptCard from '@/components/animation/ConceptCard'
import NeuralNetworkViz from '@/components/animation/NeuralNetworkViz'
import SortBars from '@/components/animation/SortBars'
import HeapViz from '@/components/animation/HeapViz'
import { LinearSearchViz, BinarySearchViz } from '@/components/animation/SearchViz'
import {
  MLTrainingViz,
  DataFlowViz,
  CNNViz,
  RNNViz,
  DecisionTreeViz,
  KMeansViz,
} from '@/components/animation/ConceptViz'
import type { NetStructure } from '@/components/animation/NeuralNetworkViz'
import { buildVizFrames } from '@/utils/animationFrames'
import { cn } from '@/lib/cn'

interface AnimationStep {
  step: number
  text: string
}
interface AnimationDetail {
  id: string
  title: string
  category: string
  subcategory: string
  description: string
  difficulty?: string
  grade_level?: string
  duration?: number
  tags?: string[]
  steps?: AnimationStep[]
  data?: number[]
  target?: number
  structure?: NetStructure
  viz?: string
  type?: string
}
function ExplanationTab({
  explaining,
  explanation,
}: {
  explaining: boolean
  explanation: { title: string; content: string; key_points: string[] } | null
}) {
  if (explaining) {
    return (
      <div className="flex items-center gap-2 text-14 text-ink-sub">
        <Loader2 size={16} className="animate-spin text-primary" /> 正在生成分步讲解…
      </div>
    )
  }
  if (!explanation) {
    return <div className="text-14 text-ink-sub">点击「生成分步讲解」获取按年级定制的解说。</div>
  }
  return (
    <div className="space-y-3">
      <h4 className="text-15 font-semibold text-ink">{explanation.title}</h4>
      <div className="prose prose-sm max-w-none whitespace-pre-wrap text-14 leading-relaxed text-ink-sub">
        {explanation.content}
      </div>
      <div className="flex flex-wrap gap-2 pt-1">
        {explanation.key_points.map((kp, i) => (
          <span key={i} className="rounded-full bg-grade-soft px-2.5 py-1 text-12 font-medium text-grade">
            {kp}
          </span>
        ))}
      </div>
    </div>
  )
}

function Animation() {
  const { id } = useParams()
  const [selectedId, setSelectedId] = useState<string | null>(id ?? null)
  const [detail, setDetail] = useState<AnimationDetail | null>(null)
  const [loading, setLoading] = useState(false)
  const [category, setCategory] = useState<string>('algorithm')
  const [subcategory, setSubcategory] = useState<string>('sorting')
  const [categories, setCategories] = useState<Category[]>([])
  const [items, setItems] = useState<AnimationItem[]>([])
  const [current, setCurrent] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [activeTab, setActiveTab] = useState<'concept' | 'explain'>('concept')
  const [explain, setExplain] = useState<string>('')
  const [explaining, setExplaining] = useState(false)
  const [explanation, setExplanation] = useState<{ title: string; content: string; key_points: string[] } | null>(null)
  const timerRef = useRef<number | null>(null)

  const built = useMemo(() => (detail ? buildVizFrames(detail) : null), [detail])
  const totalFrames = built ? built.frames.length : 0

  const selectAnimation = (a: AnimationItem) => {
    setCategory(a.category)
    setSelectedId(a.id)
    setDetail(null)
    setCurrent(0)
    setPlaying(false)
    setExplain('')
    setExplanation(null)
  }

  // 加载分类（左栏一级菜单）
  useEffect(() => {
    let active = true
    animationApi
      .getCategories()
      .then((res) => {
        if (!active) return
        setCategories(res.data.categories)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  // 加载当前分类+子分类下的动画列表（左栏二级列表）
  useEffect(() => {
    let active = true
    animationApi
      .getAnimationList(category, subcategory)
      .then((res) => {
        if (active) setItems(res.data.animations)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [category, subcategory])

  // 加载选中动画的详情
  useEffect(() => {
    let active = true
    const load = async () => {
      if (!selectedId) return
      setLoading(true)
      try {
        const detailRes = await animationApi.getAnimation(selectedId)
        if (!active) return
        setDetail(detailRes.data.animation)
      } catch (e) {
        console.error(e)
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [selectedId])

  useEffect(() => {
    setCurrent(0)
  }, [detail])

  useEffect(() => {
    if (timerRef.current) window.clearInterval(timerRef.current)
    if (playing && totalFrames > 0) {
      timerRef.current = window.setInterval(() => {
        setCurrent((c) => {
          if (c >= totalFrames - 1) {
            setPlaying(false)
            return c
          }
          return c + 1
        })
      }, 900 / speed)
    }
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current)
    }
  }, [playing, speed, totalFrames])

  const handleExplain = async () => {
    if (!detail) return
    setActiveTab('explain')
    setExplaining(true)
    try {
      const res = await animationApi.generateExplanation(detail.id, detail.grade_level)
      setExplanation({
        title: res.data.title ?? '分步讲解',
        content: res.data.content ?? '',
        key_points: res.data.key_points ?? [],
      })
    } catch (e) {
      setExplanation({
        title: '分步讲解',
        content: '暂时无法生成讲解，请稍后重试。',
        key_points: [],
      })
    } finally {
      setExplaining(false)
    }
  }

  const renderStage = () => {
    if (!built || !detail) return null
    const idx = Math.min(current, built.frames.length - 1)
    switch (built.viz) {
      case 'bubble':
      case 'selection':
      case 'insertion':
      case 'quick':
      case 'merge':
        return <SortBars frames={built.frames} current={idx} />
      case 'heap':
        return <HeapViz frames={built.frames} current={idx} />
      case 'linear':
        return <LinearSearchViz frames={built.frames} current={idx} data={detail.data ?? []} target={detail.target ?? 0} />
      case 'binary':
        return <BinarySearchViz frames={built.frames} current={idx} />
      case 'neural-network':
        return (
          <NeuralNetworkViz
            structure={detail.structure ?? { input_nodes: 3, hidden_layers: [4], output_nodes: 2 }}
            highlight={(built.frames[idx] as { highlight: { layer: number; index: number } | null }).highlight}
          />
        )
      case 'ml-training':
        return <MLTrainingViz frames={built.frames} current={idx} />
      case 'data-flow':
        return <DataFlowViz frames={built.frames} current={idx} />
      case 'cnn':
        return <CNNViz frames={built.frames} current={idx} />
      case 'rnn':
        return <RNNViz frames={built.frames} current={idx} />
      case 'decision-tree':
        return <DecisionTreeViz frames={built.frames} current={idx} />
      case 'kmeans':
        return <KMeansViz frames={built.frames} current={idx} />
      default:
        return null
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      {/* 顶部导航 */}
      <div className="mb-4 flex items-center gap-3">
        <button
          onClick={() => {
            setSelectedId(null)
            setDetail(null)
            setCurrent(0)
            setPlaying(false)
          }}
          className="flex items-center gap-1 rounded-lg border border-line px-3 py-1.5 text-14 text-ink-sub transition-colors hover:bg-slate-50"
        >
          <ArrowLeft size={16} /> 返回
        </button>
        <h1 className="text-18 font-semibold text-ink">动画演示 · 算法可视化</h1>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[260px_1fr_360px]">
        {/* 左：算法列表 */}
        <div className="rounded-xl border border-line bg-white p-3">
          <div className="mb-2 flex items-center gap-2 px-1 text-13 font-medium text-ink-sub">
            <Layers size={15} /> 算法分类
          </div>
          <div className="flex flex-col gap-1">
            {(categories.length > 0
              ? categories
              : [
                  { id: 'algorithm', name: '算法演示', subcategories: [] },
                  { id: 'concept', name: '概念演示', subcategories: [] },
                ]
            ).map((cat) => (
              <button
                key={cat.id}
                onClick={() => {
                  setCategory(cat.id)
                  const firstSub = cat.subcategories?.[0]?.id ?? ''
                  setSubcategory(firstSub)
                }}
                className={cn(
                  'rounded-lg px-3 py-2 text-left text-14 transition-colors',
                  category === cat.id ? 'bg-grade-soft font-medium text-grade' : 'text-ink-sub hover:bg-slate-50',
                )}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* 子分类（二级标签） */}
          <div className="mt-3 flex flex-wrap gap-1">
            {categories
              .find((c) => c.id === category)
              ?.subcategories.map((sub) => (
                <button
                  key={sub.id}
                  onClick={() => setSubcategory(sub.id)}
                  className={cn(
                    'rounded-full px-2.5 py-1 text-12 transition-colors',
                    subcategory === sub.id
                      ? 'bg-grade text-white'
                      : 'bg-slate-100 text-ink-sub hover:bg-slate-200',
                  )}
                >
                  {sub.name}
                </button>
              ))}
          </div>

          {/* 动画列表（可点击选择） */}
          <div className="mt-3 space-y-1">
            {items.map((item) => (
              <button
                key={item.id}
                onClick={() => selectAnimation(item)}
                className={cn(
                  'w-full rounded-lg px-3 py-2 text-left text-13 transition-colors',
                  selectedId === item.id
                    ? 'bg-grade-soft font-medium text-grade'
                    : 'text-ink-sub hover:bg-slate-50',
                )}
              >
                {item.title}
              </button>
            ))}
            {items.length === 0 && !loading && (
              <div className="px-2 py-3 text-13 text-ink-sub">该分类下暂无动画</div>
            )}
          </div>
        </div>

        {/* 中：可视化舞台 */}
        <div className="rounded-xl border border-line bg-white p-5">
          {!detail ? (
            <div className="flex h-72 items-center justify-center text-ink-sub">
              <Search size={28} className="mr-2 opacity-50" /> 请选择一个算法
            </div>
          ) : (
            <>
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-1 rounded-full bg-grade-soft px-2.5 py-1 text-12 font-medium text-grade">
                  <Network size={13} /> {detail.category === 'algorithm' ? '算法演示' : '概念演示'}
                </span>
                <span className="text-17 font-semibold text-ink">{detail.title}</span>
                {detail.grade_level && (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-12 text-ink-sub">{detail.grade_level}</span>
                )}
                {detail.difficulty && (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-12 text-ink-sub">
                    {detail.difficulty === 'easy' ? '简单' : detail.difficulty === 'medium' ? '中等' : '困难'}
                  </span>
                )}
                {detail.duration && (
                  <span className="flex items-center gap-1 text-12 text-ink-sub">
                    <Clock size={13} /> {detail.duration}s
                  </span>
                )}
              </div>

              <div className="rounded-xl border border-line bg-slate-50/60 p-4">
                {renderStage()}
              </div>

              {/* 分步播放器（复用现有 AnimationControls） */}
              <div className="mt-4">
                <AnimationControls
                  playing={playing}
                  onPlay={() => setPlaying(true)}
                  onPause={() => setPlaying(false)}
                  onStepForward={() => setCurrent((c) => Math.min(totalFrames - 1, c + 1))}
                  onStepBack={() => setCurrent((c) => Math.max(0, c - 1))}
                  onReset={() => {
                    setCurrent(0)
                    setPlaying(false)
                  }}
                  speed={speed}
                  onSpeedChange={setSpeed}
                  currentStep={current}
                  totalSteps={totalFrames}
                  disabled={!detail || totalFrames === 0}
                />
              </div>
            </>
          )}
        </div>

        {/* 右：概念原理 / 分步讲解 */}
        <div className="rounded-xl border border-line bg-white p-5">
          <div className="mb-4 flex gap-2">
            <button
              onClick={() => setActiveTab('concept')}
              className={cn(
                'flex flex-1 items-center justify-center gap-1 rounded-lg px-3 py-2 text-14 transition-colors',
                activeTab === 'concept' ? 'bg-grade-soft font-medium text-grade' : 'text-ink-sub hover:bg-slate-50',
              )}
            >
              <BookOpen size={15} /> 概念原理
            </button>
            <button
              onClick={() => setActiveTab('explain')}
              className={cn(
                'flex flex-1 items-center justify-center gap-1 rounded-lg px-3 py-2 text-14 transition-colors',
                activeTab === 'explain' ? 'bg-grade-soft font-medium text-grade' : 'text-ink-sub hover:bg-slate-50',
              )}
            >
              <GraduationCap size={15} /> 分步讲解
            </button>
          </div>

          {activeTab === 'concept' ? (
            detail ? (
              <ConceptCard
                concept={detail}
                activeStep={
                  detail.steps && detail.steps.length > 0
                    ? Math.min(current, detail.steps.length - 1)
                    : undefined
                }
              />
            ) : (
              <div className="text-14 text-ink-sub">请选择一个动画查看概念原理。</div>
            )
          ) : (
            <ExplanationTab explaining={explaining} explanation={explanation} />
          )}

          {activeTab === 'explain' && (
            <button
              onClick={handleExplain}
              disabled={explaining}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-grade px-4 py-2.5 text-14 font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              <Sparkles size={16} /> {explaining ? '生成中…' : '生成分步讲解'}
            </button>
          )}

          {detail?.tags && detail.tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-3">
              {detail.tags.map((t, i) => (
                <span key={i} className="flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-12 text-ink-sub">
                  <Tag size={11} /> {t}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Animation
