/**
 * AI 辅导面板（编程域）
 * - 请求提示（getHint）与知识点讲解（getExplanation）
 * - 提示用 Lightbulb 图标，讲解用 BookOpen 图标；触发按钮用学段色浅底
 * - 加载转圈（Loader2），错误用柔和 red（AlertCircle）
 * - 内容展开用 framer-motion 高度/透明度过渡，纯设计令牌驱动
 */
import React, { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Lightbulb, BookOpen, Loader2, AlertCircle, Sparkles } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { learningApi } from '@/api/learning'
import type { ExplanationResponse } from '@/types/api'
import { cn } from '@/lib/cn'

export interface AITutorProps {
  exerciseId: string
  code?: string
  referenceCode?: string  // 标准答案，供 AI 提示参考（避免剧透完整答案）
  className?: string
}

interface HintState {
  hint: string
  type: string
}

interface ExplanationState {
  concept: string
  explanation: string
  example: string
}

// 与后端 coding_service.get_ai_hint 实际返回的 type 对齐
const TYPE_LABEL: Record<string, string> = {
  ai: 'AI 提示',
  error_analysis: '代码分析',
  general: '通用提示',
}

export default function AITutor({ exerciseId, code, referenceCode, className }: AITutorProps) {
  const [hint, setHint] = useState<HintState | null>(null)
  const [explanation, setExplanation] = useState<ExplanationState | null>(null)
  const [loadingHint, setLoadingHint] = useState(false)
  const [loadingExplanation, setLoadingExplanation] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const requestHint = useCallback(async () => {
    setLoadingHint(true)
    setError(null)
    try {
      const res = await learningApi.getHint(exerciseId, code, referenceCode)
      const data = res.data
      // 后端实际返回 { hint, type }，无 success 字段
      if (data?.hint) {
        setHint({ hint: data.hint, type: data.type })
      } else {
        setError('暂时无法获取提示，请稍后再试')
      }
    } catch (err: unknown) {
      const detail = (
        err as { response?: { data?: { detail?: string } } }
      )?.response?.data?.detail
      setError(detail || '网络异常，提示获取失败')
    } finally {
      setLoadingHint(false)
    }
  }, [exerciseId, code])

  const requestExplanation = useCallback(async () => {
    setLoadingExplanation(true)
    setError(null)
    try {
      const res: ExplanationResponse = (await learningApi.getExplanation(exerciseId)).data
      // 后端实际返回 { explanation }，无 success 字段
      if (res?.explanation) {
        setExplanation(res.explanation)
      } else {
        setError('暂时无法获取讲解，请稍后再试')
      }
    } catch (err: unknown) {
      const detail = (
        err as { response?: { data?: { detail?: string } } }
      )?.response?.data?.detail
      setError(detail || '网络异常，讲解获取失败')
    } finally {
      setLoadingExplanation(false)
    }
  }, [exerciseId])

  // [布局优化] Tab 切换：点击 Tab 按钮同时切换显示并（首次）拉取对应内容，避免两块内容纵向堆叠
  const [activeAiTab, setActiveAiTab] = useState<'hint' | 'explanation'>('hint')
  const handleTab = useCallback(
    (tab: 'hint' | 'explanation') => {
      setActiveAiTab(tab)
      // 【修复】每次点击都重新请求，支持无限次重新生成 AI 内容
      if (tab === 'hint') void requestHint()
      if (tab === 'explanation') void requestExplanation()
    },
    [requestHint, requestExplanation],  // 依赖数组简化（不再依赖 hint/explanation/loading 状态）
  )

  // [布局优化] Tab 按钮基础样式：选中实心填充，未选中描边
  const tabBase =
    'flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-13 font-medium transition-colors duration-200'
  const tabActive = 'bg-grade text-white border border-grade'
  const tabInactive = 'border border-line bg-white text-grade hover:bg-grade-soft'

  return (
    <div className={cn('flex h-full min-h-0 flex-col gap-3 rounded-lg border border-line bg-white p-4', className)}>
      <div className="flex shrink-0 items-center gap-2">
        <Sparkles size={16} className="text-grade" />
        <span className="text-15 font-semibold text-ink">AI 辅导</span>
      </div>

      {/* [布局优化] 两个按钮像 Tab 一样并列，等宽、点击切换共享内容区 */}
      <div className="flex shrink-0 gap-2">
        <button
          type="button"
          onClick={() => handleTab('hint')}
          disabled={loadingHint}  // 加载中禁用防止连击
          className={cn(tabBase, activeAiTab === 'hint' ? tabActive : tabInactive)}
        >
          {loadingHint ? <Loader2 size={14} className="animate-spin" /> : <Lightbulb size={14} />}
          {loadingHint ? '获取中…' : '请求提示'}
        </button>
        <button
          type="button"
          onClick={() => handleTab('explanation')}
          disabled={loadingExplanation}  // 加载中禁用防止连击
          className={cn(tabBase, activeAiTab === 'explanation' ? tabActive : tabInactive)}
        >
          {loadingExplanation ? <Loader2 size={14} className="animate-spin" /> : <BookOpen size={14} />}
          {loadingExplanation ? '讲解中…' : '知识点讲解'}
        </button>
      </div>

      <AnimatePresence>
        {error && (
          <motion.div
            key="error"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="flex shrink-0 items-center gap-1.5 overflow-hidden rounded-lg bg-red-50 px-3 py-2 text-13 text-red-500"
          >
            <AlertCircle size={14} className="shrink-0" />
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      {/* [布局优化] 共享内容区：只渲染当前选中 Tab 的内容，flex:1 + 滚动 */}
      <div className="min-h-0 flex-1 overflow-y-auto rounded-lg border border-line bg-surface p-3">
        {activeAiTab === 'hint' ? (
          loadingHint ? (
            <div className="flex items-center gap-2 text-13 text-ink-sub">
              <Loader2 size={14} className="animate-spin" />
              正在获取提示…
            </div>
          ) : hint ? (
            <div>
              <div className="mb-1 flex items-center gap-1.5">
                <Lightbulb size={14} className="text-grade" />
                <span className="text-13 font-semibold text-ink">
                  提示{TYPE_LABEL[hint.type] ? ` · ${TYPE_LABEL[hint.type]}` : ''}
                </span>
              </div>
              <p className="whitespace-pre-wrap text-13 leading-relaxed text-ink-sub">{hint.hint}</p>
            </div>
          ) : (
            <p className="text-13 text-ink-sub">点击「请求提示」获取解题思路</p>
          )
        ) : loadingExplanation ? (
          <div className="flex items-center gap-2 text-13 text-ink-sub">
            <Loader2 size={14} className="animate-spin" />
            正在获取讲解…
          </div>
        ) : explanation ? (
          <div>
            <div className="mb-1 flex items-center gap-1.5">
              <BookOpen size={14} className="text-grade" />
              <span className="text-13 font-semibold text-ink">{explanation.concept}</span>
            </div>
            <div className="markdown-body text-13 leading-relaxed text-ink-sub [&_h1]:text-base [&_h1]:font-semibold [&_h2]:text-15 [&_h2]:font-semibold [&_h3]:text-14 [&_h3]:font-semibold [&_p]:my-1 [&_ul]:my-1 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:my-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-0.5 [&_code]:rounded [&_code]:bg-white [&_code]:px-1 [&_pre]:my-2 [&_pre]:overflow-auto [&_pre]:rounded-lg [&_pre]:bg-white [&_pre]:p-2 [&_strong]:font-semibold">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {explanation.explanation}
              </ReactMarkdown>
            </div>
            {explanation.example && (
              <pre className="mt-2 overflow-auto rounded-lg bg-white p-2 font-mono text-13 leading-relaxed text-ink">
                {explanation.example}
              </pre>
            )}
          </div>
        ) : (
          <p className="text-13 text-ink-sub">点击「知识点讲解」查看概念详解</p>
        )}
      </div>
    </div>
  )
}
