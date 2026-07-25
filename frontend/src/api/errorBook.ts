/**
 * 错题本 API
 */
import api from './client'

export interface ErrorItem {
  id: string
  question_content: string
  user_answer: string | null
  correct_answer: string | null
  knowledge_point: string | null
  error_type: string | null
  source: string | null
  notes: string | null
  reviewed: boolean
  review_count: number
  last_reviewed_at: string | null
  created_at: string
}

export interface ErrorStats {
  total: number
  unreviewed: number
  reviewed: number
  by_knowledge_point: Record<string, number>
  by_error_type: Record<string, number>
  by_source: Record<string, number>
}

export interface ErrorItemCreate {
  question_content: string
  user_answer?: string
  correct_answer?: string
  knowledge_point?: string
  error_type?: string
  source?: string
  notes?: string
}

export interface PracticeItem {
  id: string
  question: string
  knowledge_point: string | null
  error_type: string | null
  hint: string
  correct_answer: string | null
}

export const errorBookApi = {
  list: (params?: { reviewed?: boolean; knowledge_point?: string; source?: string; keyword?: string }) =>
    api.get<ErrorItem[]>('/error-book/', { params }),

  add: (item: ErrorItemCreate) =>
    api.post<ErrorItem>('/error-book/', item),

  delete: (id: string) =>
    api.delete(`/error-book/${id}`),

  markReviewed: (id: string) =>
    api.put<ErrorItem>(`/error-book/${id}/review`),

  stats: () =>
    api.get<ErrorStats>('/error-book/stats'),

  generateReview: (limit?: number) =>
    api.post<{ practice_items: PracticeItem[]; total: number }>('/error-book/review/generate', {}, {
      params: limit ? { limit } : {},
    }),
}
