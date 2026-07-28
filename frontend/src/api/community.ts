/**
 * 学习社区 API
 * 对应后端 app/api/v1/community.py（前缀 /community）
 * - 帖子列表/详情为公开接口（无需登录）
 * - 发帖、点赞、评论需登录（client.ts 自动注入 token）
 */
import api from './client'

export interface CommunityPostDTO {
  id: number
  user_id: number
  author_name: string
  author_avatar?: string | null
  title: string
  excerpt: string
  content: string
  category: string
  tags: string[]
  likes_count: number
  comments_count: number
  liked_by_me: boolean
  hot: boolean
  created_at: string
}

export interface CommentDTO {
  id: number
  user_id: number
  author_name: string
  author_avatar?: string | null
  content: string
  likes_count: number
  created_at: string
}

export interface CreatePostInput {
  title: string
  content: string
  category?: 'share' | 'question' | 'showcase'
  tags?: string[]
}

export const communityApi = {
  /** 公开：获取社区帖子列表，可按分类筛选 */
  getPosts: (category?: string) =>
    api.get<CommunityPostDTO[]>('/community/posts', {
      params: category ? { category } : {},
    }),

  /** 获取单条帖子详情 */
  getPost: (id: number) => api.get<CommunityPostDTO>(`/community/posts/${id}`),

  /** 登录后发帖 */
  createPost: (data: CreatePostInput) =>
    api.post<CommunityPostDTO>('/community/posts', data),

  /** 切换点赞状态（登录） */
  likePost: (id: number) =>
    api.post<CommunityPostDTO>(`/community/posts/${id}/like`),

  /** 获取帖子评论 */
  getComments: (id: number) =>
    api.get<CommentDTO[]>(`/community/posts/${id}/comments`),

  /** 登录后发表评论 */
  addComment: (id: number, content: string) =>
    api.post<CommentDTO>(`/community/posts/${id}/comments`, { content }),

  // [P2] AI 标签生成：根据标题+正文返回 1~3 个候选标签，失败时后端降级为空数组
  generateTags: (title: string, content: string) =>
    api.post<{ tags: string[] }>('/community/posts/generate-tags', { title, content }),
}
