/**
 * 知识点相关 API
 *
 * 从原 utils/api.ts 迁移，统一使用 api/client.ts 的 axios 实例。
 */
import api from './client';
import type { KnowledgeTopic, KnowledgeGraphData } from '../types/api';

export const knowledgeApi = {
  getTopics: (gradeLevel?: string) =>
    api.get<{ topics: KnowledgeTopic[] }>('/knowledge/topics', {
      params: gradeLevel ? { grade_level: gradeLevel } : {},
    }),

  getTopicDetail: (topicId: string) =>
    api.get<{ topic: KnowledgeTopic; related_topics: KnowledgeTopic[] }>(
      `/knowledge/topics/${topicId}`
    ),

  search: (query: string, gradeLevel?: string) =>
    api.get<{ results: KnowledgeTopic[] }>('/knowledge/search', {
      params: { query, grade_level: gradeLevel },
    }),

  getKnowledgeGraph: () => api.get<KnowledgeGraphData>('/learning/graph'),
};
