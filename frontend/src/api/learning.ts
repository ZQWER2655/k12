/**
 * 学习相关 API
 *
 * 从原 utils/api.ts 迁移，统一使用 api/client.ts 的 axios 实例。
 */
import api from './client';
import type {
  LearningPathResponse,
  ProgressData,
  RecommendationItem,
  Recommendations,
  LearningProfile,
  WeakPoint,
  ReportData,
  Exercise,
  RunCodeResponse,
  SubmitCodeResponse,
  HintResponse,
  ExplanationResponse,
  GenerateProblemResponse,
} from '../types/api';

// ===== 学习记录（可关键词检索） =====
export interface LearningRecordItem {
  id: string
  topic: string
  knowledge_point_id: string | null
  knowledge_point_title: string | null
  status: string
  score: number | null
  duration: number | null
  interaction_type: string
  created_at: string | null
}

export interface LearningRecordsResponse {
  total: number
  page: number
  page_size: number
  items: LearningRecordItem[]
}

export interface RecordsQuery {
  keyword?: string
  interaction_type?: 'dialogue' | 'quiz' | 'coding' | 'reading'
  status?: 'not_started' | 'in_progress' | 'completed'
  start_date?: string
  end_date?: string
  page?: number
  page_size?: number
}

export interface RunInteractiveResponse {
  success: boolean | null
  output?: string
  error?: string
  waiting_for_input?: boolean
  /** 子进程是否仍在运行。为 true 时前端应保留会话与「停止」按钮（如死循环、超长计算、或正在等待输入）。 */
  running?: boolean
  session_id?: string
  time_used?: number
}

export const learningApi = {
  getLearningPath: () => api.get<LearningPathResponse>('/learning/path'),

  getProgress: () => api.get<ProgressData>('/learning/progress'),

  completeTopic: (topicId: string, score?: number, duration?: number) =>
    api.post('/learning/complete', {
      knowledge_point_id: topicId,
      score,
      duration,
    }),

  getRecommendations: () =>
    api.get<{ recommendations: RecommendationItem[] }>('/learning/recommend'),

  getPersonalizedRecommendations: () =>
    api.get<Recommendations>('/learning/recommendation'),

  getProfile: () =>
    api.get<{ profile: LearningProfile; weak_points: WeakPoint[] }>('/learning/profile'),

  getReport: (period: 'week' | 'month') =>
    api.get<ReportData>('/learning/report', { params: { period } }),

  getRecords: (params?: RecordsQuery) =>
    api.get<LearningRecordsResponse>('/learning/records', { params }),

  getNextRecommendations: (count?: number) =>
    api.post<{ recommendations: RecommendationItem[] }>('/learning/recommend/next', {}, {
      params: count ? { count } : {},
    }),

  getReviewRecommendations: (count?: number) =>
    api.post<{ recommendations: RecommendationItem[] }>('/learning/recommend/review', {}, {
      params: count ? { count } : {},
    }),

  getChallengeRecommendations: (count?: number) =>
    api.post<{ recommendations: RecommendationItem[] }>('/learning/recommend/challenge', {}, {
      params: count ? { count } : {},
    }),

  // 编程练习相关
  getExercises: (gradeLevel?: string) =>
    api.get<{ exercises: Exercise[] }>('/code/exercises', {
      params: gradeLevel ? { grade: gradeLevel } : {},
    }),

  getExerciseById: (exerciseId: string) =>
    api.get<{ exercise: Exercise }>(`/code/exercises/${exerciseId}`),

  runCode: (code: string, stdin?: string) =>
    api.post<RunCodeResponse>('/code/run', { code, stdin }),

  submitCode: (exerciseId: string, code: string, duration?: number, testCases?: Array<{ input: string; expected: string; hidden: boolean }>, referenceCode?: string) =>
    api.post<SubmitCodeResponse>('/code/submit', { exercise_id: exerciseId, code, duration, test_cases: testCases ?? undefined, reference_code: referenceCode ?? undefined }),

  runInteractive: (code: string) =>
    api.post<RunInteractiveResponse>('/code/run-interactive', { code }, { timeout: 60000 }),

  sendInput: (sessionId: string, input: string) =>
    api.post<RunInteractiveResponse>('/code/send-input', { session_id: sessionId, input }, { timeout: 60000 }),

  killSession: (sessionId: string) =>
    api.post('/code/kill-session', { session_id: sessionId }),

  getHint: (exerciseId: string, code?: string, referenceCode?: string) =>
    api.post<HintResponse>('/code/hint', { exercise_id: exerciseId, code, reference_code: referenceCode ?? undefined }),

  getExplanation: (exerciseId: string) =>
    api.get<ExplanationResponse>(`/code/explanation/${exerciseId}`),

  generateProblem: (knowledgePointId: string, knowledgePointName: string) =>
    api.post<GenerateProblemResponse>('/code/generate-problem', {
      knowledge_point_id: knowledgePointId,
      knowledge_point_name: knowledgePointName,
    }),
};
