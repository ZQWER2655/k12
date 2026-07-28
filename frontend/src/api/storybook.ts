import api from './client';

export interface StoryPage {
  page: number;
  text: string;
  image_url: string;
  audio_url?: string;
  scene_description?: string;
}

export interface Storybook {
  id: string;
  title: string;
  topic: string;
  grade_level: string;
  pages: StoryPage[];
}

export interface StorybookListItem {
  id: string;
  title: string;
  topic: string;
  grade_level: string;
  page_count: number;
  created_at: string;
  cover_image: string;
}

export interface GenerateRequest {
  topic: string;
  grade_level?: string;
  num_pages?: number;
}

export interface StorybookListResponse {
  success: boolean;
  storybooks: StorybookListItem[];
  total: number;
  page: number;
  size: number;
}

export interface StorybookResponse {
  success: boolean;
  storybook: Storybook;
}

export const storybookApi = {
  generateStorybook: (request: GenerateRequest) =>
    api.post<StorybookResponse>('/storybook/generate', request),

  getStorybookList: (page?: number, size?: number) =>
    api.get<StorybookListResponse>('/storybook/list', {
      params: {
        ...(page && { page }),
        ...(size && { size }),
      },
    }),

  getStorybook: (storyId: string) =>
    api.get<StorybookResponse>(`/storybook/${storyId}`),

  generateTTS: (storyId: string, pageNumbers?: number[]) =>
    api.post<StorybookResponse>(`/storybook/${storyId}/tts`, {
      page_numbers: pageNumbers,
    }),
};