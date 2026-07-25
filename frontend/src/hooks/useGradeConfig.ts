import { useMemo } from 'react'
import { Sparkles, Rocket, Microscope, GraduationCap, type LucideIcon } from 'lucide-react'
import { GradeLevel, GradeInfo } from '../types'

// 学段配套 Lucide 线性图标（替代 emoji，仅用图标区分学段）
export const GRADE_ICONS: Record<GradeLevel, LucideIcon> = {
  primary_low: Sparkles, // 小学低年级
  primary_high: Rocket, // 小学高年级
  middle_school: Microscope, // 初中
  high_school: GraduationCap, // 高中
}

const GRADE_CONFIG: GradeInfo[] = [
  {
    key: 'primary_low',
    label: '小学低年级',
    range: '1-3年级',
    description: '用故事和游戏认识AI',
    features: ['绘本故事', '语音对话', '简单游戏'],
    color: '#FF6B6B',
    icon: GRADE_ICONS.primary_low,
  },
  {
    key: 'primary_high',
    label: '小学高年级',
    range: '4-6年级',
    description: '动手探索编程世界',
    features: ['互动问答', '动画讲解', '基础编程'],
    color: '#4ECDC4',
    icon: GRADE_ICONS.primary_high,
  },
  {
    key: 'middle_school',
    label: '初中',
    range: '7-9年级',
    description: '深入理解算法与原理',
    features: ['编程实践', '算法可视化', '项目挑战'],
    color: '#45B7D1',
    icon: GRADE_ICONS.middle_school,
  },
  {
    key: 'high_school',
    label: '高中',
    range: '10-12年级',
    description: '项目实战与深度学习',
    features: ['高级编程', '算法分析', 'AI项目'],
    color: '#96CEB4',
    icon: GRADE_ICONS.high_school,
  },
]

const GRADE_GREETINGS: Record<GradeLevel, string> = {
  primary_low: '小朋友你好呀！今天想学什么呢？',
  primary_high: '同学你好！准备好探索编程世界了吗？',
  middle_school: '你好！让我们一起深入AI的世界吧',
  high_school: '欢迎回来！今天想挑战什么？',
}

export const useGradeConfig = () => {
  const getGradeInfo = useMemo(() => {
    return (gradeLevel: GradeLevel): GradeInfo => {
      return GRADE_CONFIG.find((g) => g.key === gradeLevel) || GRADE_CONFIG[0]
    }
  }, [])

  const getGreeting = useMemo(() => {
    return (gradeLevel: GradeLevel): string => {
      return GRADE_GREETINGS[gradeLevel] || GRADE_GREETINGS.primary_low
    }
  }, [])

  return {
    gradeList: GRADE_CONFIG,
    getGradeInfo,
    getGreeting,
  }
}