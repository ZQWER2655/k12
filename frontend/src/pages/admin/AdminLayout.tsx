/** 管理后台整体布局：左侧边栏 + 顶部条 + 内容区，含登录守卫。 */
import { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { LayoutDashboard, ScrollText, LogOut, Loader2, ShieldCheck } from 'lucide-react'
import { cn } from '../../lib/cn'
import {
  ADMIN_TOKEN_KEY,
  ADMIN_USER_KEY,
  adminAuthApi,
  type AdminProfile,
} from '../../api/admin'
import { ADMIN_GROUPS, ADMIN_MODULES } from './config'

export default function AdminLayout() {
  const navigate = useNavigate()
  const [profile, setProfile] = useState<AdminProfile | null>(null)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    let mounted = true
    const token = localStorage.getItem(ADMIN_TOKEN_KEY)
    if (!token) {
      navigate('/admin/login', { replace: true })
      return
    }
    adminAuthApi
      .me()
      .then(({ data }) => {
        if (mounted) setProfile(data)
      })
      .catch(() => {
        localStorage.removeItem(ADMIN_TOKEN_KEY)
        localStorage.removeItem(ADMIN_USER_KEY)
        navigate('/admin/login', { replace: true })
      })
      .finally(() => mounted && setChecking(false))
    return () => {
      mounted = false
    }
  }, [navigate])

  const handleLogout = () => {
    localStorage.removeItem(ADMIN_TOKEN_KEY)
    localStorage.removeItem(ADMIN_USER_KEY)
    navigate('/admin/login', { replace: true })
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    )
  }

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex items-center gap-2.5 rounded-lg px-3 py-2 text-14 transition-colors',
      isActive ? 'bg-primary/10 font-medium text-primary' : 'text-ink-sub hover:bg-surface hover:text-ink',
    )

  return (
    <div className="min-h-screen bg-surface">
      {/* 侧边栏 */}
      <aside className="fixed inset-y-0 left-0 z-30 flex w-[240px] flex-col border-r border-line bg-white">
        <div className="flex h-16 items-center gap-2.5 border-b border-line px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
            <ShieldCheck className="h-5 w-5 text-primary" />
          </div>
          <div>
            <div className="text-15 font-bold text-ink">管理后台</div>
            <div className="text-13 text-ink-sub">K12 AI 学习伴侣</div>
          </div>
        </div>

        <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-4">
          <div className="space-y-1">
            <NavLink to="/admin" end className={linkClass}>
              <LayoutDashboard className="h-4 w-4" />
              概览
            </NavLink>
          </div>

          {ADMIN_GROUPS.map((group) => (
            <div key={group} className="space-y-1">
              <div className="px-3 pb-1 text-13 font-medium uppercase tracking-wide text-ink-sub/70">
                {group}
              </div>
              {ADMIN_MODULES.filter((m) => m.group === group).map((m) => {
                const Icon = m.icon
                return (
                  <NavLink key={m.key} to={`/admin/resources/${m.key}`} className={linkClass}>
                    <Icon className="h-4 w-4" />
                    {m.label}
                  </NavLink>
                )
              })}
            </div>
          ))}

          <div className="space-y-1">
            <div className="px-3 pb-1 text-13 font-medium uppercase tracking-wide text-ink-sub/70">系统</div>
            <NavLink to="/admin/logs" className={linkClass}>
              <ScrollText className="h-4 w-4" />
              日志中心
            </NavLink>
          </div>
        </nav>
      </aside>

      {/* 主区 */}
      <div className="ml-[240px] flex min-h-screen flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-line bg-white px-6">
          <div className="text-15 font-medium text-ink">运营管理系统</div>
          <div className="flex items-center gap-4">
            <span className="text-14 text-ink-sub">
              {profile?.nickname || profile?.username}
              <span className="ml-2 rounded-md bg-primary/10 px-2 py-0.5 text-13 text-primary">管理员</span>
            </span>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-14 text-ink-sub transition-colors hover:bg-surface hover:text-ink"
            >
              <LogOut className="h-4 w-4" />
              退出
            </button>
          </div>
        </header>

        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
