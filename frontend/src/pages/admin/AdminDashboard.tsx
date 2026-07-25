/** 后台概览：核心业务数据统计卡片。 */
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Users,
  BookOpen,
  Code2,
  ListChecks,
  Image as ImageIcon,
  Users2,
  ClipboardList,
  MessageSquare,
  AlertTriangle,
  Loader2,
} from 'lucide-react'
import { adminDashboardApi, type DashboardStats } from '../../api/admin'

const CARDS: { key: keyof DashboardStats; label: string; icon: typeof Users; to: string }[] = [
  { key: 'users', label: '用户', icon: Users, to: '/admin/resources/users' },
  { key: 'conversations', label: '对话记录', icon: MessageSquare, to: '/admin/resources/conversations' },
  { key: 'knowledge_points', label: '知识点/课程', icon: BookOpen, to: '/admin/resources/knowledge_points' },
  { key: 'coding_exercises', label: '编程练习', icon: Code2, to: '/admin/resources/coding_exercises' },
  { key: 'quizzes', label: '闯关测验', icon: ListChecks, to: '/admin/resources/quizzes' },
  { key: 'storybooks', label: 'AI 绘本', icon: ImageIcon, to: '/admin/resources/storybooks' },
  { key: 'community_posts', label: '社区帖子', icon: Users2, to: '/admin/resources/community_posts' },
  { key: 'error_book_items', label: '错题本', icon: ClipboardList, to: '/admin/resources/error_book_items' },
  { key: 'error_logs', label: '错误日志', icon: AlertTriangle, to: '/admin/logs' },
]

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    adminDashboardApi
      .stats()
      .then(({ data }) => setStats(data))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-24 font-bold text-ink">概览</h1>
        <p className="mt-1 text-14 text-ink-sub">平台核心数据一览</p>
      </div>

      {loading ? (
        <div className="flex h-40 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {CARDS.map((c) => {
            const Icon = c.icon
            return (
              <Link
                key={c.key}
                to={c.to}
                className="rounded-lg bg-white p-5 shadow-soft transition-shadow hover:shadow-hover"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                    <Icon className="h-5 w-5 text-primary" />
                  </div>
                </div>
                <div className="mt-3 text-24 font-bold text-ink">{stats?.[c.key] ?? 0}</div>
                <div className="mt-1 text-14 text-ink-sub">{c.label}</div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
