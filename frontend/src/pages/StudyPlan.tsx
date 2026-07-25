/**
 * AI 学习计划页面
 * 通过学习规划师智能体生成个性化学习计划
 */
import React, { useState } from 'react'
import { motion } from 'framer-motion'
import {
  CalendarClock,
  Sparkles,
  Send,
  Target,
  Clock,
  TrendingUp,
  RefreshCw,
} from 'lucide-react'
import PageContainer from '@/components/PageContainer'
import PageHeader from '@/components/PageHeader'
import SectionCard from '@/components/SectionCard'
import Badge from '@/components/Badge'
import Button from '@/components/Button'
import { chatApi } from '@/api/chat'
import { useToast } from '@/components/Toast'
import { cn } from '@/lib/cn'

const QUICK_PROMPTS = [
  '我是编程零基础，每天有1小时，帮我制定一周学习计划',
  '我已经学了Python基础，想入门机器学习，3个月规划',
  '准备参加算法竞赛，帮我制定2个月冲刺计划',
  '周末有较多时间，工作日只有30分钟，怎么安排？',
]

export default function StudyPlan() {
  const [input, setInput] = useState('')
  const [plan, setPlan] = useState('')
  const [loading, setLoading] = useState(false)
  const toast = useToast()

  const generatePlan = async (prompt?: string) => {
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
        { message: content, agent_type: 'study_planner' },
        (chunk) => {
          fullContent += chunk
          setPlan(fullContent)
        },
        (complete) => {
          setPlan(complete)
          setLoading(false)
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

  // 将 Markdown 简单渲染为带样式的段落
  const renderPlan = (text: string) => {
    return text.split('\n').map((line, i) => {
      if (line.startsWith('# ')) return <h1 key={i} className="mt-4 text-20 font-bold text-ink">{line.slice(2)}</h1>
      if (line.startsWith('## ')) return <h2 key={i} className="mt-3 text-17 font-semibold text-ink">{line.slice(3)}</h2>
      if (line.startsWith('### ')) return <h3 key={i} className="mt-2 text-15 font-semibold text-ink">{line.slice(4)}</h3>
      if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 text-14 text-ink-sub list-disc">{line.slice(2)}</li>
      if (line.match(/^\d+\./)) return <li key={i} className="ml-4 text-14 text-ink-sub list-decimal">{line.replace(/^\d+\.\s*/, '')}</li>
      if (line.startsWith('```')) return null
      if (line.trim() === '') return <div key={i} className="h-2" />
      return <p key={i} className="text-14 leading-relaxed text-ink-sub">{line}</p>
    })
  }

  return (
    <PageContainer animate>
      <PageHeader
        icon={<CalendarClock size={20} />}
        title="AI 学习计划"
        subtitle="智能诊断学习短板，量身定制每日/每周计划"
      />

      {/* 快捷输入 */}
      <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {QUICK_PROMPTS.map((prompt, i) => (
          <motion.button
            key={i}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            onClick={() => {
              setInput(prompt)
              generatePlan(prompt)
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
          onKeyDown={(e) => e.key === 'Enter' && generatePlan()}
          placeholder="描述你的学习情况、目标和可用时间..."
          className="flex-1 rounded-lg border border-line bg-white px-4 py-3 text-14 outline-none focus:border-primary"
        />
        <Button onClick={() => generatePlan()} loading={loading} leftIcon={<Send size={16} />}>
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
            <Button size="sm" variant="ghost" leftIcon={<RefreshCw size={14} />} onClick={() => generatePlan()} loading={loading}>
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
          <div className="prose max-w-none">
            {renderPlan(plan)}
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
    </PageContainer>
  )
}
