/**
 * 对话头像（学段线性图标 / 可选头像图）
 * - 无头像时显示当前学段规定图标（Sparkles/Rocket/Microscope/GraduationCap），跟随学段色
 * - 有头像 URL 时渲染图片（后端返回，不内置 Mock）
 * - 仅用 lucide 线性图标；禁 Bot 图标
 */
import React from 'react'
import { GRADE_ICONS } from '@/hooks/useGradeConfig'
import type { GradeLevel } from '@/types'
import { cn } from '@/lib/cn'

export interface AvatarProps {
  gradeLevel: GradeLevel
  src?: string | null
  name?: string
  size?: number
  className?: string
}

export default function Avatar({ gradeLevel, src, name, size = 36, className }: AvatarProps) {
  const GradeIcon = GRADE_ICONS[gradeLevel]
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-grade-soft text-grade',
        className,
      )}
      style={{ width: size, height: size }}
    >
      {src ? (
        <img src={src} alt={name ?? '头像'} className="h-full w-full object-cover" />
      ) : (
        <GradeIcon size={Math.round(size * 0.55)} />
      )}
    </span>
  )
}
