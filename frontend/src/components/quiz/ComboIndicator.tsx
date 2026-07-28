/**
 * 连击指示
 * - combo >= 2 时显示，火焰图标 + 数字；连击数变化时整体弹一下
 * - 纯设计令牌（bg-grade-soft / text-grade）
 */
import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Flame } from 'lucide-react'
import { cn } from '@/lib/cn'

export interface ComboIndicatorProps {
  combo: number
  className?: string
}

export default function ComboIndicator({ combo, className }: ComboIndicatorProps) {
  const active = combo >= 2
  return (
    <AnimatePresence mode="popLayout">
      {active && (
        <motion.div
          key={combo}
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.6 }}
          transition={{ type: 'spring', stiffness: 420, damping: 22 }}
          className={cn(
            'flex items-center gap-1.5 rounded-full bg-grade-soft px-3 py-1.5 text-grade',
            className,
          )}
        >
          <Flame size={16} />
          <span className="text-13 font-semibold">{combo} 连击</span>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
