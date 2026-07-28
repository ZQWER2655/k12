import type { LucideIcon } from 'lucide-react'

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

export interface GradeInfo {
  key: GradeLevel
  label: string
  range: string
  description: string
  features: string[]
  color: string
  icon: LucideIcon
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

export interface Message {
  id: string
  conversationId: string
  role: 'user' | 'assistant' | 'system'
  content: string
  contentType: 'text' | 'image' | 'code' | 'markdown'
  timestamp: string
}

export interface Conversation {
  id: string
  userId: string
  title: string
  messages: Message[]
  createdAt: string
  updatedAt: string
}

export interface LessonPlan {
  id: string
  title: string
  description: string
  grade: string
  subject: string
  duration: number
  objectives: string[]
  content: string
  createdAt: string
}

export interface KnowledgeNode {
  id: string
  title: string
  description: string
  type: 'concept' | 'example' | 'question' | 'code'
  parentId?: string
  childrenIds: string[]
  metadata: Record<string, unknown>
}

export interface CodeExecutionResult {
  id: string
  code: string
  language: string
  output: string
  error?: string
  status: 'pending' | 'running' | 'completed' | 'error'
  createdAt: string
}

export interface ChatResponse {
  message: Message
  sources?: {
    id: string
    title: string
    content: string
    score: number
  }[]
}

export interface LearningProgress {
  total_topics: number
  completed_topics: number
  current_streak: number
  total_time: number
}

export interface RecommendedContent {
  id: string
  title: string
  description: string
  type: 'lesson' | 'quiz' | 'video' | 'game'
  grade_level: GradeLevel
}

export interface RecentConversation {
  id: string
  title: string
  last_message: string
  timestamp: string
}

export interface Question {
  id?: string
  type: 'choice' | 'fill' | 'match' | 'bool'
  content: string
  options?: string[]
  correct_answer: string | number
  explanation?: string
  score?: number
  order?: number
}

export interface Quiz {
  id?: string
  title: string
  topic: string
  grade_level: string
  difficulty?: number
  questions_count?: number
  time_limit?: number
  is_active?: boolean
  questions?: Question[]
}

export interface Level {
  level: number
  unlocked: boolean
  best_stars: number
  completed: boolean
  time_limit: number
  question_count: number
}

export interface Topic {
  id: string
  name: string
  description: string
  unlock_stars: number
  completed?: boolean
  unlocked?: boolean
  best_stars?: number
  levels?: number
}

export interface TopicLevelResponse {
  levels: Level[]
  topic: {
    id: string
    name: string
    description: string
  }
}

export interface TopicListResponse {
  topics: Topic[]
  user_stars: number
}

export interface QuizGenerateRequest {
  topic_id: string
  num_questions?: number
}

export interface SubmitAnswerRequest {
  question_id: string
  answer: string | number
  quiz_id?: string
}

export interface AnswerResult {
  question_id: string
  is_correct: boolean
  correct_answer: string | number
  user_answer: string | number
  explanation?: string
  points: number
  combo: number
}

export interface QuizSubmitRequest {
  quiz_id?: string
  answers: Array<{ question_id: string; answer: string | number }>
}

export interface QuizResultResponse {
  quiz_id?: string
  score: number
  total_score: number
  stars: number
  correct_count: number
  total_count: number
  combo: number
  max_combo: number
  is_passed: boolean
  points_earned: number
  results: AnswerResult[]
}

export interface UserProgressResponse {
  total_points: number
  total_stars: number
  total_quizzes: number
  total_correct: number
  total_answered: number
  max_combo: number
  daily_streak: number
}

export interface LeaderboardItem {
  username: string
  total_points: number
  total_stars: number
  total_score: number
  weekly_score?: number
  rank: number
}

export interface LeaderboardResponse {
  leaderboard: LeaderboardItem[]
}
