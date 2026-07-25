// [算法动画: 线性搜索 / 二分查找 — 横向数组 + 光标/范围框]
/**
 * [G-04 动画差异化] 查找类渲染器：
 * - LinearSearchViz：单光标从左到右顺序扫描，命中绽放（区别于排序的成对错位交换）
 * - BinarySearchViz：范围框持续收缩 + 中点高亮（区间缩放，区别于顺序扫描）
 */
import React from 'react'
import { motion } from 'framer-motion'
import { Check } from 'lucide-react'
import { cn } from '@/lib/cn'
import type { LinearFrame, BinaryFrame } from '@/utils/animationFrames'

const CELL_W = 40
const GAP = 8

export function LinearSearchViz({
  frames,
  current,
  data,
  target,
}: {
  frames: LinearFrame[]
  current: number
  data: number[]
  target: number
}) {
  const f = frames[Math.min(current, frames.length - 1)]
  if (!f) return null
  return (
    <div className="w-full">
      <div className="mb-2 text-13 text-ink-sub">
        目标值 <span className="rounded-full bg-grade-soft px-2 py-0.5 font-semibold text-grade">{target}</span>
        {f.found === true && <span className="ml-2 text-grade">命中！</span>}
        {f.found === false && <span className="ml-2 text-red-500">未找到</span>}
      </div>
      <div className="flex flex-wrap gap-2">
        {data.map((v, i) => {
          const isCursor = f.cursor === i
          const isChecked = f.checked.includes(i)
          const isFound = f.found === true && f.cursor === i
          return (
            <motion.div
              key={i}
              animate={{ scale: isCursor || isFound ? 1.12 : 1 }}
              transition={{ duration: 0.18 }}
              className={cn(
                'flex h-12 w-12 items-center justify-center rounded-lg border text-15 font-semibold transition-colors duration-200',
                isFound
                  ? 'border-grade bg-grade-soft text-grade'
                  : isCursor
                    ? 'border-primary bg-primary/10 text-primary'
                    : isChecked
                      ? 'border-line bg-slate-100 text-slate-400'
                      : 'border-line bg-white text-ink',
              )}
            >
              {isFound ? <Check size={18} /> : v}
            </motion.div>
          )
        })}
      </div>
      <div className="mt-3 text-12 text-ink-sub">单光标顺序扫描（已检查元素变灰）</div>
    </div>
  )
}

export function BinarySearchViz({ frames, current }: { frames: BinaryFrame[]; current: number }) {
  const f = frames[Math.min(current, frames.length - 1)]
  if (!f) return null
  const data = f.data
  const inRange = (i: number) => i >= f.range.left && i <= f.range.right
  return (
    <div className="w-full">
      <div className="mb-2 text-13 text-ink-sub">
        目标值 <span className="rounded-full bg-grade-soft px-2 py-0.5 font-semibold text-grade">{data[f.mid] ?? '-'}</span>
        {f.found === true && <span className="ml-2 text-grade">命中中点！</span>}
        {f.found === false && <span className="ml-2 text-red-500">未找到</span>}
      </div>
      <div className="relative">
        {f.found !== true && (
          <div
            className="pointer-events-none absolute top-0 bottom-0 rounded-lg bg-primary/5 ring-1 ring-primary/30"
            style={{
              left: f.range.left * (CELL_W + GAP),
              width: (f.range.right - f.range.left + 1) * CELL_W + (f.range.right - f.range.left) * GAP,
            }}
          />
        )}
        <div className="relative flex gap-2">
          {data.map((v, i) => {
            const isMid = f.mid === i && f.found !== false
            const dim = !inRange(i) && f.found !== false
            return (
              <motion.div
                key={i}
                animate={{ scale: isMid ? 1.12 : 1 }}
                className={cn(
                  'flex h-12 w-12 items-center justify-center rounded-lg border text-15 font-semibold transition-all duration-200',
                  f.found === true && isMid
                    ? 'border-grade bg-grade-soft text-grade'
                    : isMid
                      ? 'border-primary bg-primary/10 text-primary'
                      : dim
                        ? 'border-line bg-white text-slate-300'
                        : 'border-line bg-white text-ink',
                )}
              >
                {v}
              </motion.div>
            )
          })}
        </div>
      </div>
      <div className="mt-3 text-12 text-ink-sub">范围框持续收缩，每次只比较中点（区别于顺序扫描）</div>
    </div>
  )
}
