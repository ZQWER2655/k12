/**
 * [G-04 动画差异化] 堆排序二叉堆树渲染器：以"树"而非"柱状"呈现下沉/交换，
 * 与排序柱状渲染器形成明显形态差异。
 */
import React from 'react'
// [算法动画: 堆排序 — 二叉堆树形态可视化]
import { motion } from 'framer-motion'
import { cn } from '@/lib/cn'
import type { HeapFrame } from '@/utils/animationFrames'

const W = 520
const LEVEL_H = 64
const R = 18

function nodeCoord(i: number): { x: number; y: number } {
  const level = Math.floor(Math.log2(i + 1))
  const idxInLevel = i - (2 ** level - 1)
  const countInLevel = 2 ** level
  const x = ((idxInLevel + 0.5) / countInLevel) * W
  const y = level * LEVEL_H + 24
  return { x, y }
}

function nodeColor(i: number, f: HeapFrame): string {
  if (f.swapping && (f.swapping[0] === i || f.swapping[1] === i)) return 'bg-red-500 text-white border-red-600'
  if (f.comparing && (f.comparing[0] === i || f.comparing[1] === i)) return 'bg-amber-400 text-ink border-amber-500'
  if (f.sorted?.includes(i)) return 'bg-emerald-500 text-white border-emerald-600'
  return 'bg-grade-soft text-grade border-line'
}

export default function HeapViz({ frames, current }: { frames: HeapFrame[]; current: number }) {
  const f = frames[Math.min(current, frames.length - 1)]
  if (!f) return null
  const n = f.data.length
  const edges: { x1: number; y1: number; x2: number; y2: number }[] = []
  for (let i = 0; i < n; i++) {
    for (const c of [2 * i + 1, 2 * i + 2]) {
      if (c < n) {
        const a = nodeCoord(i)
        const b = nodeCoord(c)
        edges.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y })
      }
    }
  }
  const height = (Math.floor(Math.log2(n + 1))) * LEVEL_H + 60

  return (
    <div className="w-full">
      {f.label && <div className="mb-2 text-13 font-medium text-ink-sub">{f.label}</div>}
      <svg viewBox={`0 0 ${W} ${height}`} className="w-full">
        {edges.map((e, k) => (
          <line key={k} x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} stroke="#cbd5e1" strokeWidth={2} />
        ))}
        {f.data.map((v, i) => {
          const { x, y } = nodeCoord(i)
          return (
            <motion.g key={i} animate={{}}>
              <circle
                cx={x}
                cy={y}
                r={R}
                className={cn('stroke-2', nodeColor(i, f))}
                style={{ transition: 'fill 150ms' }}
              />
              <text x={x} y={y + 5} textAnchor="middle" className="text-12 font-semibold fill-current">
                {v}
              </text>
            </motion.g>
          )
        })}
      </svg>
      <div className="mt-2 flex gap-3 text-12 text-ink-sub">
        <span className="flex items-center gap-1"><i className="h-3 w-3 rounded-full bg-amber-400" />比较</span>
        <span className="flex items-center gap-1"><i className="h-3 w-3 rounded-full bg-red-500" />交换</span>
        <span className="flex items-center gap-1"><i className="h-3 w-3 rounded-full bg-emerald-500" />已归位</span>
      </div>
    </div>
  )
}
