import api from './client';

export interface AnimationItem {
  id: string;
  title: string;
  category: string;
  subcategory: string;
  description: string;
  difficulty: string;
  grade_level: string;
  tags: string[];
}

export interface AnimationDetail {
  id: string;
  title: string;
  category: string;
  subcategory: string;
  description: string;
  difficulty?: string;
  grade_level?: string;
  duration?: number;
  tags?: string[];
  steps?: Array<{ step: number; text: string }>;
  data?: number[];
  target?: number;
  structure?: {
    input_nodes: number;
    hidden_layers: number[];
    output_nodes: number;
  };
  viz?: string;
}

export interface ExplanationResponse {
  success: boolean;
  animation_id: string;
  title: string;
  content: string;
  key_points: string[];
  grade_level: string;
  animation_info: {
    title: string;
    description: string;
    category: string;
    difficulty: string;
  };
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  subcategories: Array<{ id: string; name: string }>;
}

export const animationApi = {
  getAnimationList: (category?: string, subcategory?: string) =>
    api.get<{ animations: AnimationItem[] }>('/animation/list', {
      params: {
        ...(category && { category }),
        ...(subcategory && { subcategory }),
      },
    }),

  getAnimation: (animationId: string) =>
    api.get<{ animation: AnimationDetail }>(`/animation/${animationId}`),

  generateExplanation: (animationId: string, gradeLevel?: string) =>
    api.post<ExplanationResponse>(`/animation/${animationId}/explain`, {}, {
      params: gradeLevel ? { grade_level: gradeLevel } : {},
    }),

  getCategories: () =>
    api.get<{ categories: Category[] }>('/animation/categories/list'),
};