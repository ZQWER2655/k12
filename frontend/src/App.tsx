import { lazy, Suspense, type ReactNode, useState, useEffect } from 'react'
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
import type { GradeLevel, LearningStyle, UserProfileUpdateInput } from '@/types'
import type { KnowledgeTopic, ProgressData } from '@/types/api'
import { BookOpen, Clock, CheckCircle2, Circle, UserCog, Save, Sparkles, GraduationCap } from 'lucide-react'
import { ToastProvider } from '@/components/Toast'
import { LiveRegionProvider } from '@/components/LiveRegion'
import { cn } from '@/lib/cn'

// 9 个主页面懒加载（代码分割，受保护路由按需加载）
const Login = lazy(() => import('@/pages/Login'))
const Dashboard = lazy(() => import('@/pages/Dashboard'))
const Chat = lazy(() => import('@/pages/Chat'))
const Coding = lazy(() => import('@/pages/Coding'))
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

/** 学习记录（内联页面） */
function RecordsPage() {
  const [progress, setProgress] = useState<ProgressData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    learningApi
      .getProgress()
      .then((res) => {
        if (alive) setProgress(res.data)
      })
      .catch(() => {
        if (alive) setProgress(null)
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [])

  const activities = progress?.recent_activity ?? []

  return (
    <PageContainer animate>
      <PageHeader icon={<Clock size={20} />} title="学习记录" subtitle="你最近的学习足迹" />
      <SectionCard title="最近活动" icon={<Clock size={18} />} className="mt-6">
        {loading ? (
          <div className="h-40 animate-shimmer rounded-lg bg-gradient-to-r from-line via-surface to-line bg-[length:200%_100%]" />
        ) : activities.length > 0 ? (
          <div className="flex flex-col gap-2">
            {activities.map((a) => {
              const done = a.status === 'completed'
              return (
                <div
                  key={a.id}
                  className="flex items-center gap-3 rounded-lg border border-line bg-white px-3 py-2.5"
                >
                  <span
                    className={cn(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
                      done ? 'bg-grade-soft text-grade' : 'bg-surface text-ink-sub',
                    )}
                  >
                    {done ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-15 font-medium text-ink">{a.title}</div>
                    <div className="text-13 text-ink-sub">
                      {a.created_at ? new Date(a.created_at).toLocaleDateString('zh-CN') : '—'}
                      {typeof a.duration === 'number' && ` · ${a.duration} 分钟`}
                    </div>
                  </div>
                  {typeof a.score === 'number' && (
                    <Badge tone="grade">得分 {a.score}</Badge>
                  )}
                </div>
              )
            })}
          </div>
        ) : (
          <p className="py-8 text-center text-13 text-ink-sub">暂无学习记录</p>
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
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/chat" element={<Chat />} />
            <Route path="/coding" element={<Coding />} />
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
