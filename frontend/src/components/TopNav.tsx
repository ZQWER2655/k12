/**
 * 顶部主导航栏（4 大板块）
 * 替换原左侧 Sidebar，改为水平顶部导航：首页 / AI学习 / 学习社区 / 我的空间
 * 右侧承载：搜索、通知、积分、头像下拉菜单
 * 学段主题色通过 --grade CSS 变量驱动
 */
import React, { useEffect, useRef, useState } from 'react'
import { useNavigate, NavLink, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Home,
  Brain,
  Users,
  UserCircle,
  Search,
  Bell,
  Award,
  ChevronDown,
  User as UserIcon,
  Settings as SettingsIcon,
  LogOut,
  BookOpen,
  type LucideIcon,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useGradeConfig } from '@/hooks/useGradeConfig'
import { cn } from '@/lib/cn'
import type { GradeLevel } from '@/types'

export interface MainNavItem {
  path: string
  label: string
  icon: LucideIcon
  /** 路由前缀匹配，用于高亮当前板块 */
  match: string[]
}

export const MAIN_NAV_ITEMS: MainNavItem[] = [
  { path: '/home', label: '首页', icon: Home, match: ['/home'] },
  { path: '/learn', label: 'AI学习', icon: Brain, match: ['/learn', '/chat', '/coding', '/quiz', '/animation', '/storybook', '/learning-path', '/progress'] },
  { path: '/community', label: '学习社区', icon: Users, match: ['/community'] },
  { path: '/space', label: '我的空间', icon: UserCircle, match: ['/space', '/settings', '/records'] },
]

export default function TopNav() {
  const { user, logout } = useAuth()
  const { getGradeInfo } = useGradeConfig()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const grade = (user?.grade_level ?? 'primary_high') as GradeLevel
  const gradeInfo = getGradeInfo(grade)
  const initial = user?.nickname?.[0] ?? user?.username?.[0] ?? '学'

  // 判断当前激活的板块
  const activeItem = MAIN_NAV_ITEMS.find((item) =>
    item.match.some((m) => location.pathname.startsWith(m)),
  )

  // 点击外部关闭下拉菜单
  useEffect(() => {
    if (!menuOpen) return
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [menuOpen])

  return (
    <header className="sticky top-0 z-40 flex h-topbar items-center gap-3 border-b border-line bg-white px-4 md:px-8">
      {/* 品牌区 */}
      <button
        type="button"
        onClick={() => navigate('/home')}
        className="flex shrink-0 items-center gap-2"
        aria-label="K12 学伴"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-grade-soft text-grade">
          <BookOpen size={20} />
        </span>
        <span className="hidden text-18 font-semibold text-ink sm:inline">K12 学伴</span>
      </button>

      {/* 主导航：4 大板块 */}
      <nav className="ml-2 flex items-center gap-0.5">
        {MAIN_NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const isActive = item.match.some((m) => location.pathname.startsWith(m))
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={cn(
                'relative flex items-center gap-1.5 rounded-lg px-3 py-2 text-15 font-medium transition-all duration-200 md:px-4',
                isActive
                  ? 'bg-grade-soft text-grade'
                  : 'text-ink-sub hover:bg-surface hover:text-ink',
              )}
            >
              {({ isActive: active }) => (
                <>
                  <Icon size={18} className="shrink-0" />
                  <span className="hidden md:inline">{item.label}</span>
                  {active && (
                    <motion.span
                      layoutId="topnav-active"
                      className="absolute -bottom-[1px] left-1/2 h-0.5 w-8 -translate-x-1/2 rounded-full bg-grade"
                    />
                  )}
                </>
              )}
            </NavLink>
          )
        })}
      </nav>

      {/* 右侧功能区 */}
      <div className="ml-auto flex items-center gap-2 md:gap-3">
        {/* 搜索 */}
        <div className="hidden w-56 lg:block">
          <div className="relative">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-sub" />
            <input
              type="text"
              placeholder="搜索课程、题目…"
              aria-label="搜索"
              className="w-full rounded-lg border border-line bg-surface px-9 py-2 text-14 text-ink outline-none transition-colors placeholder:text-ink-sub focus:border-primary focus:bg-white"
            />
          </div>
        </div>

        {/* 通知铃铛 */}
        <button
          type="button"
          className="relative flex h-9 w-9 items-center justify-center rounded-lg text-ink-sub transition-colors hover:bg-surface"
          aria-label="通知"
        >
          <Bell size={20} />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-primary" />
        </button>

        {/* 积分展示 */}
        <div className="flex items-center gap-1.5 rounded-lg bg-grade-soft px-3 py-1.5 text-grade">
          <Award size={16} />
          <span className="text-13 font-semibold">{user?.total_score ?? 0}</span>
        </div>

        {/* 头像下拉 */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 transition-colors hover:bg-surface"
            aria-label="用户菜单"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-grade-soft text-15 font-semibold text-grade">
              {user?.avatar ? (
                <img src={user.avatar} alt={user.nickname ?? '用户'} className="h-9 w-9 rounded-full object-cover" />
              ) : (
                initial
              )}
            </span>
            <ChevronDown size={16} className="hidden text-ink-sub sm:block" />
          </button>

          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.15, ease: [0.4, 0, 0.2, 1] }}
                className="card-base absolute right-0 top-12 z-50 w-52 p-4"
              >
                <div className="border-b border-line pb-3">
                  <p className="text-15 font-semibold text-ink">{user?.nickname ?? user?.username}</p>
                  <p className="mt-1 flex items-center gap-1 text-13 text-ink-sub">
                    <gradeInfo.icon size={14} className="text-grade" />
                    {gradeInfo.label}
                  </p>
                </div>
                <div className="mt-2 space-y-1">
                  <NavLink
                    to="/space"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-15 text-ink transition-colors hover:bg-surface"
                  >
                    <UserIcon size={16} className="text-ink-sub" />
                    我的空间
                  </NavLink>
                  <NavLink
                    to="/settings"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-15 text-ink transition-colors hover:bg-surface"
                  >
                    <SettingsIcon size={16} className="text-ink-sub" />
                    账号设置
                  </NavLink>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false)
                      logout()
                      navigate('/login')
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-15 text-ink transition-colors hover:bg-surface"
                  >
                    <LogOut size={16} className="text-ink-sub" />
                    退出登录
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  )
}
