/**
 * 统一输入框组件（唯一真源）
 * - 固定 44px 高、14px 圆角、聚焦学段色描边
 * - 支持 label / 错误态柔和红提示 / 左侧图标
 * - 错误态使用 Tailwind 默认 red 令牌（非硬编码 hex）
 */
import React from 'react'
import { cn } from '@/lib/cn'

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  leftIcon?: React.ReactNode
  fullWidth?: boolean
}

export default function Input({
  label,
  error,
  leftIcon,
  fullWidth = true,
  className,
  id,
  ...rest
}: InputProps) {
  const inputId = id || React.useId()
  const hasError = !!error
  const describedBy = hasError ? `${inputId}-error` : rest['aria-describedby']
  const ariaLabel =
    rest['aria-label'] ?? (label ? undefined : (rest.placeholder as string | undefined))
  return (
    <div className={cn(fullWidth && 'w-full')}>
      {label && (
        <label htmlFor={inputId} className="mb-2 block text-13 font-medium text-ink">
          {label}
        </label>
      )}
      <div className="relative">
        {leftIcon && (
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-sub">
            {leftIcon}
          </span>
        )}
        <input
          id={inputId}
          aria-invalid={hasError || undefined}
          aria-describedby={describedBy}
          aria-label={ariaLabel}
          className={cn(
            'h-11 w-full rounded-lg border bg-white px-card-x text-15 text-ink outline-none transition-all duration-200',
            'placeholder:text-ink-sub',
            leftIcon && 'pl-11',
            hasError
              ? 'border-red-400 focus:border-red-400'
              : 'border-line focus:border-primary focus:shadow-soft',
            className,
          )}
          {...rest}
        />
      </div>
      {hasError && (
        <p id={`${inputId}-error`} role="alert" className="mt-2 text-13 text-red-500">
          {error}
        </p>
      )}
    </div>
  )
}
