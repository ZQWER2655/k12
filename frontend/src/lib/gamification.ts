/**
 * 游戏化系统配置
 * - 星星进化体系（参考荒野乱斗）：积累星星 → 星球进化
 * - 任务体系：每日任务 / 周任务 / 月报表
 * - 积分兑换商城
 * 星球进化路线：地球 → 月球 → 太阳 → 恒星 → 银河（用矢量图标呈现）
 * 每个星球 3 颗星，集满后进化到下一星球
 */
import type { LucideIcon } from 'lucide-react'
import { Globe, Moon, Sun, Star, Sparkles, Image, BookOpen, Timer, Library, Gift } from 'lucide-react'

export interface EvolutionTier {
  id: number
  name: string
  icon: LucideIcon
  gradient: string
  starsNeeded: number // 该星球需要的星星总数
  desc: string
}

export const EVOLUTION_TIERS: EvolutionTier[] = [
  { id: 0, name: '地球', icon: Globe, gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', starsNeeded: 0, desc: '万物起始，打好基础' },
  { id: 1, name: '月球', icon: Moon, gradient: 'linear-gradient(135deg, #cfd9df 0%, #e2ebf0 100%)', starsNeeded: 30, desc: '稳步成长，渐入佳境' },
  { id: 2, name: '太阳', icon: Sun, gradient: 'linear-gradient(135deg, #f6d365 0%, #fda085 100%)', starsNeeded: 80, desc: '光芒四射，小有所成' },
  { id: 3, name: '恒星', icon: Star, gradient: 'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)', starsNeeded: 150, desc: '光芒璀璨，独当一面' },
  { id: 4, name: '银河', icon: Sparkles, gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', starsNeeded: 300, desc: '浩瀚无垠，编程大师' },
]

/** 根据总星星数计算当前进化等级 */
export function getEvolutionLevel(totalStars: number): {
  current: EvolutionTier
  next: EvolutionTier | null
  starsInCurrent: number
  starsToNext: number
  progress: number // 0-1
} {
  let current = EVOLUTION_TIERS[0]
  let next: EvolutionTier | null = null

  for (let i = 0; i < EVOLUTION_TIERS.length; i++) {
    if (totalStars >= EVOLUTION_TIERS[i].starsNeeded) {
      current = EVOLUTION_TIERS[i]
      next = EVOLUTION_TIERS[i + 1] ?? null
    }
  }

  const starsInCurrent = totalStars - current.starsNeeded
  const starsToNext = next ? next.starsNeeded - current.starsNeeded : 0
  const progress = next ? Math.min(1, starsInCurrent / starsToNext) : 1

  return { current, next, starsInCurrent, starsToNext, progress }
}

// ============ 任务体系 ============

export interface GameTask {
  id: string
  title: string
  desc: string
  reward: { stars: number; score: number }
  type: 'daily' | 'weekly' | 'monthly'
  progress: number
  total: number
  done: boolean
  claimed?: boolean
  actionType: string
}

// 每日任务 / 周任务前端兜底示例数据已移除，统一由后端任务系统提供（game_api.getTasks）

/** 积分商城兑换项 */
export interface ShopItem {
  id: string
  name: string
  icon: LucideIcon
  cost: number
  category: 'theme' | 'avatar' | 'feature' | 'physical'
  desc: string
  consumable?: boolean // True=消耗品（可重复兑换）；False/undefined=一次性奖励
  userHasRedeemed?: boolean // 当前用户是否已兑换（一次性奖励用于前端禁用）
}

// 积分商城前端兜底示例数据已移除，统一由后端商城系统提供（game_api.getShop）

// ============ icon_key → Lucide 组件映射 ============
// 后端商城商品只存 icon_key（字符串），前端据此映射成矢量图标。
export const ICON_KEY_MAP: Record<string, LucideIcon> = {
  globe: Globe,
  moon: Moon,
  sun: Sun,
  star: Star,
  sparkles: Sparkles,
  image: Image,
  'book-open': BookOpen,
  timer: Timer,
  library: Library,
}

/** 根据后端 icon_key 取对应图标，未知 key 回退到 Gift */
export function iconForKey(key?: string | null): LucideIcon {
  if (key && ICON_KEY_MAP[key]) return ICON_KEY_MAP[key]
  return Gift
}

// ============ 每日推荐：学生案例 ============
// 原 FEATURED_STUDENT 示例数据已移除，后续对接真实数据源
