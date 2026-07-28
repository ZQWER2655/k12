// [算法动画: 排序类 — 冒泡/选择/插入/快速/归并（柱状图 + 高亮语义）]
/**
 * [G-04 动画差异化] 排序柱状渲染器（冒泡/选择/插入/快排 共用，但高亮语义各异）：
 * - 冒泡：相邻 comparing(琥珀) + swapping(红) + 右侧 sorted(翠绿)
 * - 选择：scan(蓝) + min(紫) 指针 + 左侧 sorted + 长交换
 * - 插入：lifted(天蓝上浮) + 右移 comparing + 左侧 sorted
 * - 快排：pivot(靛) + 分区 range 框 + 递归 indent + divider
 */
import React from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/cn'
import type { SortBarFrame } from '@/utils/animationFrames'

const BAR_W = 28
const GAP = 8

function colorFor(i: number, f: SortBarFrame): string {
  if (f.swapping?.includes(i)) return 'bg-red-500 text-white border-red-600'
  if (f.lifted === i) return 'bg-sky-400 text-white border-sky-500'
  if (f.pointers?.some((p) => p.idx === i && p.tone === 'pivot')) return 'bg-indigo-500 text-white border-indigo-600'
  if (f.pointers?.some((p) => p.idx === i && p.tone === 'scan')) return 'bg-blue-500 text-white border-blue-600'
  if (f.pointers?.some((p) => p.idx === i && p.tone === 'min')) return 'bg-fuchsia-500 text-white border-fuchsia-600'
  if (f.comparing?.includes(i)) return 'bg-amber-400 text-ink border-amber-500'
  if (f.sorted?.includes(i)) return 'bg-emerald-500 text-white border-emerald-600'
  return 'bg-grade-soft text-grade border-line'
}

export default function SortBars({ frames, current }: { frames: SortBarFrame[]; current: number }) {
  const f = frames[Math.min(current, frames.length - 1)]
  if (!f) return null
  const max = Math.max(...f.data, 1)
  const range = f.range
  const dividerX = f.divider != null ? (f.divider + 1) * (BAR_W + GAP) : null

  return (
    <div className="w-full">
      {f.label && <div className="mb-2 text-13 font-medium text-ink-sub">{f.label}</div>}
      <div className="relative" style={{ paddingLeft: (f.indent ?? 0) * 10 }}>
        {/* 分区 range 框 */}
        {range && (
          <div
            className="pointer-events-none absolute top-0 bottom-0 rounded-lg bg-primary/5 ring-1 ring-primary/30"
            style={{
              left: range.left * (BAR_W + GAP),
              width: (range.right - range.left + 1) * BAR_W + (range.right - range.left) * GAP,
            }}
          />
        )}
        <div className="relative flex items-end gap-2">
          {f.data.map((v, i) => (
            <motion.div
              key={i}
              className={cn(
                'flex items-center justify-center rounded-md border text-12 font-semibold transition-colors duration-150',
                colorFor(i, f),
              )}
              style={{
                width: BAR_W,
                height: Math.max(18, (v / max) * 150),
                transform: f.lifted === i ? 'translateY(-20px)' : undefined,
                zIndex: f.lifted === i ? 10 : 1,
              }}
            >
              {v}
            </motion.div>
          ))}
          {/* 中线分割（归并/快排） */}
          {dividerX != null && (
            <div
              className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-primary/60"
              style={{ left: dividerX - GAP / 2 }}
            />
          )}
        </div>
      </div>
      {/* 图例 */}
      <div className="mt-3 flex flex-wrap gap-3 text-12 text-ink-sub">
        <span className="flex items-center gap-1"><i className="h-3 w-3 rounded-sm bg-amber-400" />比较</span>
        <span className="flex items-center gap-1"><i className="h-3 w-3 rounded-sm bg-red-500" />交换</span>
        <span className="flex items-center gap-1"><i className="h-3 w-3 rounded-sm bg-emerald-500" />已排序</span>
        <span className="flex items-center gap-1"><i className="h-3 w-3 rounded-sm bg-blue-500" />扫描</span>
        <span className="flex items-center gap-1"><i className="h-3 w-3 rounded-sm bg-fuchsia-500" />最小值</span>
        <span className="flex items-center gap-1"><i className="h-3 w-3 rounded-sm bg-indigo-500" />基准</span>
        <span className="flex items-center gap-1"><i className="h-3 w-3 rounded-sm bg-sky-400" />提取上浮</span>
      </div>
    </div>
  )
}
