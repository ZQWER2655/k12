// [算法动画: 神经网络 — 层状节点前向传播可视化]
/**
 * 神经网络结构可视化（SVG）
 * - 按 structure 渲染 输入层 / 隐藏层 / 输出层 的节点与连线
 * - 高亮节点（highlight）用学段色脉冲；纯设计令牌（fill-line / fill-grade / stroke-line）
 */
import React from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/cn'

export interface NetStructure {
  input_nodes: number
  hidden_layers: number[]
  output_nodes: number
}

export interface NeuralNetworkVizProps {
  structure: NetStructure
  highlight?: { layer: number; index: number } | null
  className?: string
}

const W = 440
const H = 260

export default function NeuralNetworkViz({
  structure,
  highlight,
  className,
}: NeuralNetworkVizProps) {
  const layers = [structure.input_nodes, ...structure.hidden_layers, structure.output_nodes]
  const L = layers.length

  const positions: Array<Array<{ x: number; y: number }>> = layers.map((count, l) => {
    const x = ((l + 1) / (L + 1)) * W
    return Array.from({ length: count }, (_, n) => ({
      x,
      y: ((n + 1) / (count + 1)) * H,
    }))
  })

  const isActive = (l: number, n: number) =>
    highlight?.layer === l && highlight?.index === n

  return (
    <div className={cn('flex items-center justify-center rounded-lg border border-line bg-white p-3', className)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full max-w-[440px]" role="img" aria-label="神经网络结构">
        {/* 连线 */}
        {positions.slice(0, -1).map((layerPos, l) =>
          layerPos.map((p, n) =>
            positions[l + 1].map((q, m) => (
              <line
                key={`e-${l}-${n}-${m}`}
                x1={p.x}
                y1={p.y}
                x2={q.x}
                y2={q.y}
                className="stroke-line"
                strokeWidth={1}
              />
            )),
          ),
        )}
        {/* 节点 */}
        {positions.map((layerPos, l) =>
          layerPos.map((p, n) => {
            const active = isActive(l, n)
            return (
              <motion.circle
                key={`n-${l}-${n}`}
                cx={p.x}
                cy={p.y}
                animate={{ r: active ? 13 : 9 }}
                transition={{ duration: 0.25 }}
                className={active ? 'fill-grade' : 'fill-surface stroke-line'}
                strokeWidth={active ? 0 : 1.5}
              />
            )
          }),
        )}
      </svg>
    </div>
  )
}
