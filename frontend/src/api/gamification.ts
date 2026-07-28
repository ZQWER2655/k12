/**
 * 游戏化系统 API
 * 对应后端 app/api/v1/gamification.py（前缀 /gamification）
 * - 任务列表、积分商城需登录（client.ts 自动注入 token）
 */
import api from './client'

export interface TaskDTO {
  id: number
  code: string
  title: string
  desc: string
  type: string // daily | weekly
  reward: { stars: number; score: number }
  progress: number
  total: number
  done: boolean
  claimed: boolean
  action_type: string
}

export interface ShopItemDTO {
  id: number
  code: string
  name: string
  desc: string
  cost: number
  category: string
  icon_key: string
  is_consumable: boolean
  user_has_redeemed?: boolean
}

export interface RedeemDTO {
  ok: boolean
  message: string
  remaining: number
}

export interface CompleteTaskDTO {
  ok: boolean
  done: boolean
  progress: number
  total: number
  awarded_score: number
  awarded_stars?: number
}

export const gamificationApi = {
  /** 获取每日 / 周任务及当前进度 */
  getTasks: (type: 'daily' | 'weekly') =>
    api.get<TaskDTO[]>('/gamification/tasks', { params: { type } }),

  /** 获取积分商城在售商品 */
  getShop: () => api.get<ShopItemDTO[]>('/gamification/shop'),

  /** 完成任务（按任务 code 累加进度，达成后发放积分） */
  completeTask: (code: string) =>
    api.post<CompleteTaskDTO>(`/gamification/tasks/${code}/complete`),

  /** 用积分兑换商品（按商品 code 扣减 total_score） */
  redeem: (code: string) =>
    api.post<RedeemDTO>(`/gamification/shop/${code}/redeem`),
}
