/**
 * 首页（Home Hub）
 * 两大板块：欢迎横幅 + 游戏化中心
 * - 欢迎横幅：时间播报、累计陪伴天数激励
 * - 游戏化：每日/周任务、进化体系、积分榜、兑换商城（任务与商城来自后端）
 */
import React, { useState, useMemo, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Sparkles,
  Flame,
  Star,
  Trophy,
  Target,
  Clock,
  ChevronRight,
  Rocket,
  Calendar,
  TrendingUp,
  Gift,
  CheckCircle2,
  Circle,
  Medal,
  X,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { learningApi } from '@/api/learning'
import { gamificationApi, type TaskDTO, type ShopItemDTO } from '@/api/gamification'
import { quizApi } from '@/api/quiz'
import PageContainer from '@/components/PageContainer'
import SectionCard from '@/components/SectionCard'
import UserAvatar from '@/components/UserAvatar'
import { cn } from '@/lib/cn'
import {
  EVOLUTION_TIERS,
  getEvolutionLevel,
  iconForKey,
  type GameTask,
  type ShopItem,
} from '@/lib/gamification'
import type { ProgressData } from '@/types/api'

// 后端 DTO → 前端展示模型
function taskFromDTO(d: TaskDTO): GameTask {
  return {
    id: d.code,
    title: d.title,
    desc: d.desc,
    reward: { stars: d.reward.stars, score: d.reward.score },
    type: d.type as 'daily' | 'weekly',
    progress: d.progress,
    total: d.total,
    done: d.done,
    claimed: d.claimed ?? false,
    actionType: d.action_type || '',
  }
}
function shopItemFromDTO(d: ShopItemDTO): ShopItem {
  return {
    id: d.code,
    name: d.name,
    icon: iconForKey(d.icon_key),
    cost: d.cost,
    category: d.category as ShopItem['category'],
    desc: d.desc,
    consumable: d.is_consumable,
    userHasRedeemed: d.user_has_redeemed,
  }
}

// 根据当前时间生成问候语
function getGreeting(): { text: string; period: string } {
  const h = new Date().getHours()
  if (h < 6) return { text: '夜深了，注意休息哦', period: '凌晨' }
  if (h < 9) return { text: '早上好，元气满满的一天', period: '清晨' }
  if (h < 12) return { text: '上午好，学习正当时', period: '上午' }
  if (h < 14) return { text: '中午好，午间小憩一下吧', period: '中午' }
  if (h < 18) return { text: '下午好，继续加油', period: '下午' }
  if (h < 22) return { text: '晚上好，今天辛苦啦', period: '晚上' }
  return { text: '夜深了，早点休息吧', period: '深夜' }
}

function formatDate(): string {
  const d = new Date()
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 · ${weekdays[d.getDay()]}`
}

export default function HomeHub() {
  const { user, refreshUser } = useAuth()
  const location = useLocation()
  const [progress, setProgress] = useState<ProgressData | null>(null)
  const [taskTab, setTaskTab] = useState<'daily' | 'weekly'>('daily')
  const [shopOpen, setShopOpen] = useState(false)

  // 游戏化数据：统一来自后端；后端暂未返回时使用空列表，不再回退到内置示例
  const [dailyTasks, setDailyTasks] = useState<GameTask[]>([])
  const [weeklyTasks, setWeeklyTasks] = useState<GameTask[]>([])
  const [shop, setShop] = useState<ShopItem[]>([])
  const [spendable, setSpendable] = useState<number>(user?.total_score ?? 0)
  const [redeemMsg, setRedeemMsg] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    learningApi
      .getProgress()
      .then((res) => {
        if (alive) setProgress(res.data)
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    let alive = true
    Promise.all([
      gamificationApi.getTasks('daily'),
      gamificationApi.getTasks('weekly'),
      gamificationApi.getShop(),
    ])
      .then(([d, w, s]) => {
        if (!alive) return
        if (d.data?.length) setDailyTasks(d.data.map(taskFromDTO))
        if (w.data?.length) setWeeklyTasks(w.data.map(taskFromDTO))
        if (s.data?.length) setShop(s.data.map(shopItemFromDTO))
      })
      .catch(() => {
        // 后端返回失败则保持空列表（不再回退内置示例）
      })
    return () => {
      alive = false
    }
    // 导航返回 /home 时（location.key 变化）重新拉取任务，确保进度/状态刷新
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key])

  // 用户积分（可花费余额）以登录态为准，兑换成功后由接口返回的最新值覆盖
  useEffect(() => {
    if (user?.total_score != null) setSpendable(user.total_score)
  }, [user?.total_score])

  const handleRedeem = async (item: ShopItem) => {
    setRedeemMsg(null)
    try {
      const res = await gamificationApi.redeem(String(item.id))
      if (res.data?.ok) {
        setSpendable(res.data.remaining)
        setRedeemMsg(`已成功兑换「${item.name}」`)
        // 刷新商城列表，使一次性奖励立即标记为「已兑换」并禁用按钮
        try {
          const refreshed = await gamificationApi.getShop()
          if (refreshed.data?.length) setShop(refreshed.data.map(shopItemFromDTO))
        } catch {
          // 刷新失败不影响本次兑换结果
        }
        // 同步最新用户态，确保顶部积分与排行榜一致
        refreshUser().catch(() => {})
      } else {
        setRedeemMsg(res.data?.message || '兑换失败，请稍后重试')
      }
    } catch {
      setRedeemMsg('兑换失败，请稍后重试')
    }
  }

  const handleClaim = async (code: string) => {
    try {
      const res = await gamificationApi.completeTask(code)
      const data = res.data
      if (data?.awarded_score) setSpendable((s) => s + (data.awarded_score || 0))
      if (data?.awarded_stars) {
        setProgress((p) =>
          p ? { ...p, total_stars: (p.total_stars || 0) + (data.awarded_stars || 0) } : p,
        )
      }
      const [d, w] = await Promise.all([
        gamificationApi.getTasks('daily'),
        gamificationApi.getTasks('weekly'),
      ])
      if (d.data?.length) setDailyTasks(d.data.map(taskFromDTO))
      if (w.data?.length) setWeeklyTasks(w.data.map(taskFromDTO))
      // 同步最新用户态，确保顶部积分与排行榜一致
      refreshUser().catch(() => {})
    } catch {
      // 领取失败静默处理
    }
  }

  const greeting = getGreeting()
  const totalStars = progress?.total_stars ?? 0
  const totalScore = spendable
  const evo = useMemo(() => getEvolutionLevel(totalStars), [totalStars])

  const daysWithUs = useMemo(() => {
    if (!user?.created_at) return 1
    return Math.max(1, Math.floor((Date.now() - new Date(user.created_at).getTime()) / 86400000))
  }, [user?.created_at])

  const tasks = taskTab === 'daily' ? dailyTasks : weeklyTasks
  const completedTasks = tasks.filter((t) => t.done).length

  return (
    <PageContainer animate>
      {/* ===== 欢迎横幅 ===== */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative overflow-hidden rounded-2xl p-6 md:p-8"
        style={{ background: evo.current.gradient }}
      >
        {/* 背景装饰 */}
        <evo.current.icon size={120} className="absolute -right-10 -top-10 opacity-20" />
        <div className="absolute bottom-2 right-6 text-60 opacity-10">
          <Sparkles />
        </div>

        <div className="relative z-10">
          <div className="flex items-center gap-2 text-white/80">
            <Calendar size={16} />
            <span className="text-14">{formatDate()}</span>
          </div>
          <h1 className="mt-3 text-24 font-bold text-white md:text-28">
            {user?.nickname ?? '同学'}，{greeting.text}！
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-14 text-white/90">
            <span className="flex items-center gap-1">
              <Rocket size={15} />
              您已与 K12 学伴并肩走过 <strong className="text-white">{daysWithUs}</strong> 天
            </span>
            <span className="flex items-center gap-1">
              <Star size={15} />
              累计 <strong className="text-white">{totalStars}</strong> 颗星
            </span>
            <span className="flex items-center gap-1">
              <Trophy size={15} />
              积分 <strong className="text-white">{totalScore}</strong>
            </span>
          </p>
          <div className="mt-4 flex items-center gap-2">
            <span className="rounded-full bg-white/20 px-3 py-1 text-13 font-medium text-white backdrop-blur">
              <evo.current.icon size={16} className="mr-1 inline align-text-bottom" />
              {evo.current.name}段位
            </span>
            {evo.next && (
              <span className="rounded-full bg-white/10 px-3 py-1 text-13 text-white/80">
                距 <evo.next.icon size={16} className="mx-0.5 inline align-text-bottom" />
                {evo.next.name} 还需 {evo.starsToNext - evo.starsInCurrent} 星
              </span>
            )}
          </div>
        </div>
      </motion.div>

      {/* ===== 游戏化中心 ===== */}
      <div className="mt-section grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* 左侧：进化体系 */}
        <SectionCard
          title="星球进化"
          icon={<Rocket size={18} />}
          className="lg:col-span-1"
        >
          {/* 当前进化展示 */}
          <div className="flex flex-col items-center py-4">
            <motion.div
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="flex h-20 w-20 items-center justify-center rounded-full shadow-soft"
              style={{ background: evo.current.gradient }}
            >
              <evo.current.icon size={40} className="text-white" />
            </motion.div>
            <p className="mt-3 text-17 font-bold text-ink">{evo.current.name}段位</p>
            <p className="text-13 text-ink-sub">{evo.current.desc}</p>

            {/* 进度条 */}
            {evo.next && (
              <div className="mt-4 w-full">
                <div className="mb-1 flex justify-between text-12 text-ink-sub">
                  <span>
                    <evo.current.icon size={14} className="mr-1 inline align-text-bottom" />
                    {evo.current.name}
                  </span>
                  <span>
                    <evo.next.icon size={14} className="mr-1 inline align-text-bottom" />
                    {evo.next.name}
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-surface">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${evo.progress * 100}%` }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                    className="h-full rounded-full"
                    style={{ background: evo.current.gradient }}
                  />
                </div>
                <p className="mt-1 text-center text-12 text-ink-sub">
                  {evo.starsInCurrent} / {evo.starsToNext} 星
                </p>
              </div>
            )}

            {/* 全部进化路线 */}
            <div className="mt-4 flex w-full items-center justify-between">
              {EVOLUTION_TIERS.map((tier, i) => (
                <div key={tier.id} className="flex flex-1 flex-col items-center">
                  <div
                    className={cn(
                      'flex h-8 w-8 items-center justify-center rounded-full text-18 transition-all',
                      totalStars >= tier.starsNeeded ? 'opacity-100' : 'opacity-30 grayscale',
                    )}
                    style={totalStars >= tier.starsNeeded ? { background: tier.gradient } : {}}
                  >
                    <tier.icon size={18} className="text-white" />
                  </div>
                  {i < EVOLUTION_TIERS.length - 1 && (
                    <div className="absolute" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </SectionCard>

        {/* 右侧：任务系统 */}
        <SectionCard
          title="任务中心"
          icon={<Target size={18} />}
          className="lg:col-span-2"
          action={
            <div className="flex gap-1 rounded-lg bg-surface p-0.5">
              {(['daily', 'weekly'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setTaskTab(tab)}
                  className={cn(
                    'rounded-md px-3 py-1 text-13 font-medium transition-colors',
                    taskTab === tab ? 'bg-white text-grade shadow-soft' : 'text-ink-sub',
                  )}
                >
                  {tab === 'daily' ? '每日任务' : '周任务'}
                </button>
              ))}
            </div>
          }
        >
          <div className="mb-3 flex items-center justify-between text-13 text-ink-sub">
            <span>
              已完成 <strong className="text-grade">{completedTasks}</strong> / {tasks.length} 项
            </span>
            <span>
              可获得 <Star size={12} className="inline text-grade" /> {tasks.reduce((s, t) => s + (t.done ? 0 : t.reward.stars), 0)}
            </span>
          </div>

          <div className="flex max-h-[320px] flex-col gap-2.5 overflow-y-auto pr-1">
            <AnimatePresence mode="popLayout">
              {tasks.map((task, i) => (
                <TaskRow key={task.id} task={task} index={i} onClaim={handleClaim} />
              ))}
            </AnimatePresence>
          </div>
        </SectionCard>
      </div>

      {/* ===== 积分榜 + 兑换商城 ===== */}
      <div className="mt-section grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* 积分榜 */}
        <SectionCard title="本周积分榜" icon={<TrendingUp size={18} />}>
          <Leaderboard myScore={totalScore} myName={user?.nickname ?? user?.username ?? '我'} />
        </SectionCard>

        {/* 兑换商城入口 */}
        <SectionCard title="星星兑换" icon={<Gift size={18} />}>
          <div className="grid grid-cols-2 gap-2.5">
            {shop.slice(0, 4).map((item) => (
              <ShopItemCard key={item.id} item={item} balance={spendable} />
            ))}
          </div>
          <button
            onClick={() => { setRedeemMsg(null); setShopOpen(true) }}
            className="mt-3 flex w-full items-center justify-center gap-1 rounded-lg bg-grade-soft py-2.5 text-14 font-medium text-grade transition-colors hover:bg-grade-soft/80"
          >
            查看全部 {shop.length} 件商品
            <ChevronRight size={16} />
          </button>
        </SectionCard>
      </div>

      {/* 快捷入口 */}
      <div className="mt-section grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { path: '/chat', label: 'AI 对话', icon: Sparkles },
          { path: '/coding', label: '编程练习', icon: Flame },
          { path: '/quiz', label: '闯关测验', icon: Trophy },
          { path: '/space', label: '我的空间', icon: Target },
        ].map((q) => {
          const Icon = q.icon
          return (
            <Link
              key={q.path}
              to={q.path}
              className="card-base flex items-center gap-2 p-3 transition-all hover:shadow-hover"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-grade-soft text-grade">
                <Icon size={18} />
              </span>
              <span className="text-14 font-medium text-ink">{q.label}</span>
            </Link>
          )
        })}
      </div>

      {/* 商城弹窗 */}
      <AnimatePresence>
        {shopOpen && (
          <ShopModal
            items={shop}
            balance={spendable}
            message={redeemMsg}
            onRedeem={handleRedeem}
            onClose={() => setShopOpen(false)}
          />
        )}
      </AnimatePresence>
    </PageContainer>
  )
}

// ============ 子组件 ============

const TaskRow = React.forwardRef<
  HTMLDivElement,
  { task: GameTask; index: number; onClaim: (code: string) => void }
>(function TaskRow({ task, index, onClaim }, ref) {
  const done = task.done
  const full = task.progress >= task.total
  const actionPath: Record<string, string> = {
    chat: '/chat',
    coding: '/coding',
    quiz: '/quiz',
    animation: '/animation',
    video: '/learning-path',
    learn: '/learning-path',
    learning: '/learning-path',
    streak: '/learning-path',
  }
  const goPath = actionPath[task.actionType] ?? '/learning-path'

  return (
    <motion.div
      ref={ref}
      layout
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 8 }}
      transition={{ duration: 0.25, delay: index * 0.04 }}
      className={cn(
        'flex items-center gap-3 rounded-lg border p-3 transition-colors',
        task.done ? 'border-grade/30 bg-grade-soft/40' : 'border-line bg-white',
      )}
    >
      <span className="shrink-0">
        {task.done ? <CheckCircle2 size={20} className="text-grade" /> : <Circle size={20} className="text-ink-sub" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className={cn('text-14 font-medium', task.done ? 'text-ink-sub line-through' : 'text-ink')}>
          {task.title}
        </p>
        <p className="text-12 text-ink-sub">{task.desc}</p>
        {/* 进度条 */}
        <div className="mt-1.5 flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface">
            <div
              className="h-full rounded-full bg-grade transition-all"
              style={{ width: `${Math.min(100, (task.progress / task.total) * 100)}%` }}
            />
          </div>
          <span className="text-11 text-ink-sub">
            {task.progress}/{task.total}
          </span>
        </div>
      </div>
      <div className="shrink-0 text-right">
        <div className="flex items-center gap-0.5 text-13 font-semibold text-grade">
          <Star size={13} />
          +{task.reward.stars}
        </div>
        <div className="text-11 text-ink-sub">+{task.reward.score} 分</div>
        <div className="mt-1.5">
          {done ? (
            <div className="flex items-center gap-1">
              <span className="rounded-md bg-grade-soft px-2 py-1 text-12 font-medium text-grade">已完成</span>
              {!task.claimed && (
                <button
                  onClick={() => onClaim(task.id)}
                  className="flex items-center gap-1 rounded-md bg-grade px-2 py-1 text-12 font-medium text-white transition-opacity hover:opacity-90"
                >
                  <Gift size={13} /> 领取
                </button>
              )}
            </div>
          ) : (
            <Link
              to={goPath}
              className="flex items-center gap-1 rounded-md bg-grade-soft px-2 py-1 text-12 font-medium text-grade transition-colors hover:bg-grade-soft/80"
            >
              去完成 <ChevronRight size={13} />
            </Link>
          )}
        </div>
      </div>
    </motion.div>
  )
})

function Leaderboard({ myScore, myName }: { myScore: number; myName: string }) {
  // [⑪] 首页"本周积分榜"：对接真实后端排行榜接口 GET /quiz/leaderboard
  void myScore // 真实分数来自后端，保留参数以兼容旧调用
  const [board, setBoard] = useState<{ name: string; score: number; me: boolean }[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    quizApi
      .getLeaderboard(10)
      .then((res) => {
        if (cancelled) return
        const list = (res.data.leaderboard || []).map((it) => ({
          name: it.username,
          score: it.weekly_score ?? it.total_score,
          me: it.username === myName,
        }))
        setBoard(list)
      })
      .catch(() => {
        if (!cancelled) setError('排行榜加载失败')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [myName])

  const MEDAL_COLORS = ['text-amber-400', 'text-slate-300', 'text-amber-600']

  return (
    <div className="flex flex-col gap-1.5">
      {loading ? (
        <div className="px-3 py-2.5 text-11 text-ink-sub">加载中…</div>
      ) : error ? (
        <div className="px-3 py-2.5 text-11 text-ink-sub">{error}</div>
      ) : board.length === 0 ? (
        <div className="px-3 py-2.5 text-11 text-ink-sub">暂无排名数据</div>
      ) : (
        board.map((p, i) => (
          <div
            key={i}
            className={cn(
              'flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors',
              p.me ? 'bg-grade-soft' : 'bg-white',
            )}
          >
            <span className="flex w-6 justify-center text-16 font-bold text-ink-sub">
              {i < 3 ? <Medal size={18} className={MEDAL_COLORS[i]} /> : i + 1}
            </span>
            <UserAvatar name={p.name} size={28} className="shrink-0" />
            <span className={cn('flex-1 text-14 font-medium', p.me ? 'text-grade' : 'text-ink')}>
              {p.name} {p.me && '(我)'}
            </span>
            <span className="flex items-center gap-1 text-14 font-semibold text-grade">
              <Trophy size={14} />
              {p.score}
            </span>
          </div>
        ))
      )}
    </div>
  )
}

function ShopItemCard({ item, balance }: { item: ShopItem; balance: number }) {
  const canAfford = balance >= item.cost
  return (
    <div className="rounded-lg border border-line bg-white p-3 text-center">
      <item.icon size={32} className="mx-auto" />
      <p className="mt-1 text-13 font-medium text-ink">{item.name}</p>
      <div className={cn('mt-1.5 flex items-center justify-center gap-1 text-13 font-semibold', canAfford ? 'text-grade' : 'text-ink-sub')}>
        <Star size={12} />
        {item.cost}
      </div>
    </div>
  )
}

function ShopModal({
  items,
  balance,
  message,
  onRedeem,
  onClose,
}: {
  items: ShopItem[]
  balance: number
  message: string | null
  onRedeem: (item: ShopItem) => void
  onClose: () => void
}) {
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
        className="max-h-[80vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6"
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gift size={22} className="text-grade" />
            <h2 className="text-18 font-bold text-ink">星星兑换商城</h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1 rounded-lg bg-grade-soft px-3 py-1.5 text-14 font-semibold text-grade">
              <Star size={14} />
              {balance}
            </span>
            <button onClick={onClose} className="text-ink-sub hover:text-ink">
              <X size={20} />
            </button>
          </div>
        </div>

        {message && (
          <div className="mb-3 rounded-lg bg-grade-soft px-3 py-2 text-13 font-medium text-grade">
            {message}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {items.map((item) => {
            const isOneTime = item.consumable !== true
            const alreadyRedeemed = isOneTime && item.userHasRedeemed
            const canAfford = balance >= item.cost
            const disabled = !canAfford || alreadyRedeemed
            const label = alreadyRedeemed
              ? '已兑换'
              : canAfford
                ? '兑换'
                : '积分不足'
            return (
              <div key={item.id} className="flex flex-col rounded-xl border border-line p-4 text-center">
                <item.icon size={40} className="mx-auto" />
                <p className="mt-2 text-14 font-semibold text-ink">{item.name}</p>
                <p className="mt-0.5 line-clamp-2 text-12 text-ink-sub">{item.desc}</p>
                <div className="mt-auto flex items-center justify-center gap-1 pt-3 text-14 font-bold text-grade">
                  <Star size={14} />
                  {item.cost}
                </div>
                {alreadyRedeemed && (
                  <p className="mt-1 text-12 text-ink-sub">该奖励仅可兑换一次</p>
                )}
                <button
                  disabled={disabled}
                  onClick={() => onRedeem(item)}
                  className={cn(
                    'mt-2 w-full rounded-lg py-2 text-13 font-medium transition-colors',
                    alreadyRedeemed
                      ? 'bg-surface text-ink-sub'
                      : canAfford
                        ? 'bg-grade text-white hover:opacity-90'
                        : 'bg-surface text-ink-sub',
                  )}
                >
                  {label}
                </button>
              </div>
            )
          })}
        </div>
      </motion.div>
    </motion.div>
  )
}
