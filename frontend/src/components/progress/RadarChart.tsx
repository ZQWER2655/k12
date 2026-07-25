/**
 * 能力雷达图（recharts）
 * - 展示各主题/维度的能力值；颜色用 var(--grade) 跟随学段主题
 * - 纯设计令牌（网格 / 文字均引用 CSS 变量）
 */
import React from 'react'
import { motion } from 'framer-motion'
import { Radar, RadarChart as RechartsRadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from 'recharts'
import { cn } from '@/lib/cn'

export interface RadarDatum {
  label: string
  value: number
}

export interface RadarChartProps {
  data: RadarDatum[]
  height?: number
  className?: string
}

export default function RadarChart({ data, height = 260, className }: RadarChartProps) {
  return (
    <motion.div
      className={cn('rounded-lg border border-line bg-white p-3', className)}
      style={{ height }}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <RechartsRadarChart data={data} outerRadius="75%">
          <PolarGrid stroke="var(--line)" />
          <PolarAngleAxis dataKey="label" tick={{ fill: 'var(--ink-sub)', fontSize: 12 }} />
          <PolarRadiusAxis tick={{ fill: 'var(--ink-sub)', fontSize: 10 }} stroke="var(--line)" />
          <Radar
            name="能力"
            dataKey="value"
            stroke="var(--grade)"
            fill="var(--grade)"
            fillOpacity={0.35}
            strokeWidth={2}
          />
        </RechartsRadarChart>
      </ResponsiveContainer>
    </motion.div>
  )
}
