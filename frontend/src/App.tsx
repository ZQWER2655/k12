import { lazy, Suspense, type ReactNode, useState, useEffect, useCallback } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import Layout from '@/components/Layout'
import Loading from '@/components/Loading'
import PageContainer from '@/components/PageContainer'
import PageHeader from '@/components/PageHeader'
import SectionCard from '@/components/SectionCard'
import Card from '@/components/Card'
import Input from '@/components/Input'
import Button from '@/components/Button'
import Badge from '@/components/Badge'
import StarRating from '@/components/StarRating'
import { useGradeConfig, GRADE_ICONS } from '@/hooks/useGradeConfig'
import { knowledgeApi } from '@/api/knowledge'
import { learningApi } from '@/api/learning'
import type { LearningRecordsResponse } from '@/api/learning'
import type { GradeLevel, LearningStyle, UserProfileUpdateInput } from '@/types'
import type { KnowledgeTopic, ProgressData } from '@/types/api'
import { BookOpen, Clock, CheckCircle2, Circle, UserCog, Save, Sparkles, GraduationCap, Search, RefreshCw } from 'lucide-react'
import { ToastProvider } from '@/components/Toast'
import { LiveRegionProvider } from '@/components/LiveRegion'
import { cn } from '@/lib/cn'

// 9 个主页面懒加载（代码分割，受保护路由按需加载）
const Login = lazy(() => import('@/pages/Login'))
const Chat = lazy(() => import('@/pages/Chat'))
const Coding = lazy(() => import('@/pages/Coding'))
const CodingPractice = lazy(() => import('@/pages/CodingPractice'))
const Quiz = lazy(() => import('@/pages/Quiz'))
const Animation = lazy(() => import('@/pages/Animation'))
const Storybook = lazy(() => import('@/pages/Storybook'))
const TeachingMaterials = lazy(() => import('@/pages/TeachingMaterials'))
const LearningPath = lazy(() => import('@/pages/LearningPath'))
const Progress = lazy(() => import('@/pages/Progress'))
// 4 大板块 Hub 页
const HomeHub = lazy(() => import('@/pages/HomeHub'))
const LearnHub = lazy(() => import('@/pages/LearnHub'))
const CommunityHub = lazy(() => import('@/pages/CommunityHub'))
const SpaceHub = lazy(() => import('@/pages/SpaceHub'))
// 个人空间子页面
const ErrorBook = lazy(() => import('@/pages/ErrorBook'))
const StudyPlan = lazy(() => import('@/pages/StudyPlan'))
// 管理后台（独立会话与布局）
const AdminLogin = lazy(() => import('@/pages/admin/AdminLogin'))
const AdminLayout = lazy(() => import('@/pages/admin/AdminLayout'))
const AdminDashboard = lazy(() => import('@/pages/admin/AdminDashboard'))
const AdminResourcePage = lazy(() => import('@/pages/admin/ResourcePage'))
const AdminLogCenter = lazy(() => import('@/pages/admin/LogCenter'))

/** 受保护路由：未登录跳登录页，加载中显示 Loading */
function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth()
  if (isLoading) return <Loading full />
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return <>{children}</>
}

/** 公开路由：已登录自动跳首页 */
function PublicRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth()
  if (isLoading) return <Loading full />
  if (isAuthenticated) return <Navigate to="/home" replace />
  return <>{children}</>
}

const STYLE_OPTIONS: { value: LearningStyle; label: string }[] = [
  { value: 'visual', label: '视觉型' },
  { value: 'auditory', label: '听觉型' },
  { value: 'kinesthetic', label: '动觉型' },
  { value: 'reading', label: '阅读型' },
]

/** 精品课程（内联页面） */
function LessonsPage() {
  const { user } = useAuth()
  const grade = (user?.grade_level ?? 'primary_low') as GradeLevel
  const [topics, setTopics] = useState<KnowledgeTopic[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    setLoading(true)
    knowledgeApi
      .getTopics(grade)
      .then((res) => {
        if (alive) {
          const d = res.data as unknown
          const flat =
            (d as { topics?: KnowledgeTopic[] }).topics ??
            ((d as { layers?: Array<{ topics?: KnowledgeTopic[] }> }).layers ?? [])
              .flatMap((l) => l.topics ?? [])
          setTopics(flat)
        }
      })
      .catch(() => {
        if (alive) setTopics([])
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [grade])

  return (
    <PageContainer animate>
      <PageHeader icon={<BookOpen size={20} />} title="精品课程" subtitle="按学段推荐的知识点课程" />
      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-32 animate-shimmer rounded-lg bg-gradient-to-r from-line via-surface to-line bg-[length:200%_100%]"
              />
            ))
          : topics.map((t) => (
              <Card key={t.id}>
                <div className="flex items-center gap-2">
                  <Badge tone="grade">{t.subject_area}</Badge>
                  <Badge tone="default">{t.content_type}</Badge>
                </div>
                <h3 className="mt-3 text-15 font-semibold text-ink">{t.title}</h3>
                <p className="mt-1 line-clamp-2 text-13 text-ink-sub">{t.description}</p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-13 text-ink-sub">难度</span>
                  <StarRating value={t.difficulty} max={5} size={14} />
                </div>
              </Card>
            ))}
        {!loading && topics.length === 0 && (
          <p className="col-span-full py-8 text-center text-13 text-ink-sub">暂无课程</p>
        )}
      </div>
    </PageContainer>
  )
}

/** 学习记录（内联页面，支持关键词检索 + 类型筛选） */
const RECORD_TYPE_LABELS: Record<string, string> = {
  dialogue: 'AI对话',
  quiz: '闯关测验',
  coding: '编程练习',
  reading: '阅读学习',
}
const RECORD_STATUS_LABELS: Record<string, string> = {
  completed: '已完成',
  in_progress: '进行中',
  not_started: '未开始',
}

function RecordsPage() {
  const [data, setData] = useState<LearningRecordsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [keyword, setKeyword] = useState('')
  const [typeFilter, setTypeFilter] = useState<string | undefined>(undefined)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await learningApi.getRecords({
        keyword: keyword.trim() || undefined,
        interaction_type: typeFilter as 'dialogue' | 'quiz' | 'coding' | 'reading' | undefined,
        page_size: 50,
      })
      setData(res.data)
    } catch {
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [keyword, typeFilter])

  // 关键词输入防抖检索
  useEffect(() => {
    const t = setTimeout(load, 350)
    return () => clearTimeout(t)
  }, [load])

  const items = data?.items ?? []

  return (
    <PageContainer animate>
      <PageHeader icon={<Clock size={20} />} title="学习记录" subtitle="检索你的每一次学习足迹" />

      {/* 检索 + 筛选 */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-sub" />
          <input
            type="text"
            placeholder="按主题关键词检索，如：AI基础、循环、自我介绍..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            className="w-full rounded-lg border border-line bg-white py-2 pl-9 pr-3 text-14 outline-none focus:border-primary"
          />
        </div>
        <div className="flex gap-1">
          {[
            { key: undefined, label: '全部' },
            { key: 'dialogue', label: 'AI对话' },
            { key: 'quiz', label: '闯关' },
            { key: 'coding', label: '编程' },
            { key: 'reading', label: '阅读' },
          ].map((t) => (
            <button
              key={t.label}
              onClick={() => setTypeFilter(t.key)}
              className={cn(
                'rounded-lg px-3 py-2 text-13 font-medium transition-colors',
                typeFilter === t.key ? 'bg-grade-soft text-grade' : 'border border-line bg-white text-ink-sub',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <button
          onClick={load}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-white text-ink-sub transition-colors hover:bg-surface"
          title="刷新"
        >
          <RefreshCw size={16} />
        </button>
      </div>

      <SectionCard
        title="学习记录"
        icon={<Clock size={18} />}
        className="mt-4"
        action={data ? <span className="text-13 text-ink-sub">共 {data.total} 条</span> : undefined}
      >
        {loading ? (
          <div className="h-40 animate-shimmer rounded-lg bg-gradient-to-r from-line via-surface to-line bg-[length:200%_100%]" />
        ) : items.length > 0 ? (
          <div className="flex flex-col gap-2">
            {items.map((r) => {
              const done = r.status === 'completed'
              return (
                <div key={r.id} className="flex items-center gap-3 rounded-lg border border-line bg-white px-3 py-2.5">
                  <span
                    className={cn(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
                      done ? 'bg-grade-soft text-grade' : 'bg-surface text-ink-sub',
                    )}
                  >
                    {done ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-15 font-medium text-ink">{r.topic}</span>
                      <Badge tone="default">{RECORD_TYPE_LABELS[r.interaction_type] ?? r.interaction_type}</Badge>
                    </div>
                    <div className="text-13 text-ink-sub">
                      {r.created_at ? new Date(r.created_at).toLocaleString('zh-CN') : '—'}
                      {typeof r.duration === 'number' && r.duration > 0 && ` · ${r.duration} 分钟`}
                      {` · ${RECORD_STATUS_LABELS[r.status] ?? r.status}`}
                    </div>
                  </div>
                  {typeof r.score === 'number' && <Badge tone="grade">得分 {Math.round(r.score)}</Badge>}
                </div>
              )
            })}
          </div>
        ) : (
          <p className="py-8 text-center text-13 text-ink-sub">
            {keyword || typeFilter ? '没有找到匹配的学习记录' : '暂无学习记录，去闯关或编程练习吧'}
          </p>
        )}
      </SectionCard>
    </PageContainer>
  )
}

/** 账号设置（内联页面） */
function SettingsPage() {
  const { user, updateProfile } = useAuth()
  const { gradeList } = useGradeConfig()
  const [nickname, setNickname] = useState(user?.nickname ?? '')
  const [gradeLevel, setGradeLevel] = useState<GradeLevel>(user?.grade_level ?? 'primary_low')
  const [learningStyle, setLearningStyle] = useState<LearningStyle | undefined>(user?.learning_style)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    setSaved(false)
    try {
      const payload: UserProfileUpdateInput = {
        nickname: nickname.trim() || undefined,
        grade_level: gradeLevel,
        learning_style: learningStyle,
      }
      await updateProfile(payload)
      setSaved(true)
    } catch {
      // 错误已由 auth context 暴露
    } finally {
      setSaving(false)
    }
  }

  const selectClass =
    'w-full rounded-lg border border-line bg-white px-3 py-3 text-15 text-ink outline-none transition-colors focus:border-primary'

  return (
    <PageContainer animate>
      <PageHeader icon={<UserCog size={20} />} title="账号设置" subtitle="管理你的昵称、学段与学习风格" />
      <SectionCard title="基本信息" icon={<GraduationCap size={18} />} className="mt-6 max-w-2xl">
        <div className="flex flex-col gap-4">
          <Input
            label="昵称"
            placeholder="你的昵称"
            value={nickname}
            onChange={(e) => {
              setNickname(e.target.value)
              setSaved(false)
            }}
          />

          <label className="flex flex-col gap-1.5">
            <span className="text-13 font-medium text-ink">学段</span>
            <select
              value={gradeLevel}
              onChange={(e) => {
                setGradeLevel(e.target.value as GradeLevel)
                setSaved(false)
              }}
              className={selectClass}
            >
              {gradeList.map((g) => {
                const Icon = GRADE_ICONS[g.key]
                return (
                  <option key={g.key} value={g.key}>
                    {g.label}（{g.range}）
                  </option>
                )
              })}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-13 font-medium text-ink">学习风格</span>
            <select
              value={learningStyle ?? ''}
              onChange={(e) => {
                setLearningStyle((e.target.value || undefined) as LearningStyle | undefined)
                setSaved(false)
              }}
              className={selectClass}
            >
              <option value="">不指定</option>
              {STYLE_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>

          <div className="flex items-center gap-3">
            <Button leftIcon={<Save size={16} />} onClick={handleSave} disabled={saving}>
              {saving ? '保存中…' : '保存修改'}
            </Button>
            {saved && (
              <span className="flex items-center gap-1 text-13 text-grade">
                <Sparkles size={14} />
                已保存
              </span>
            )}
          </div>
        </div>
      </SectionCard>
    </PageContainer>
  )
}

export default function App() {
  return (
    <ToastProvider>
      <LiveRegionProvider>
        <Suspense fallback={<Loading full />}>
        <Routes>
          {/* 登录为公开路由 */}
          <Route
            path="/login"
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            }
          />

          {/* 受保护页面统一套用 Layout（顶部导航 + 内容区 Outlet） */}
          <Route
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            {/* 4 大板块 Hub 页 */}
            <Route path="/home" element={<HomeHub />} />
            <Route path="/learn" element={<LearnHub />} />
            <Route path="/community" element={<CommunityHub />} />
            <Route path="/space" element={<SpaceHub />} />
            {/* 原有功能页（保留路由，从 Hub 卡片跳入） */}
            <Route path="/chat" element={<Chat />} />
            <Route path="/coding" element={<Coding />} />
            <Route path="/coding/practice" element={<CodingPractice />} />
            <Route path="/quiz" element={<Quiz />} />
            <Route path="/animation" element={<Animation />} />
            <Route path="/storybook" element={<Storybook />} />
            <Route path="/materials" element={<TeachingMaterials />} />
            <Route path="/learning-path" element={<LearningPath />} />
            <Route path="/progress" element={<Progress />} />
            {/* 内联页面（无单独 page 文件） */}
            <Route path="/lessons" element={<LessonsPage />} />
            <Route path="/records" element={<RecordsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            {/* 个人空间子页面 */}
            <Route path="/space/error-book" element={<ErrorBook />} />
            <Route path="/space/plan" element={<StudyPlan />} />
          </Route>

          {/* 管理后台：独立登录与布局，自带 role=admin 守卫 */}
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="resources/:resource" element={<AdminResourcePage />} />
            <Route path="logs" element={<AdminLogCenter />} />
          </Route>

          {/* 根路径重定向到首页 */}
          <Route path="/" element={<Navigate to="/home" replace />} />
          {/* 404 空白兜底 */}
          <Route
            path="*"
            element={
              <div className="flex min-h-screen items-center justify-center text-ink-sub">
                页面不存在
              </div>
            }
          />
        </Routes>
      </Suspense>
      </LiveRegionProvider>
    </ToastProvider>
  )
}
