/**
 * 学习报告
 * - 汇总报告期内的核心指标（天数 / 完成 / 进行中 / 记录 / 均分 / 时长）
 * - 复用 StatCard 原语；图标用 lucide 线性图标
 */
import React from 'react'
import { CalendarDays, CheckCircle2, Activity, FileText, Target, Clock } from 'lucide-react'
import type { ReportData } from '@/types/api'
import StatCard from '@/components/StatCard'

export interface LearningReportProps {
  report: ReportData
  className?: string
}

export default function LearningReport({ report, className }: LearningReportProps) {
  return (
    <div className={className}>
      <div className="mb-4">
        <h3 className="text-18 font-semibold text-ink">
          {report.period === 'week' ? '本周' : '本月'}学习报告
        </h3>
        <p className="text-13 text-ink-sub">
          {report.start_date} ~ {report.end_date}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard
          label="学习天数"
          value={report.total_learning_days}
          icon={<CalendarDays size={18} />}
          trend={`本期 ${report.period_records} 条记录`}
          trendTone="up"
        />
        <StatCard
          label="完成主题"
          value={report.total_completed}
          icon={<CheckCircle2 size={18} />}
          trend={`进行中 ${report.total_in_progress}`}
        />
        <StatCard
          label="平均得分"
          value={report.average_score.toFixed(1)}
          icon={<Target size={18} />}
          trendTone="flat"
        />
        <StatCard
          label="总学习时长"
          value={`${report.total_duration} 分`}
          icon={<Clock size={18} />}
          trend={`本期 ${report.period_duration} 分`}
        />
        <StatCard
          label="累计记录"
          value={report.total_records}
          icon={<FileText size={18} />}
        />
        <StatCard
          label="活跃度"
          value={report.total_learning_days}
          icon={<Activity size={18} />}
          trend="天"
        />
      </div>
    </div>
  )
}
