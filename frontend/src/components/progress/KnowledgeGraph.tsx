/**
 * 知识图谱（SVG）
 * - 按 topic_layer 分层布局节点，连线表示依赖关系
 * - 纯设计令牌（fill-grade-soft / stroke-grade / var 颜色）；节点标题小字标注
 */
import React from 'react'
import { motion } from 'framer-motion'
import type { KnowledgeGraphData } from '@/types/api'
import { cn } from '@/lib/cn'

/** 节点状态（由页面从 /learning/path 的 PathNode.status 派生，不改底层类型） */
export type KnowledgeNodeStatus = 'locked' | 'in_progress' | 'completed'

export interface KnowledgeGraphProps {
  data: KnowledgeGraphData
  /** 节点 id → 状态；缺省节点视为锁定（灰） */
  statusMap?: Record<string, KnowledgeNodeStatus>
  className?: string
}

const W = 460
const H = 320

/** 三色：锁定=灰、进行中=学段色、完成=绿 */
const NODE_STATUS_CLASS: Record<KnowledgeNodeStatus, string> = {
  locked: 'fill-surface stroke-line',
  in_progress: 'fill-grade-soft stroke-grade',
  completed: 'fill-emerald-50 stroke-emerald-500',
}

export default function KnowledgeGraph({ data, statusMap, className }: KnowledgeGraphProps) {
  const layers = [...new Set(data.nodes.map((n) => n.topic_layer))].sort((a, b) => a - b)
  const layerIndex = new Map(layers.map((l, i) => [l, i]))

  const byLayer = new Map<number, KnowledgeGraphData['nodes']>()
  data.nodes.forEach((n) => {
    const arr = byLayer.get(n.topic_layer) ?? []
    arr.push(n)
    byLayer.set(n.topic_layer, arr)
  })

  const pos = new Map<string, { x: number; y: number }>()
  byLayer.forEach((nodes, layer) => {
    const li = layerIndex.get(layer) ?? 0
    const x = ((li + 1) / (layers.length + 1)) * W
    nodes.forEach((n, i) => {
      const y = ((i + 1) / (nodes.length + 1)) * H
      pos.set(n.id, { x, y })
    })
  })

  return (
    <div className={cn('flex items-center justify-center rounded-lg border border-line bg-white p-3', className)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full max-w-[460px]" role="img" aria-label="知识图谱">
        {data.edges.map((e, i) => {
          const a = pos.get(e.source)
          const b = pos.get(e.target)
          if (!a || !b) return null
          return (
            <line key={`e-${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="stroke-line" strokeWidth={1} />
          )
        })}
        {data.nodes.map((n, i) => {
          const p = pos.get(n.id)
          if (!p) return null
          const status: KnowledgeNodeStatus = statusMap?.[n.id] ?? 'locked'
          return (
            <motion.g
              key={n.id}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, delay: i * 0.02 }}
              style={{ transformOrigin: `${p.x}px ${p.y}px` }}
            >
              <circle
                cx={p.x}
                cy={p.y}
                r={8}
                className={NODE_STATUS_CLASS[status]}
                strokeWidth={1.5}
              />
              <text x={p.x} y={p.y - 12} textAnchor="middle" className="fill-ink-sub" style={{ fontSize: 9 }}>
                {n.title.length > 8 ? `${n.title.slice(0, 8)}…` : n.title}
              </text>
            </motion.g>
          )
        })}
      </svg>
    </div>
  )
}
