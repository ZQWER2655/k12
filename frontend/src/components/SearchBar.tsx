/**
 * 搜索栏（lucide Search 线性图标 + 分类标签 + 清除按钮）
 * - 聚焦态：border 切学段主色 + shadow-hover（token 驱动，CSS 过渡）
 * - 分类标签使用学段主题色（选中 bg-grade-soft / text-grade）
 * - 仅用 lucide 线性图标，全程无 Emoji、无 Bot 图标
 */
import React, { useState } from 'react'
import { Search, X } from 'lucide-react'
import { cn } from '@/lib/cn'

export interface SearchCategory {
  key: string
  label: string
  icon?: React.ReactNode
}

export interface SearchBarProps {
  value: string
  onChange: (value: string) => void
  onSearch?: (value: string) => void
  placeholder?: string
  categories?: SearchCategory[]
  activeCategory?: string
  onCategoryChange?: (key: string) => void
  className?: string
}

export default function SearchBar({
  value,
  onChange,
  onSearch,
  placeholder = '搜索',
  categories,
  activeCategory,
  onCategoryChange,
  className,
}: SearchBarProps) {
  const [focused, setFocused] = useState(false)

  return (
    <div className={cn('w-full', className)}>
      {categories && categories.length > 0 && (
        <div className="mb-2 flex flex-wrap items-center gap-2">
          {categories.map((cat) => {
            const active = cat.key === activeCategory
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => onCategoryChange?.(cat.key)}
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-3 py-1 text-13 font-medium transition-colors duration-200',
                  active ? 'bg-grade-soft text-grade' : 'bg-surface text-ink-sub hover:text-ink',
                )}
              >
                {cat.icon && <span className="inline-flex shrink-0">{cat.icon}</span>}
                {cat.label}
              </button>
            )
          })}
        </div>
      )}
      <div
        className={cn(
          'flex h-11 items-center gap-2 rounded-lg border bg-white px-3 shadow-soft transition-all duration-200',
          focused ? 'border-primary shadow-hover' : 'border-line',
        )}
      >
        <Search size={18} className="shrink-0 text-ink-sub" />
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onSearch?.(value)
          }}
          placeholder={placeholder}
          className="h-full w-full bg-transparent text-15 text-ink outline-none placeholder:text-ink-sub"
        />
        {value && (
          <button
            type="button"
            aria-label="清除"
            onClick={() => onChange('')}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-ink-sub transition-colors duration-200 hover:bg-surface hover:text-ink"
          >
            <X size={14} />
          </button>
        )}
      </div>
    </div>
  )
}
