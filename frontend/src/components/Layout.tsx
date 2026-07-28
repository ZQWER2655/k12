/**
 * 全局布局壳（顶部导航版）
 * - 向根容器注入 --grade / --grade-soft CSS 变量（跟随当前用户学段主题色）
 * - 顶部主导航栏（4 大板块）+ 内容区（Outlet）
 * - 移动端（<768px）：底部固定导航栏
 */
import React from 'react'
import { Outlet, useLocation, NavLink } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '@/context/AuthContext'
import { useGradeConfig } from '@/hooks/useGradeConfig'
import { cn } from '@/lib/cn'
import type { GradeLevel } from '@/types'
import TopNav, { MAIN_NAV_ITEMS } from '@/components/TopNav'

/** 将学段主题色按比例与白色混合，得到浅色底（用于 --grade-soft） */
function toSoft(hex: string, amount: number): string {
  const h = hex.replace('#', '')
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  const mix = (c: number) => Math.round(c + (255 - c) * amount)
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`
}

export default function Layout() {
  const { user } = useAuth()
  const { getGradeInfo } = useGradeConfig()
  const location = useLocation()

  const grade = (user?.grade_level ?? 'primary_low') as GradeLevel
  const gradeInfo = getGradeInfo(grade)
  const soft = toSoft(gradeInfo.color, 0.86)

  const styleVars = {
    '--grade': gradeInfo.color,
    '--grade-soft': soft,
  } as React.CSSProperties

  return (
    <motion.div style={styleVars} className="flex min-h-screen flex-col bg-surface">
      {/* 顶部主导航栏 */}
      <TopNav />

      {/* 内容区 */}
      <main className="min-w-0 flex-1 pb-20 md:pb-0">
        <Outlet />
      </main>

      {/* 移动端底部固定导航（< md 显示） */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-center justify-around border-t border-line bg-white md:hidden">
        {MAIN_NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const active = item.match.some((m) => location.pathname.startsWith(m))
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={cn(
                'flex flex-col items-center gap-1 text-13 transition-colors',
                active ? 'text-grade' : 'text-ink-sub',
              )}
            >
              <Icon size={20} />
              <span>{item.label}</span>
            </NavLink>
          )
        })}
      </nav>
    </motion.div>
  )
}
