/**
 * 错题本页面
 * 两个标签页：我的错题（列表+筛选+添加）、错题复习（专项练习生成）
 */
import React, { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  BookX,
  Plus,
  Trash2,
  CheckCircle2,
  Search,
  RefreshCw,
  AlertCircle,
  Lightbulb,
  Target,
  StickyNote,
  Sparkles,
  BookOpen,
} from 'lucide-react'
import PageContainer from '@/components/PageContainer'
import PageHeader from '@/components/PageHeader'
import SectionCard from '@/components/SectionCard'
import Badge from '@/components/Badge'
import Button from '@/components/Button'
import {
  errorBookApi,
  type ErrorItem,
  type ErrorStats,
  type PracticeItem,
  type DailyPracticeResponse,
  type PracticeQuestion,
} from '@/api/errorBook'
import { useToast } from '@/components/Toast'
import { cn } from '@/lib/cn'

const ERROR_TYPE_LABELS: Record<string, string> = {
  concept: '概念错误',
  careless: '粗心大意',
  method: '方法错误',
  unknown: '未分类',
}

const SOURCE_LABELS: Record<string, string> = {
  quiz: '闯关测验',
  coding: '编程练习',
  chat: 'AI对话',
  manual: '手动添加',
}

export default function ErrorBook() {
  const [tab, setTab] = useState<'list' | 'review' | 'daily'>('list')
  const [items, setItems] = useState<ErrorItem[]>([])
  const [stats, setStats] = useState<ErrorStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<{ reviewed?: boolean; keyword?: string }>({})
  const [showAdd, setShowAdd] = useState(false)
  const [practice, setPractice] = useState<PracticeItem[]>([])
  const [practiceLoading, setPracticeLoading] = useState(false)
  const [daily, setDaily] = useState<DailyPracticeResponse | null>(null)
  const [dailyLoading, setDailyLoading] = useState(false)
  const toast = useToast()

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [listRes, statsRes] = await Promise.all([
        errorBookApi.list(filter),
        errorBookApi.stats(),
      ])
      setItems(listRes.data)
      setStats(statsRes.data)
    } catch {
      toast.error('加载失败', '请检查网络后重试')
    } finally {
      setLoading(false)
    }
  }, [filter, toast])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleDelete = async (id: string) => {
    try {
      await errorBookApi.delete(id)
      setItems((prev) => prev.filter((i) => i.id !== id))
      toast.success('已删除')
      loadData()
    } catch {
      toast.error('删除失败')
    }
  }

  const handleMarkReviewed = async (id: string) => {
    try {
      await errorBookApi.markReviewed(id)
      toast.success('已标记为已复习')
      loadData()
    } catch {
      toast.error('操作失败')
    }
  }

  const handleGeneratePractice = async () => {
    setPracticeLoading(true)
    try {
      const res = await errorBookApi.generateReview(10)
      setPractice(res.data.practice_items)
      if (res.data.total === 0) {
        toast.info('暂无需要复习的错题', '去闯关或编程练习积累错题吧')
      }
    } catch {
      toast.error('生成失败')
    } finally {
      setPracticeLoading(false)
    }
  }

  const handleDailyPractice = async () => {
    setDailyLoading(true)
    try {
      const res = await errorBookApi.dailyPractice(2, 3)
      setDaily(res.data)
      if (res.data.total_questions === 0) {
        toast.info('暂无待复习的错题', '去闯关或编程练习积累错题，再生成每日练习')
      }
    } catch {
      toast.error('生成每日练习失败')
    } finally {
      setDailyLoading(false)
    }
  }

  return (
    <PageContainer animate>
      <PageHeader
        icon={<BookX size={20} />}
        title="错题本"
        subtitle="自动收录错题，按知识点分类，生成专项练习"
      />

      {/* 统计卡片 */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatBox label="错题总数" value={stats?.total ?? 0} icon={<AlertCircle size={18} />} color="text-red-500" />
        <StatBox label="待复习" value={stats?.unreviewed ?? 0} icon={<Target size={18} />} color="text-orange-500" />
        <StatBox label="已掌握" value={stats?.reviewed ?? 0} icon={<CheckCircle2 size={18} />} color="text-green-500" />
        <StatBox label="薄弱知识点" value={Object.keys(stats?.by_knowledge_point ?? {}).length} icon={<Lightbulb size={18} />} color="text-grade" />
      </div>

      {/* 标签切换 */}
      <div className="mt-section flex gap-1 rounded-lg bg-surface p-0.5">
        {([
          { key: 'list', label: '我的错题' },
          { key: 'review', label: '错题复习' },
          { key: 'daily', label: '每日练习' },
        ] as const).map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              'flex-1 rounded-md py-2 text-14 font-medium transition-colors',
              tab === t.key ? 'bg-white text-grade shadow-soft' : 'text-ink-sub',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {tab === 'list' && (
          <motion.div key="list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {/* 筛选 + 添加 */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-sub" />
                <input
                  type="text"
                  placeholder="搜索错题..."
                  value={filter.keyword ?? ''}
                  onChange={(e) => setFilter((f) => ({ ...f, keyword: e.target.value || undefined }))}
                  className="w-full rounded-lg border border-line bg-white py-2 pl-9 pr-3 text-14 outline-none focus:border-primary"
                />
              </div>
              <div className="flex gap-1">
                <FilterChip label="全部" active={filter.reviewed === undefined} onClick={() => setFilter((f) => ({ ...f, reviewed: undefined }))} />
                <FilterChip label="待复习" active={filter.reviewed === false} onClick={() => setFilter((f) => ({ ...f, reviewed: false }))} />
                <FilterChip label="已掌握" active={filter.reviewed === true} onClick={() => setFilter((f) => ({ ...f, reviewed: true }))} />
              </div>
              <Button size="sm" leftIcon={<Plus size={16} />} onClick={() => setShowAdd(true)}>
                添加错题
              </Button>
            </div>

            {/* 错题列表 */}
            <div className="mt-4 flex flex-col gap-2.5">
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-24 animate-shimmer rounded-lg bg-gradient-to-r from-line via-surface to-line bg-[length:200%_100%]" />
                ))
              ) : items.length > 0 ? (
                items.map((item, i) => (
                  <ErrorItemRow
                    key={item.id}
                    item={item}
                    index={i}
                    onDelete={() => handleDelete(item.id)}
                    onReview={() => handleMarkReviewed(item.id)}
                  />
                ))
              ) : (
                <div className="rounded-lg border border-dashed border-line py-12 text-center">
                  <BookX size={32} className="mx-auto text-ink-sub" />
                  <p className="mt-2 text-14 text-ink-sub">
                    {filter.keyword ? '没有找到匹配的错题' : '还没有错题，去闯关或编程练习吧'}
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        )}
        {tab === 'review' && (
          <motion.div key="review" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <SectionCard
              title="错题专项练习"
              icon={<RefreshCw size={18} />}
              className="mt-4"
              action={
                <Button size="sm" leftIcon={<RefreshCw size={14} />} onClick={handleGeneratePractice} loading={practiceLoading}>
                  生成练习
                </Button>
              }
            >
              {practice.length > 0 ? (
                <div className="flex flex-col gap-3">
                  {practice.map((p, i) => (
                    <PracticeCard key={p.id} item={p} index={i} onReview={() => handleMarkReviewed(p.id)} />
                  ))}
                </div>
              ) : (
                <div className="py-10 text-center">
                  <Target size={32} className="mx-auto text-ink-sub" />
                  <p className="mt-2 text-14 text-ink-sub">
                    {practiceLoading ? '正在生成...' : '点击「生成练习」从你的错题中提取专项训练'}
                  </p>
                </div>
              )}
            </SectionCard>
          </motion.div>
        )}
        {tab === 'daily' && (
          <motion.div key="daily" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <SectionCard
              title="每日练习 · AI 相似题"
              icon={<Sparkles size={18} />}
              className="mt-4"
              action={
                <Button size="sm" leftIcon={<RefreshCw size={14} />} onClick={handleDailyPractice} loading={dailyLoading}>
                  生成练习
                </Button>
              }
            >
              {daily && daily.practice.length > 0 ? (
                <div className="flex flex-col gap-4">
                  {daily.practice.map((group, gi) => (
                    <div key={gi} className="rounded-xl border border-line bg-white p-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone="grade">{group.knowledge_point}</Badge>
                        <span className="text-12 text-ink-sub">围绕你的错题知识点，AI 出了 {group.questions.length} 道相似题</span>
                      </div>
                      <p className="mt-2 text-13 text-ink-sub">原错题：{group.source_question}</p>
                      {group.kb_excerpt && (
                        <p className="mt-1 flex items-start gap-1 text-12 text-ink-sub">
                          <BookOpen size={12} className="mt-0.5 shrink-0" />
                          知识库：{group.kb_excerpt}
                        </p>
                      )}
                      <div className="mt-3 flex flex-col gap-2.5">
                        {group.questions.map((q, qi) => (
                          <DailyQuestionCard key={qi} q={q} index={qi} />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-10 text-center">
                  <Sparkles size={32} className="mx-auto text-grade" />
                  <p className="mt-2 text-14 text-ink-sub">
                    {dailyLoading ? 'AI 正在围绕你的错题知识点出题...' : '点击「生成练习」，AI 将围绕你的错题知识点生成相似练习'}
                  </p>
                </div>
              )}
            </SectionCard>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 添加错题弹窗 */}
      <AnimatePresence>
        {showAdd && <AddErrorModal onClose={() => setShowAdd(false)} onAdded={() => { setShowAdd(false); loadData() }} />}
      </AnimatePresence>
    </PageContainer>
  )
}

// ============ 子组件 ============

function StatBox({ label, value, icon, color }: { label: string; value: number; icon: React.ReactNode; color: string }) {
  return (
    <div className="card-base p-4">
      <div className={cn('flex items-center gap-2', color)}>
        {icon}
        <span className="text-13 text-ink-sub">{label}</span>
      </div>
      <p className="mt-2 text-22 font-bold text-ink">{value}</p>
    </div>
  )
}

function FilterChip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'rounded-lg px-3 py-2 text-13 font-medium transition-colors',
        active ? 'bg-grade-soft text-grade' : 'bg-white text-ink-sub border border-line',
      )}
    >
      {label}
    </button>
  )
}

function ErrorItemRow({ item, index, onDelete, onReview }: { item: ErrorItem; index: number; onDelete: () => void; onReview: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.2, delay: index * 0.03 }}
      className={cn(
        'rounded-lg border p-4 transition-colors',
        item.reviewed ? 'border-green-200 bg-green-50/40' : 'border-line bg-white',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {item.knowledge_point && <Badge tone="grade">{item.knowledge_point}</Badge>}
            {item.error_type && <Badge tone="default">{ERROR_TYPE_LABELS[item.error_type] ?? item.error_type}</Badge>}
            {item.source && <Badge tone="default">{SOURCE_LABELS[item.source] ?? item.source}</Badge>}
            {item.reviewed && <Badge tone="grade"><CheckCircle2 size={11} className="mr-0.5" />已掌握</Badge>}
          </div>
          <p className="mt-2 text-15 font-medium text-ink">{item.question_content}</p>
          {item.user_answer && (
            <p className="mt-1 text-13 text-red-500">你的答案：{item.user_answer}</p>
          )}
          {item.correct_answer && (
            <p className="mt-0.5 text-13 text-green-600">正确答案：{item.correct_answer}</p>
          )}
          {item.notes && (
            <p className="mt-1 flex items-start gap-1 text-13 text-ink-sub">
              <StickyNote size={14} className="mt-0.5 shrink-0" />
              <span>{item.notes}</span>
            </p>
          )}
          <p className="mt-1.5 text-12 text-ink-sub">
            {item.created_at}
            {item.review_count > 0 && ` · 已复习 ${item.review_count} 次`}
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-1.5">
          {!item.reviewed && (
            <button
              onClick={onReview}
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-50 text-green-600 transition-colors hover:bg-green-100"
              title="标记已掌握"
            >
              <CheckCircle2 size={16} />
            </button>
          )}
          <button
            onClick={onDelete}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-red-500 transition-colors hover:bg-red-100"
            title="删除"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    </motion.div>
  )
}

function PracticeCard({ item, index, onReview }: { item: PracticeItem; index: number; onReview: () => void }) {
  const [showAnswer, setShowAnswer] = useState(false)
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.05 }}
      className="rounded-xl border border-line bg-white p-4"
    >
      <div className="flex items-center gap-1.5">
        {item.knowledge_point && <Badge tone="grade">{item.knowledge_point}</Badge>}
        {item.error_type && <Badge tone="default">{ERROR_TYPE_LABELS[item.error_type] ?? item.error_type}</Badge>}
      </div>
      <p className="mt-2 text-15 font-medium text-ink">{item.question}</p>
      <div className="mt-2 rounded-lg bg-grade-soft px-3 py-2 text-13 text-grade">
        <Lightbulb size={14} className="mr-1 inline" />
        {item.hint}
      </div>
      {showAnswer && item.correct_answer && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-2 rounded-lg bg-green-50 px-3 py-2 text-13 text-green-600">
          <CheckCircle2 size={14} className="mr-1 inline align-text-bottom" />
          正确答案：{item.correct_answer}
        </motion.div>
      )}
      <div className="mt-3 flex gap-2">
        {item.correct_answer && (
          <button onClick={() => setShowAnswer((v) => !v)} className="rounded-lg border border-line px-3 py-1.5 text-13 text-ink-sub transition-colors hover:bg-surface">
            {showAnswer ? '隐藏答案' : '查看答案'}
          </button>
        )}
        <button onClick={onReview} className="rounded-lg bg-green-500 px-3 py-1.5 text-13 font-medium text-white transition-colors hover:opacity-90">
          已掌握
        </button>
      </div>
    </motion.div>
  )
}

// 去掉选项前的字母标号（如 "A. xxx" -> "xxx"），用于比对答案
function stripOpt(s: string) {
  return (s || '').replace(/^[A-DＡ-Ｄ][.、．\s]*/i, '').trim()
}

function DailyQuestionCard({ q, index }: { q: PracticeQuestion; index: number }) {
  const [selected, setSelected] = useState<string | null>(null)
  const [fill, setFill] = useState('')
  const [revealed, setRevealed] = useState(false)
  const toast = useToast()

  const typeLabel: Record<string, string> = { choice: '选择题', bool: '判断题', fill: '填空题', review: '巩固题' }
  const isChoice = q.type === 'choice'
  const isBool = q.type === 'bool'
  const isFill = q.type === 'fill'

  const correct = () => {
    if (q.answer == null) return null
    if (isChoice) return selected !== null && stripOpt(selected) === stripOpt(q.answer)
    if (isBool) return selected !== null && selected === q.answer
    if (isFill) return fill.trim() !== '' && fill.trim() === q.answer.trim()
    return null
  }
  const verdict = revealed ? correct() : null

  const onPick = (opt: string) => {
    if (revealed) return
    setSelected(opt)
  }
  const onCheck = () => {
    if (isFill && !fill.trim()) {
      toast.info('先写下你的答案')
      return
    }
    if ((isChoice || isBool) && selected === null) {
      toast.info('先选择一个答案')
      return
    }
    setRevealed(true)
  }

  return (
    <div className="rounded-lg border border-line bg-surface/40 p-3">
      <div className="flex items-center gap-1.5">
        <span className="flex h-5 w-5 items-center justify-center rounded bg-grade-soft text-12 font-semibold text-grade">{index + 1}</span>
        <Badge tone="default">{typeLabel[q.type] ?? '题目'}</Badge>
      </div>
      <p className="mt-2 text-14 font-medium text-ink">{q.question}</p>

      {isChoice && q.options.length > 0 && (
        <div className="mt-2 flex flex-col gap-1.5">
          {q.options.map((opt, i) => {
            const isSel = selected === opt
            const isAns = revealed && q.answer != null && stripOpt(opt) === stripOpt(q.answer)
            return (
              <button
                key={i}
                onClick={() => onPick(opt)}
                className={cn(
                  'rounded-lg border px-3 py-1.5 text-left text-13 transition-colors',
                  isAns
                    ? 'border-green-400 bg-green-50 text-green-700'
                    : isSel
                      ? revealed
                        ? 'border-red-300 bg-red-50 text-red-600'
                        : 'border-grade bg-grade-soft text-grade'
                      : 'border-line bg-white text-ink hover:border-grade',
                )}
              >
                {opt}
              </button>
            )
          })}
        </div>
      )}

      {isBool && (
        <div className="mt-2 flex gap-2">
          {['正确', '错误'].map((opt) => {
            const isSel = selected === opt
            const isAns = revealed && q.answer === opt
            return (
              <button
                key={opt}
                onClick={() => onPick(opt)}
                className={cn(
                  'flex-1 rounded-lg border px-3 py-1.5 text-13 transition-colors',
                  isAns
                    ? 'border-green-400 bg-green-50 text-green-700'
                    : isSel
                      ? revealed
                        ? 'border-red-300 bg-red-50 text-red-600'
                        : 'border-grade bg-grade-soft text-grade'
                      : 'border-line bg-white text-ink hover:border-grade',
                )}
              >
                {opt}
              </button>
            )
          })}
        </div>
      )}

      {isFill && (
        <input
          value={fill}
          onChange={(e) => setFill(e.target.value)}
          disabled={revealed}
          placeholder="写下你的答案..."
          className="mt-2 w-full rounded-lg border border-line bg-white px-3 py-1.5 text-13 outline-none focus:border-grade"
        />
      )}

      {!revealed && !q.is_original && (
        <button onClick={onCheck} className="mt-3 rounded-lg bg-grade px-3 py-1.5 text-13 font-medium text-white transition-opacity hover:opacity-90">
          核对答案
        </button>
      )}

      {(revealed || q.is_original) && (
        <div className="mt-3">
          {verdict !== null && (
            <p className={cn('text-13 font-medium', verdict ? 'text-green-600' : 'text-red-500')}>
              {verdict ? '✓ 回答正确' : '✗ 再想想'}
            </p>
          )}
          {q.answer != null && (
            <p className="mt-1 rounded-lg bg-green-50 px-3 py-1.5 text-13 text-green-700">参考答案：{q.answer}</p>
          )}
          {q.explanation && (
            <p className="mt-1 rounded-lg bg-grade-soft px-3 py-1.5 text-13 text-grade">解析：{q.explanation}</p>
          )}
        </div>
      )}
    </div>
  )
}

function AddErrorModal({ onClose, onAdded }: { onClose: () => void; onAdded: () => void }) {
  const [form, setForm] = useState({
    question_content: '',
    user_answer: '',
    correct_answer: '',
    knowledge_point: '',
    error_type: 'concept',
    notes: '',
  })
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  const handleSave = async () => {
    if (!form.question_content.trim()) {
      toast.error('请输入题目内容')
      return
    }
    setSaving(true)
    try {
      await errorBookApi.add({
        question_content: form.question_content,
        user_answer: form.user_answer || undefined,
        correct_answer: form.correct_answer || undefined,
        knowledge_point: form.knowledge_point || undefined,
        error_type: form.error_type,
        source: 'manual',
        notes: form.notes || undefined,
      })
      toast.success('错题已添加')
      onAdded()
    } catch {
      toast.error('添加失败')
    } finally {
      setSaving(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6"
      >
        <h2 className="text-18 font-bold text-ink">添加错题</h2>
        <div className="mt-4 flex flex-col gap-3">
          <Field label="题目内容 *">
            <textarea
              value={form.question_content}
              onChange={(e) => setForm((f) => ({ ...f, question_content: e.target.value }))}
              placeholder="输入题目或粘贴错题..."
              rows={3}
              className="w-full rounded-lg border border-line p-3 text-14 outline-none focus:border-primary"
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="你的答案">
              <input value={form.user_answer} onChange={(e) => setForm((f) => ({ ...f, user_answer: e.target.value }))} className="input-base" />
            </Field>
            <Field label="正确答案">
              <input value={form.correct_answer} onChange={(e) => setForm((f) => ({ ...f, correct_answer: e.target.value }))} className="input-base" />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="知识点">
              <input value={form.knowledge_point} onChange={(e) => setForm((f) => ({ ...f, knowledge_point: e.target.value }))} placeholder="如：Python循环" className="input-base" />
            </Field>
            <Field label="错误类型">
              <select value={form.error_type} onChange={(e) => setForm((f) => ({ ...f, error_type: e.target.value }))} className="input-base">
                <option value="concept">概念错误</option>
                <option value="careless">粗心大意</option>
                <option value="method">方法错误</option>
                <option value="unknown">未分类</option>
              </select>
            </Field>
          </div>
          <Field label="笔记">
            <input value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} placeholder="记录反思或解题思路..." className="input-base" />
          </Field>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>取消</Button>
          <Button onClick={handleSave} loading={saving}>保存</Button>
        </div>
      </motion.div>
    </motion.div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-13 font-medium text-ink">{label}</span>
      {children}
    </label>
  )
}
