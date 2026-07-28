export interface User {
  id: number
  username: string
  email?: string
  avatar?: string | null
  nickname?: string | null
  role?: 'student' | 'teacher' | 'admin'
  grade_level: GradeLevel
  learning_style?: LearningStyle
  total_score?: number
  streak_days?: number
  created_at: string
  updated_at: string
}

export type GradeLevel = 'primary_low' | 'primary_high' | 'middle_school' | 'high_school'

export type LearningStyle = 'visual' | 'auditory' | 'kinesthetic' | 'reading'

export interface LoginResponse {
  access_token: string
  token_type: string
  user: User
}

export interface LoginRequest {
  username: string
  password: string
}

export interface RegisterRequest {
  username: string
  password: string
  grade_level: GradeLevel
  nickname?: string
}

export interface UserRegisterInput {
  username: string
  password: string
  grade_level: GradeLevel
  nickname?: string
}

export interface UserLoginInput {
  username: string
  password: string
}

export interface UserProfileUpdateInput {
  nickname?: string
  grade_level?: GradeLevel
  avatar?: string
  learning_style?: LearningStyle
}
