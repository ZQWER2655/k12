/**
 * AI 学习计划页面
 * - 按个人需求：通过学习规划师智能体（流式）生成个性化计划
 * - 按错题本：基于错题本薄弱点，调用 /error-book/weekly-plan 生成一周攻克计划
 */
import React, { useState, useRef } from 'react'
import { motion } from 'framer-motion'
import {
  CalendarClock,
  Sparkles,
  Send,
  Target,
  Clock,
  TrendingUp,
  RefreshCw,
  BookX,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import PageContainer from '@/components/PageContainer'
import PageHeader from '@/components/PageHeader'
import SectionCard from '@/components/SectionCard'
import Badge from '@/components/Badge'
import Button from '@/components/Button'
import { chatApi } from '@/api/chat'
import { errorBookApi, type WeeklyPlanResponse } from '@/api/errorBook'
import { useToast } from '@/components/Toast'
import { cn } from '@/lib/cn'
import { stripEmoji } from '@/utils/clean'

const QUICK_PROMPTS = [
  '我是编程零基础，每天有1小时，帮我制定一周学习计划',
  '我已经学了Python基础，想入门机器学习，3个月规划',
  '准备参加算法竞赛，帮我制定2个月冲刺计划',
  '周末有较多时间，工作日只有30分钟，怎么安排？',
]

export default function StudyPlan() {
  const [mode, setMode] = useState<'need' | 'errorbook'>('need')
  const [input, setInput] = useState('')
  const [plan, setPlan] = useState('')
  const [loading, setLoading] = useState(false)

  // 按错题本模式
  const [errorPlan, setErrorPlan] = useState<WeeklyPlanResponse | null>(null)
  const [errorLoading, setErrorLoading] = useState(false)

  const toast = useToast()
  // 学习时长计时：记录进入页面的时间点，生成计划时上报本段停留时长（秒）
  const sessionStartRef = useRef(Date.now())

  const generateByNeed = async (prompt?: string) => {
    const content = prompt ?? input
    if (!content.trim()) {
      toast.error('请输入你的学习需求')
      return
    }
    setLoading(true)
    setPlan('')
    try {
      let fullContent = ''
      await chatApi.sendMessageStream(
        { message: content, agent_type: 'study_planner', time_used: Math.floor((Date.now() - sessionStartRef.current) / 1000) },
        (chunk) => {
          fullContent += chunk
          setPlan(fullContent)
        },
        (complete) => {
          setPlan(complete)
          setLoading(false)
          sessionStartRef.current = Date.now()
        },
        (error) => {
          toast.error('生成失败', error.message)
          setLoading(false)
        },
      )
    } catch {
      toast.error('生成失败')
      setLoading(false)
    }
  }

  const generateByErrorBook = async () => {
    setErrorLoading(true)
    try {
      const res = await errorBookApi.weeklyPlan()
      setErrorPlan(res.data)
      if (!res.data.plan_markdown) {
        toast.info('错题本为空', res.data.message ?? '先去闯关或编程练习积累错题，再生成专属学习计划')
      }
    } catch {
      toast.error('生成学习计划失败')
    } finally {
      setErrorLoading(false)
    }
  }

  return (
    <PageContainer animate>
      <PageHeader
        icon={<CalendarClock size={20} />}
        title="AI 学习计划"
        subtitle="智能诊断学习短板，量身定制每日/每周计划"
      />

      {/* 模式切换：按个人需求 / 按错题本 */}
      <div className="mt-6 flex w-full max-w-md gap-1 rounded-lg bg-surface p-0.5">
        <button
          onClick={() => setMode('need')}
          className={cn(
            'flex flex-1 items-center justify-center gap-1.5 rounded-md py-2 text-14 font-medium transition-colors',
            mode === 'need' ? 'bg-white text-grade shadow-soft' : 'text-ink-sub',
          )}
        >
          <Sparkles size={15} />
          按个人需求
        </button>
        <button
          onClick={() => setMode('errorbook')}
          className={cn(
            'flex flex-1 items-center justify-center gap-1.5 rounded-md py-2 text-14 font-medium transition-colors',
            mode === 'errorbook' ? 'bg-white text-grade shadow-soft' : 'text-ink-sub',
          )}
        >
          <BookX size={15} />
          按错题本
        </button>
      </div>

      {mode === 'need' ? (
        <>
          {/* 快捷输入 */}
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {QUICK_PROMPTS.map((prompt, i) => (
              <motion.button
                key={i}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                onClick={() => {
                  setInput(prompt)
                  generateByNeed(prompt)
                }}
                className="flex items-start gap-2 rounded-lg border border-line bg-white p-3 text-left transition-all hover:border-grade hover:shadow-soft"
              >
                <Sparkles size={16} className="mt-0.5 shrink-0 text-grade" />
                <span className="text-13 text-ink-sub">{prompt}</span>
              </motion.button>
            ))}
          </div>

          {/* 输入框 */}
          <div className="mt-4 flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && generateByNeed()}
              placeholder="描述你的学习情况、目标和可用时间..."
              className="flex-1 rounded-lg border border-line bg-white px-4 py-3 text-14 outline-none focus:border-primary"
            />
            <Button onClick={() => generateByNeed()} loading={loading} leftIcon={<Send size={16} />}>
              生成计划
            </Button>
          </div>

          {/* 计划展示 */}
          <SectionCard
            title="AI 生成的学习计划"
            icon={<Target size={18} />}
            className="mt-section"
            action={
              plan && (
                <Button size="sm" variant="ghost" leftIcon={<RefreshCw size={14} />} onClick={() => generateByNeed()} loading={loading}>
                  重新生成
                </Button>
              )
            }
          >
            {loading && !plan ? (
              <div className="flex flex-col items-center py-12">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                >
                  <Sparkles size={32} className="text-grade" />
                </motion.div>
                <p className="mt-3 text-14 text-ink-sub">AI 学习规划师正在为你制定计划...</p>
              </div>
            ) : plan ? (
              <div>
                <PlanViewer markdown={stripEmoji(plan)} />
                {loading && <motion.span animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, repeat: Infinity }} className="inline-block">▋</motion.span>}
              </div>
            ) : (
              <div className="py-10 text-center">
                <CalendarClock size={32} className="mx-auto text-ink-sub" />
                <p className="mt-2 text-14 text-ink-sub">输入你的学习需求，AI 规划师将为你量身定制计划</p>
              </div>
            )}
          </SectionCard>

          {/* 功能说明 */}
          <div className="mt-section grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              { icon: Target, title: '学情诊断', desc: '分析当前水平与薄弱环节' },
              { icon: Clock, title: '时间规划', desc: '每日/每周/阶段性计划安排' },
              { icon: TrendingUp, title: '动态调整', desc: '根据完成情况自动优化' },
            ].map((f) => {
              const Icon = f.icon
              return (
                <div key={f.title} className="card-base flex items-center gap-3 p-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-grade-soft text-grade">
                    <Icon size={18} />
                  </span>
                  <div>
                    <p className="text-14 font-semibold text-ink">{f.title}</p>
                    <p className="text-12 text-ink-sub">{f.desc}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      ) : (
        <>
          <p className="mt-4 text-13 text-ink-sub">
            基于你的错题本薄弱点，AI 将量身定制一周攻克计划。错题越多、分布越清晰，计划越精准。
          </p>
          <div className="mt-3 flex items-center gap-2">
            <Button leftIcon={<BookX size={16} />} onClick={generateByErrorBook} loading={errorLoading}>
              根据错题本生成学习计划
            </Button>
          </div>

          {/* 薄弱点概览 */}
          {errorPlan && errorPlan.weak_points.length > 0 && (
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {errorPlan.weak_points.map((w) => (
                <div key={w.knowledge_point} className="card-base p-3">
                  <p className="text-14 font-semibold text-ink">{w.knowledge_point}</p>
                  <p className="mt-1 text-12 text-ink-sub">错 {w.total} 题 · 待复习 {w.unreviewed}</p>
                </div>
              ))}
            </div>
          )}

          <SectionCard
            title="一周学习计划"
            icon={<CalendarClock size={18} />}
            className="mt-4"
            action={
              errorPlan && errorPlan.plan_markdown ? (
                <Button size="sm" variant="ghost" leftIcon={<RefreshCw size={14} />} onClick={generateByErrorBook} loading={errorLoading}>
                  重新生成
                </Button>
              ) : undefined
            }
          >
            {errorPlan && errorPlan.plan_markdown ? (
              <div>
                <PlanViewer markdown={stripEmoji(errorPlan.plan_markdown)} />
                {errorPlan.fallback && (
                  <p className="mt-3 flex items-center gap-1 text-12 text-ink-sub">
                    <Badge tone="default">离线模板</Badge>
                    AI 暂不可用时，已按你的真实薄弱点生成规则化计划
                  </p>
                )}
              </div>
            ) : (
              <div className="py-10 text-center">
                <CalendarClock size={32} className="mx-auto text-grade" />
                <p className="mt-2 text-14 text-ink-sub">
                  {errorLoading ? 'AI 正在根据你的错题本制定一周计划...' : '点击上方按钮，AI 将根据你的错题薄弱点定制一周学习计划'}
                </p>
              </div>
            )}
          </SectionCard>
        </>
      )}
    </PageContainer>
  )
}

// 轻量 Markdown 渲染：支持 #/##/### 标题、-/* 列表、1. 有序列表与 **加粗**
function renderMarkdown(text: string) {
  return text.split('\n').map((line, i) => {
    if (line.startsWith('### ')) return <h3 key={i} className="mt-2 text-15 font-semibold text-ink">{renderInline(line.slice(4))}</h3>
    if (line.startsWith('## ')) return <h2 key={i} className="mt-3 text-17 font-semibold text-ink">{renderInline(line.slice(3))}</h2>
    if (line.startsWith('# ')) return <h1 key={i} className="mt-4 text-20 font-bold text-ink">{renderInline(line.slice(2))}</h1>
    if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-15 leading-relaxed text-ink-sub my-1">{renderInline(line.slice(2))}</li>
    if (line.match(/^\d+\./)) return <li key={i} className="ml-4 list-decimal text-15 leading-relaxed text-ink-sub my-1">{renderInline(line.replace(/^\d+\.\s*/, ''))}</li>
    if (line.startsWith('```') || line.trim() === '---') return null
    if (line.trim() === '') return <div key={i} className="h-2.5" />
    return <p key={i} className="text-15 leading-relaxed text-ink-sub my-1.5">{renderInline(line)}</p>
  })
}

function renderInline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g)
  return parts.map((p, i) =>
    p.startsWith('**') && p.endsWith('**') ? <strong key={i} className="font-semibold text-ink">{p.slice(2, -2)}</strong> : <span key={i}>{p}</span>,
  )
}

/**
 * 把学习计划 Markdown 按「## 」二级标题拆分为多个阶段小节，便于分页阅读。
 * 第一段（没有 ## 前缀）作为「计划概览」。
 */
function splitSections(md: string): { title: string; body: string }[] {
  const parts = md.split(/\n##\s+/)
  return parts.map((part, i) => {
    if (i === 0) {
      const t = part.trim().replace(/^#+\s*/, '')
      return { title: t || '计划概览', body: part }
    }
    const lines = part.split('\n')
    const title = lines[0].replace(/^#+\s*/, '').trim() || `阶段 ${i}`
    return { title, body: lines.slice(1).join('\n') }
  })
}

/**
 * 学习计划查看器：默认只显示当前阶段，提供阶段标签切换、上下翻页、
 * 以及「查看完整计划 / 收起」总开关，避免一整页密密麻麻。
 */
function PlanViewer({ markdown }: { markdown: string }) {
  const sections = splitSections(markdown)
  const [showAll, setShowAll] = useState(false)
  const [active, setActive] = useState(0)
  const total = sections.length

  // 单段内容直接展开，无需分页
  if (total <= 1) {
    return <div className="prose max-w-none">{renderMarkdown(markdown)}</div>
  }

  const current = sections[Math.min(active, total - 1)]

  if (showAll) {
    return (
      <div>
        <div className="prose max-w-none">{renderMarkdown(markdown)}</div>
        <div className="mt-3 flex justify-center">
          <Button size="sm" variant="ghost" leftIcon={<ChevronUp size={14} />} onClick={() => setShowAll(false)}>
            收起
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div>
      {/* 阶段标签 */}
      <div className="mb-3 flex flex-wrap gap-1.5">
        {sections.map((s, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setActive(i)}
            className={cn(
              'rounded-full px-3 py-1 text-13 font-medium transition-colors',
              i === active ? 'bg-grade text-white' : 'bg-surface text-ink-sub hover:bg-grade-soft',
            )}
          >
            {i + 1}. {s.title}
          </button>
        ))}
      </div>
      {/* 当前阶段内容 */}
      <div className="prose max-w-none">{renderMarkdown(current.body)}</div>
      {/* 翻页 + 查看完整计划 */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <Button
          size="sm"
          variant="ghost"
          leftIcon={<ChevronLeft size={14} />}
          disabled={active === 0}
          onClick={() => setActive((v) => Math.max(0, v - 1))}
        >
          上一阶段
        </Button>
        <span className="text-13 text-ink-sub">第 {Math.min(active, total - 1) + 1} / {total} 阶段</span>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="ghost"
            rightIcon={<ChevronRight size={14} />}
            disabled={active === total - 1}
            onClick={() => setActive((v) => Math.min(total - 1, v + 1))}
          >
            下一阶段
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setShowAll(true)}>
            查看完整计划
          </Button>
        </div>
      </div>
    </div>
  )
}
