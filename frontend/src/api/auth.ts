import api from './client'
import { LoginResponse, User, UserLoginInput, UserProfileUpdateInput, UserRegisterInput, GradeInfo, GradeLevel, LearningStyle } from '../types'

interface AuthApiResponse {
  id: number
  username: string
  email?: string
  avatar?: string | null
  nickname?: string | null
  grade_level: string
  learning_style?: string
  total_score?: number
  streak_days?: number
  created_at: string
  updated_at: string
  access_token: string
  token_type: string
}

/**
 * 类型收窄函数 — 将后端返回的 string 安全转换为 GradeLevel 联合类型
 */
const VALID_GRADE_LEVELS: readonly string[] = ['primary_low', 'primary_high', 'middle_school', 'high_school']

function parseGradeLevel(value: string): GradeLevel {
  return VALID_GRADE_LEVELS.includes(value) ? (value as GradeLevel) : 'primary_low'
}

const VALID_LEARNING_STYLES: readonly string[] = ['visual', 'auditory', 'kinesthetic', 'reading']

function parseLearningStyle(value?: string): LearningStyle | undefined {
  if (!value) return undefined
  return VALID_LEARNING_STYLES.includes(value) ? (value as LearningStyle) : undefined
}

export const authApi = {
  register: async (data: UserRegisterInput): Promise<LoginResponse> => {
    const response = await api.post<AuthApiResponse>('/auth/register', data)
    const apiData = response.data
    return {
      access_token: apiData.access_token,
      token_type: apiData.token_type,
      user: {
        id: apiData.id,
        username: apiData.username,
        email: apiData.email,
        avatar: apiData.avatar,
        nickname: apiData.nickname,
        grade_level: parseGradeLevel(apiData.grade_level),
        learning_style: parseLearningStyle(apiData.learning_style),
        total_score: apiData.total_score,
        streak_days: apiData.streak_days,
        created_at: apiData.created_at,
        updated_at: apiData.updated_at,
      },
    }
  },

  login: async (data: UserLoginInput): Promise<LoginResponse> => {
    const response = await api.post<AuthApiResponse>('/auth/login', data)
    const apiData = response.data
    return {
      access_token: apiData.access_token,
      token_type: apiData.token_type,
      user: {
        id: apiData.id,
        username: apiData.username,
        email: apiData.email,
        avatar: apiData.avatar,
        nickname: apiData.nickname,
        grade_level: parseGradeLevel(apiData.grade_level),
        learning_style: parseLearningStyle(apiData.learning_style),
        total_score: apiData.total_score,
        streak_days: apiData.streak_days,
        created_at: apiData.created_at,
        updated_at: apiData.updated_at,
      },
    }
  },

  getCurrentUser: async (): Promise<User> => {
    const response = await api.get<User>('/auth/me')
    return response.data
  },

  updateProfile: async (data: UserProfileUpdateInput): Promise<User> => {
    const response = await api.put<User>('/auth/profile', data)
    return response.data
  },

  logout: () => {
    localStorage.removeItem('k12_ai_token')
    localStorage.removeItem('k12_ai_user')
    window.location.href = '/login'
  },
}

export const gradeApi = {
  getGradeInfo: async (): Promise<GradeInfo[]> => {
    const response = await api.get('/grades/info')
    return response.data
  },

  getGradeDetail: async (gradeKey: string): Promise<GradeInfo> => {
    const response = await api.get(`/grades/info/${gradeKey}`)
    return response.data
  },
}