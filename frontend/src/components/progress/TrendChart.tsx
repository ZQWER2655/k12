/**
 * 学习趋势图（recharts 面积图）
 * - 按日期展示 平均得分 / 完成数 / 时长 三种序列之一
 * - 渐变填充引用 var(--grade)；网格与坐标轴用设计令牌变量
 */
import React from 'react'
import { motion } from 'framer-motion'
import { Area, AreaChart, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { cn } from '@/lib/cn'

export interface TrendDatum {
  date: string
  count: number
  duration: number
  avg_score: number
}

export type TrendSeries = 'avg_score' | 'count' | 'duration'

export interface TrendChartProps {
  data: TrendDatum[]
  series?: TrendSeries
  height?: number
  className?: string
}

const SERIES_LABEL: Record<TrendSeries, string> = {
  avg_score: '平均得分',
  count: '完成数',
  duration: '时长(分)',
}

export default function TrendChart({ data, series = 'avg_score', height = 260, className }: TrendChartProps) {
  return (
    <motion.div
      className={cn('rounded-lg border border-line bg-white p-3', className)}
      style={{ height }}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--grade)" stopOpacity={0.35} />
              <stop offset="100%" stopColor="var(--grade)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="date" tick={{ fill: 'var(--ink-sub)', fontSize: 11 }} stroke="var(--line)" />
          <YAxis tick={{ fill: 'var(--ink-sub)', fontSize: 11 }} stroke="var(--line)" />
          <Tooltip
            contentStyle={{
              borderRadius: 12,
              border: '1px solid var(--line)',
              fontSize: 12,
            }}
            labelStyle={{ color: 'var(--ink)' }}
          />
          <Area
            type="monotone"
            dataKey={series}
            name={SERIES_LABEL[series]}
            stroke="var(--grade)"
            strokeWidth={2}
            fill="url(#trendFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </motion.div>
  )
}
