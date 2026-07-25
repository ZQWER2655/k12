/**
 * 建议条（横向可换行标签，点击填入输入框）
 * - framer-motion hover 上浮 + tap 缩放
 * - 仅 lucide 线性图标（Sparkles）
 */
import React from 'react'
import { motion } from 'framer-motion'
import { Sparkles } from 'lucide-react'
import { cn } from '@/lib/cn'

export interface SuggestionBarProps {
  suggestions: string[]
  onSelect: (text: string) => void
  className?: string
}

export default function SuggestionBar({ suggestions, onSelect, className }: SuggestionBarProps) {
  if (!suggestions.length) return null
  return (
    <div className={cn('flex flex-wrap gap-2', className)}>
      {suggestions.map((text, i) => (
        <motion.button
          key={`${text}-${i}`}
          type="button"
          onClick={() => onSelect(text)}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.97 }}
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-13 text-ink-sub transition-colors duration-200 hover:border-primary hover:text-ink"
        >
          <Sparkles size={14} className="text-grade" />
          {text}
        </motion.button>
      ))}
    </div>
  )
}
