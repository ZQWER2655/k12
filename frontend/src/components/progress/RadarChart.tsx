/**
 * 能力雷达图（recharts）
 * - 展示各主题/维度的能力值；颜色用 var(--grade) 跟随学段主题
 * - 纯设计令牌（网格 / 文字均引用 CSS 变量）
 */
import React from 'react'
import { motion } from 'framer-motion'
import {
  Radar,
  RadarChart as RechartsRadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
} from 'recharts'
import { cn } from '@/lib/cn'

export interface RadarDatum {
  label: string
  value: number
}

export interface RadarChartProps {
  data: RadarDatum[]
  height?: number
  className?: string
  /** 数值上限，默认 100（能力百分比） */
  max?: number
}

export default function RadarChart({ data, height = 260, className, max = 100 }: RadarChartProps) {
  return (
    <motion.div
      className={cn('rounded-lg border border-line bg-white p-3', className)}
      style={{ height }}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <RechartsRadarChart data={data} outerRadius="70%">
          {/* 背景网格：同心多边形刻度环 + 轴线，依赖 var(--line) 设计令牌 */}
          <PolarGrid stroke="var(--line)" strokeWidth={1} />
          <PolarAngleAxis
            dataKey="label"
            tick={{ fill: 'var(--ink-sub)', fontSize: 12 }}
          />
          {/* 半径轴：固定 0-max 刻度，显示网格刻度数值，帮助用户判断能力高低 */}
          <PolarRadiusAxis
            angle={90}
            domain={[0, max]}
            tickCount={6}
            tick={{ fill: 'var(--ink-sub)', fontSize: 10 }}
            axisLine={{ stroke: 'var(--line)' }}
            tickFormatter={(v: number) => `${v}`}
          />
          <Radar
            name="能力值"
            dataKey="value"
            stroke="var(--grade)"
            fill="var(--grade)"
            fillOpacity={0.3}
            strokeWidth={2}
            dot={{ r: 2.5, fill: 'var(--grade)', strokeWidth: 0 }}
          />
          <Tooltip
            cursor={{ stroke: 'var(--line)', strokeWidth: 1 }}
            contentStyle={{
              borderRadius: 8,
              border: '1px solid var(--line)',
              background: '#fff',
              color: 'var(--ink)',
              fontSize: 12,
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
              padding: '6px 10px',
            }}
            labelStyle={{ color: 'var(--ink-sub)', marginBottom: 2 }}
            formatter={(value: number) => [`${value} / ${max}`, '能力值']}
          />
        </RechartsRadarChart>
      </ResponsiveContainer>
    </motion.div>
  )
}
