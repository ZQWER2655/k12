/**
 * 答对星爆特效
 * - 围绕中心向四周迸发的 Star 粒子（framer-motion x/y 位移 + 淡出）
 * - 由 show 控制触发；纯设计令牌（fill-grade / text-grade）
 */
import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Star } from 'lucide-react'
import { cn } from '@/lib/cn'

export interface StarBurstProps {
  show: boolean
  count?: number
  className?: string
}

export default function StarBurst({ show, count = 8, className }: StarBurstProps) {
  const particles = Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2
    const distance = 46 + (i % 3) * 12
    return {
      id: i,
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance,
      delay: (i % 3) * 0.04,
    }
  })

  return (
    <div className={cn('pointer-events-none relative', className)} aria-hidden>
      <AnimatePresence>
        {show &&
          particles.map((p) => (
            <motion.span
              key={p.id}
              className="absolute left-1/2 top-1/2"
              style={{ marginLeft: -8, marginTop: -8 }}
              initial={{ opacity: 1, scale: 0.4, x: 0, y: 0 }}
              animate={{ opacity: 0, scale: 1.1, x: p.x, y: p.y }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6, delay: p.delay, ease: 'easeOut' }}
            >
              <Star size={16} className="fill-grade text-grade" />
            </motion.span>
          ))}
      </AnimatePresence>
    </div>
  )
}
