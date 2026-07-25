/**
 * 左侧导航栏（唯一真源）
 * - 固定 240px 宽，支持折叠（动画收起到 76px 仅留图标）
 * - 选中态：学段色浅底 + 文字 + 左侧竖线标记（framer-motion 共享布局动画）
 * - 品牌区使用 BookOpen 图标（禁用 Bot 机器人图标）
 * - 仅展示于 md 及以上；移动端由 Layout 底部导航承载
 */
import React from 'react'
import { NavLink } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  LayoutDashboard,
  MessageSquare,
  Code2,
  Trophy,
  GitBranch,
  BookOpen,
  Compass,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/cn'

export interface NavItem {
  path: string
  label: string
  icon: LucideIcon
}

export const NAV_ITEMS: NavItem[] = [
  { path: '/dashboard', label: '首页', icon: LayoutDashboard },
  { path: '/chat', label: '对话', icon: MessageSquare },
  { path: '/coding', label: '编程', icon: Code2 },
  { path: '/quiz', label: '闯关', icon: Trophy },
  { path: '/animation', label: '算法动画', icon: GitBranch },
  { path: '/storybook', label: '绘本', icon: BookOpen },
  { path: '/learning-path', label: '学习路径', icon: Compass },
  { path: '/progress', label: '学习报告', icon: BarChart3 },
]

export interface SidebarProps {
  collapsed: boolean
  onToggle: () => void
}

export default function Sidebar({ collapsed, onToggle }: SidebarProps) {
  return (
    <motion.aside
      animate={{ width: collapsed ? 76 : 240 }}
      transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
      className="sticky top-0 flex h-screen flex-col border-r border-line bg-white"
    >
      {/* 品牌区 */}
      <div
        className={cn(
          'flex h-16 items-center gap-2 border-b border-line px-5',
          collapsed && 'justify-center px-0',
        )}
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-grade-soft text-grade">
          <BookOpen size={20} />
        </span>
        {!collapsed && <span className="text-18 font-semibold text-ink">K12 学伴</span>}
      </div>

      {/* 导航列表 */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                cn(
                  'group relative flex items-center gap-3 rounded-lg px-3 py-3 text-15 transition-all duration-200',
                  collapsed && 'justify-center px-0',
                  isActive
                    ? 'bg-grade-soft font-medium text-grade'
                    : 'text-ink-sub hover:bg-surface',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-bar"
                      className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-full bg-grade"
                    />
                  )}
                  <Icon size={20} className="shrink-0" />
                  {!collapsed && <span>{item.label}</span>}
                </>
              )}
            </NavLink>
          )
        })}
      </nav>

      {/* 折叠按钮 */}
      <button
        type="button"
        onClick={onToggle}
        className="m-3 flex h-11 items-center justify-center gap-2 rounded-lg border border-line text-ink-sub transition-all duration-200 hover:shadow-soft"
        aria-label={collapsed ? '展开侧边栏' : '收起侧边栏'}
      >
        {collapsed ? (
          <ChevronRight size={18} />
        ) : (
          <>
            <ChevronLeft size={18} />
            <span className="text-13">收起</span>
          </>
        )}
      </button>
    </motion.aside>
  )
}
