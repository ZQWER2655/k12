/**
 * 测验相关 API
 *
 * 从原 utils/api.ts 迁移，统一使用 api/client.ts 的 axios 实例。
 */
import api from './client';
import type {
  QuizTopic,
  QuizLevel,
  QuizData,
  QuizResult,
  UserProgress,
  LeaderboardItem,
} from '../types/api';

export const quizApi = {
  getTopics: (grade?: string) =>
    api.get<{ topics: QuizTopic[]; user_stars: number }>('/quiz/topics', {
      params: grade ? { grade } : {},
    }),

  getTopicLevels: (topicId: string) =>
    api.get<{
      levels: QuizLevel[];
      topic: { id: string; name: string; description: string };
    }>(`/quiz/topics/${topicId}/levels`),

  generateQuiz: (topicId: string, numQuestions?: number) =>
    api.post<QuizData>('/quiz/generate', { topic_id: topicId, num_questions: numQuestions }),

  generateQuizWithAI: (topicId: string, numQuestions?: number) =>
    api.post<QuizData>('/quiz/generate/ai', { topic_id: topicId, num_questions: numQuestions }),

  submitAnswer: (questionId: string, answer: string | number, quizId?: string) =>
    api.post('/quiz/answer', { question_id: questionId, answer, quiz_id: quizId }),

  submitQuiz: (
    quizId: string,
    answers: Array<{
      question_id: string;
      answer: string | number | Array<{ item: string; match: string }>;
    }>,
    timeUsed?: number,
  ) => api.post<QuizResult>('/quiz/submit', { quiz_id: quizId, answers, time_used: timeUsed }),

  getProgress: () => api.get<UserProgress>('/quiz/progress'),

  getLeaderboard: (limit?: number) =>
    api.get<{ leaderboard: LeaderboardItem[] }>('/quiz/leaderboard', {
      params: limit ? { limit } : {},
    }),
};
