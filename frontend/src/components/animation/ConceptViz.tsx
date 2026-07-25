/**
 * [G-04 动画差异化] 概念类算法渲染器（每种形态各异，互不复用）：
 * - MLTrainingViz：损失曲线下降 + 收敛标注
 * - DataFlowViz：流水线阶段推进 + 数据包
 * - CNNViz：卷积层堆叠 + 卷积核滑窗
 * - RNNViz：时间步时间线 + 隐藏态回环 + 梯度消失
 * - DecisionTreeViz：决策树路径高亮
 * - KMeansViz：散点聚类 + 质心移动
 */
import React from 'react'
// [算法动画: AI 概念类 — 模型训练/数据流/CNN/RNN/决策树/K-Means]
import { motion } from 'framer-motion'
import { cn } from '@/lib/cn'
import {
  CNN_LAYERS,
  DECISION_TREE,
  type MLFrame,
  type DataFlowFrame,
  type CNNFrame,
  type RNNFrame,
  type DTreeFrame,
  type KMeansFrame,
} from '@/utils/animationFrames'

const CLUSTER_COLORS = ['#3b82f6', '#d946ef', '#10b981']

/* ----------------------------- 模型训练：损失曲线 ----------------------------- */
export function MLTrainingViz({ frames, current }: { frames: MLFrame[]; current: number }) {
  const idx = Math.min(current, frames.length - 1)
  const f = frames[idx]
  const W = 520
  const H = 160
  const pad = 28
  const maxLoss = 2.6
  const n = frames.length
  const x = (i: number) => pad + (i / (n - 1)) * (W - 2 * pad)
  const y = (loss: number) => H - pad - (loss / maxLoss) * (H - 2 * pad)
  const points = frames.map((fr, i) => ({ x: x(i), y: y(fr.loss) }))
  const poly = points.slice(0, idx + 1).map((p) => `${p.x},${p.y}`).join(' ')
  return (
    <div className="w-full">
      <div className="mb-2 text-13 text-ink-sub">
        第 <span className="font-semibold text-ink">{f.epoch}</span> 轮 · 损失{' '}
        <span className="font-semibold text-ink">{f.loss}</span> ·{' '}
        <span className={f.phase === '收敛' ? 'text-grade' : 'text-primary'}>{f.phase}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
        <line x1={pad} y1={H - pad} x2={W - pad} y2={H - pad} stroke="#e2e8f0" />
        <line x1={pad} y1={pad} x2={pad} y2={H - pad} stroke="#e2e8f0" />
        <polyline points={poly} fill="none" stroke="#6366f1" strokeWidth={2.5} />
        {points.slice(0, idx + 1).map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={3} fill="#6366f1" />
        ))}
        {points[idx] && <circle cx={points[idx].x} cy={points[idx].y} r={5} fill="#4f46e5" stroke="#fff" strokeWidth={2} />}
      </svg>
      <div className="mt-1 text-12 text-ink-sub">损失随训练轮次单调下降并最终收敛</div>
    </div>
  )
}

/* ----------------------------- 数据流：流水线 ----------------------------- */
const FLOW_STAGES = ['数据采集', '数据预处理', '特征提取', '模型推理', '结果输出']
export function DataFlowViz({ frames, current }: { frames: DataFlowFrame[]; current: number }) {
  const f = frames[Math.min(current, frames.length - 1)]
  return (
    <div className="w-full">
      <div className="mb-2 text-13 text-ink-sub">
        当前阶段：<span className="font-semibold text-ink">{FLOW_STAGES[f.stage]}</span>
      </div>
      <div className="flex items-center gap-1">
        {FLOW_STAGES.map((s, i) => {
          const active = i === f.stage
          const done = i < f.stage
          return (
            <React.Fragment key={i}>
              <motion.div
                animate={{ scale: active ? 1.04 : 1 }}
                className={cn(
                  'flex flex-1 items-center justify-center rounded-lg border px-2 py-3 text-center text-12 font-medium',
                  active ? 'border-primary bg-primary/10 text-primary' : done ? 'border-grade bg-grade-soft text-grade' : 'border-line bg-white text-ink-sub',
                )}
              >
                {s}
              </motion.div>
              {i < FLOW_STAGES.length - 1 && <span className="px-1 text-ink-sub">→</span>}
            </React.Fragment>
          )
        })}
      </div>
      <div className="mt-3 text-12 text-ink-sub">数据包沿流水线逐级推进（区别于排序/查找的数组操作）</div>
    </div>
  )
}

/* ----------------------------- CNN：卷积层堆叠 + 滑窗 ----------------------------- */
function Grid({ r, c, tone, active }: { r: number; c: number; tone: string; active: boolean }) {
  const cells = []
  for (let i = 0; i < r; i++) {
    for (let j = 0; j < c; j++) {
      cells.push(<div key={`${i}-${j}`} className="h-3.5 w-3.5 rounded-sm border border-white/40 bg-white/25" />)
    }
  }
  return (
    <div
      className={cn('relative grid gap-0.5 rounded-md p-1.5', active ? 'bg-primary/15 ring-2 ring-primary' : 'bg-slate-200/60')}
      style={{ gridTemplateColumns: `repeat(${c}, minmax(0, 1fr))` }}
    >
      {cells}
      {tone === 'input' && active && (
        <div className="absolute h-3.5 w-3.5 rounded-sm border-2 border-red-500" style={{ left: 6, top: 6 }} />
      )}
    </div>
  )
}
export function CNNViz({ frames, current }: { frames: CNNFrame[]; current: number }) {
  const f = frames[Math.min(current, frames.length - 1)]
  return (
    <div className="w-full">
      <div className="mb-2 text-13 text-ink-sub">
        当前层：<span className="font-semibold text-ink">{CNN_LAYERS[f.layer].name}</span>
        {f.layer === 0 && f.kernel && (
          <span className="ml-2 text-red-500">卷积核滑动 @({f.kernel.r},{f.kernel.c})</span>
        )}
      </div>
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {CNN_LAYERS.map((layer, i) => (
          <React.Fragment key={i}>
            <div className="flex flex-col items-center gap-1">
              <Grid r={layer.r} c={layer.c} tone={layer.tone} active={i === f.layer} />
              <span className="text-11 text-ink-sub">{layer.name}</span>
            </div>
            {i < CNN_LAYERS.length - 1 && <span className="text-ink-sub">→</span>}
          </React.Fragment>
        ))}
      </div>
      <div className="mt-2 text-12 text-ink-sub">卷积核在输入上滑动提取特征，逐层堆叠（区别于普通柱状/树结构）</div>
    </div>
  )
}

/* ----------------------------- RNN：时间步时间线 ----------------------------- */
export function RNNViz({ frames, current }: { frames: RNNFrame[]; current: number }) {
  const f = frames[Math.min(current, frames.length - 1)]
  const n = frames.length
  const W = 520
  const H = 120
  const step = W / (n + 1)
  const cy = H / 2
  return (
    <div className="w-full">
      <div className="mb-2 text-13 text-ink-sub">
        时间步 <span className="font-semibold text-ink">t{f.step + 1}</span>
        {!f.gradientOk && <span className="ml-2 text-red-500">梯度消失风险</span>}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
        {Array.from({ length: n - 1 }).map((_, i) => {
          const x1 = step * (i + 1)
          const x2 = step * (i + 2)
          const vanishing = i >= 3
          return (
            <path
              key={i}
              d={`M ${x1} ${cy} Q ${(x1 + x2) / 2} ${cy - 34} ${x2} ${cy}`}
              fill="none"
              stroke={vanishing ? '#f87171' : '#6366f1'}
              strokeWidth={2}
              strokeDasharray={vanishing ? '4 3' : undefined}
            />
          )
        })}
        {Array.from({ length: n }).map((_, i) => {
          const x = step * (i + 1)
          const active = i === f.step
          return (
            <g key={i}>
              <circle cx={x} cy={cy} r={active ? 16 : 13} fill={active ? '#4f46e5' : '#c7d2fe'} stroke="#fff" strokeWidth={2} />
              <text x={x} y={cy + 4} textAnchor="middle" className="text-12 font-semibold fill-white">{i + 1}</text>
            </g>
          )
        })}
      </svg>
      <div className="mt-1 text-12 text-ink-sub">隐藏态沿时间步回环传递（区别于前馈网络一次性前向）</div>
    </div>
  )
}

/* ----------------------------- 决策树：路径高亮 ----------------------------- */
export function DecisionTreeViz({ frames, current }: { frames: DTreeFrame[]; current: number }) {
  const f = frames[Math.min(current, frames.length - 1)]
  const W = 520
  const H = 300
  const pad = 30
  const nodeXY = (x: number, y: number) => ({ cx: pad + x * (W - 2 * pad), cy: pad + y * (H - 2 * pad) })
  const byId = (id: number) => DECISION_TREE.nodes.find((nd) => nd.id === id)!
  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
        {DECISION_TREE.nodes.map((nd) => {
          const a = nodeXY(nd.x, nd.y)
          return nd.children.map((cid) => {
            const b = nodeXY(byId(cid).x, byId(cid).y)
            const onPath = f.activePath.includes(nd.id) && f.activePath.includes(cid)
            return (
              <line
                key={`${nd.id}-${cid}`}
                x1={a.cx}
                y1={a.cy}
                x2={b.cx}
                y2={b.cy}
                stroke={onPath ? '#10b981' : '#cbd5e1'}
                strokeWidth={onPath ? 3 : 2}
              />
            )
          })
        })}
        {DECISION_TREE.nodes.map((nd) => {
          const { cx, cy } = nodeXY(nd.x, nd.y)
          const on = f.activePath.includes(nd.id)
          return (
            <g key={nd.id}>
              <circle cx={cx} cy={cy} r={on ? 22 : 18} fill={on ? '#10b981' : '#fff'} stroke={on ? '#059669' : '#cbd5e1'} strokeWidth={2} />
              <text x={cx} y={cy + 4} textAnchor="middle" className={cn('text-11 font-semibold', on ? 'fill-white' : 'fill-ink')}>
                {nd.label.length > 3 ? nd.label.slice(0, 3) : nd.label}
              </text>
            </g>
          )
        })}
      </svg>
      <div className="mt-1 text-12 text-ink-sub">按判断问题逐层走到叶子节点（树形，区别于网络/柱状）</div>
    </div>
  )
}

/* ----------------------------- K-Means：散点聚类 ----------------------------- */
export function KMeansViz({ frames, current }: { frames: KMeansFrame[]; current: number }) {
  const f = frames[Math.min(current, frames.length - 1)]
  const W = 520
  const H = 220
  const sx = (x: number) => (x / 100) * W
  const sy = (y: number) => H - (y / 100) * H
  return (
    <div className="w-full">
      <div className="mb-2 text-13 text-ink-sub">
        迭代 <span className="font-semibold text-ink">{f.iteration}</span> · 质心持续向簇中心移动
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
        {f.points.map((p, i) => (
          <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={5} fill={CLUSTER_COLORS[p.cluster]} opacity={0.8} />
        ))}
        {f.centroids.map((c, i) => (
          <g key={i}>
            <circle cx={sx(c.x)} cy={sy(c.y)} r={10} fill="none" stroke={CLUSTER_COLORS[c.cluster]} strokeWidth={3} />
            <circle cx={sx(c.x)} cy={sy(c.y)} r={3} fill={CLUSTER_COLORS[c.cluster]} />
          </g>
        ))}
      </svg>
      <div className="mt-1 flex gap-3 text-12 text-ink-sub">
        {CLUSTER_COLORS.map((c, i) => (
          <span key={i} className="flex items-center gap-1">
            <i className="h-3 w-3 rounded-full" style={{ background: c }} />簇 {i + 1}
          </span>
        ))}
      </div>
    </div>
  )
}
