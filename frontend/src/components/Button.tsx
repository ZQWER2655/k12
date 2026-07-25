/**
 * 统一按钮组件（唯一真源）
 * - 固定 44px 高度、14px 圆角（来自 .btn-base 设计原语）
 * - 三种语义变体：primary / secondary / ghost
 * - 两种尺寸：md（默认）/ sm
 * - loading 时显示旋转指示器并禁用交互
 * - 交互动画使用 framer-motion（hover 微放大、tap 微缩小）
 * - 全程仅用设计令牌，禁止硬编码色值与尺寸
 */
import React from 'react'
import { motion, type HTMLMotionProps } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/cn'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost'
export type ButtonSize = 'sm' | 'md'

export interface ButtonProps extends HTMLMotionProps<'button'> {
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
  loading?: boolean
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
  children?: React.ReactNode
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-white hover:shadow-hover',
  secondary: 'bg-white border border-line text-ink hover:shadow-hover',
  ghost: 'bg-transparent text-ink-sub hover:bg-surface',
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-9 px-3 text-13 rounded-lg',
  md: 'h-11 px-5 text-15 rounded-lg',
}

export default function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  leftIcon,
  rightIcon,
  className,
  children,
  disabled,
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading
  return (
    <motion.button
      type="button"
      disabled={isDisabled}
      whileHover={isDisabled ? undefined : { scale: 1.02 }}
      whileTap={isDisabled ? undefined : { scale: 0.98 }}
      className={cn(
        'btn-base',
        SIZE_CLASSES[size],
        VARIANT_CLASSES[variant],
        fullWidth && 'w-full',
        disabled && 'cursor-not-allowed opacity-50 hover:shadow-none',
        loading && 'cursor-wait opacity-80',
        className,
      )}
      {...rest}
    >
      {loading ? (
        <Loader2 size={size === 'sm' ? 14 : 16} className="mr-2 inline animate-spin" />
      ) : (
        leftIcon && <span className="mr-2 inline-flex shrink-0">{leftIcon}</span>
      )}
      {children}
      {rightIcon && <span className="ml-2 inline-flex shrink-0">{rightIcon}</span>}
    </motion.button>
  )
}
