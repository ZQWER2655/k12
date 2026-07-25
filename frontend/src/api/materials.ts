/**
 * 教学材料 API（赛题②多模态教学：视频 / Word / PPT / 文章 / 外链）
 */
import api from './client';

export interface TeachingMaterial {
  id: string;
  title: string;
  description?: string | null;
  material_type: string; // video | document | ppt | article | link
  url: string;
  thumbnail_url?: string | null;
  grade_level: string;
  subject_area: string;
  knowledge_point_id?: string | null;
  source: string;
  duration?: number | null;
}

export interface MaterialListResponse {
  total: number;
  items: TeachingMaterial[];
}

export const materialsApi = {
  list: (params?: {
    grade_level?: string;
    material_type?: string;
    subject_area?: string;
    q?: string;
    limit?: number;
    offset?: number;
  }) => api.get<MaterialListResponse>('/materials', { params }),

  recommend: (params?: { material_type?: string; limit?: number }) =>
    api.get<MaterialListResponse>('/materials/recommend', { params }),

  detail: (id: string) => api.get<TeachingMaterial>(`/materials/${id}`),
};
