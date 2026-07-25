/**
 * 顶部导航栏（唯一真源）
 * - 固定 64px 高（h-topbar 令牌），承载：侧栏折叠按钮、搜索、通知铃铛、积分、头像下拉
 * - 头像下拉菜单：资料 / 切换学段 / 退出（framer-motion 进出场 + 点击外部关闭）
 * - 学段色跟随当前用户：头像环、积分图标、菜单强调均使用动态 grade 令牌
 */
import React, { useEffect, useRef, useState } from 'react'
import { useNavigate, NavLink } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  PanelLeft,
  Search,
  Bell,
  Award,
  ChevronDown,
  User as UserIcon,
  RefreshCw,
  LogOut,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useGradeConfig } from '@/hooks/useGradeConfig'
import Input from '@/components/Input'
import type { GradeLevel } from '@/types'

export interface TopBarProps {
  onToggleSidebar: () => void
}

export default function TopBar({ onToggleSidebar }: TopBarProps) {
  const { user, logout } = useAuth()
  const { getGradeInfo } = useGradeConfig()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const grade = (user?.grade_level ?? 'primary_high') as GradeLevel
  const gradeInfo = getGradeInfo(grade)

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

  const initial = user?.nickname?.[0] ?? user?.username?.[0] ?? '学'

  return (
    <header className="sticky top-0 z-30 flex h-topbar items-center gap-4 border-b border-line bg-white px-6">
      {/* 侧栏折叠 */}
      <button
        type="button"
        onClick={onToggleSidebar}
        className="hidden h-9 w-9 items-center justify-center rounded-lg text-ink-sub transition-colors hover:bg-surface md:inline-flex"
        aria-label="切换侧边栏"
      >
        <PanelLeft size={20} />
      </button>

      {/* 搜索（md 及以上展示） */}
      <div className="hidden w-72 md:block">
        <Input
          leftIcon={<Search size={16} />}
          placeholder="搜索课程、题目、绘本…"
          aria-label="搜索"
        />
      </div>

      <div className="ml-auto flex items-center gap-3">
        {/* 通知铃铛（全局常驻，完整组件于阶段3实现） */}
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
          <span className="text-13 font-medium">{user?.total_score ?? 0}</span>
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
            <span className="hidden text-13 font-medium text-ink sm:inline">
              {user?.nickname ?? user?.username ?? '同学'}
            </span>
            <ChevronDown size={16} className="text-ink-sub" />
          </button>

          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.15, ease: [0.4, 0, 0.2, 1] }}
                className="card-base absolute right-0 top-12 z-40 w-52 px-card-x py-card-y"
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
                    to="/settings"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-15 text-ink transition-colors hover:bg-surface"
                  >
                    <UserIcon size={16} className="text-ink-sub" />
                    个人资料
                  </NavLink>
                  <NavLink
                    to="/settings"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-15 text-ink transition-colors hover:bg-surface"
                  >
                    <RefreshCw size={16} className="text-ink-sub" />
                    切换学段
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
