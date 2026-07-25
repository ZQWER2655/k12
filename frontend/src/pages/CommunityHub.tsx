/**
 * 学习社区（Hub 页）
 * 优秀作品展示 + 学习心得分享 + 论坛入口
 * 数据来自后端 GET /community/posts（无登录可访问）。
 */
import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Users, MessageCircle, Heart, Flame, PenSquare } from 'lucide-react'
import PageContainer from '@/components/PageContainer'
import PageHeader from '@/components/PageHeader'
import SectionCard from '@/components/SectionCard'
import Badge from '@/components/Badge'
import UserAvatar from '@/components/UserAvatar'
import { cn } from '@/lib/cn'
import { communityApi, type CommunityPostDTO } from '@/api/community'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/components/Toast'
import PostDetailModal from '@/components/community/PostDetailModal'
import PublishModal from '@/components/community/PublishModal'

interface CommunityPost {
  id: number
  title: string
  author: string
  excerpt: string
  likes: number
  comments: number
  tags: string[]
  hot?: boolean
  liked?: boolean
}

// 社区示例帖已移除，统一由后端 GET /community/posts 提供真实数据

function mapDto(d: CommunityPostDTO): CommunityPost {
  return {
    id: d.id,
    title: d.title,
    author: d.author_name,
    excerpt: d.excerpt,
    likes: d.likes_count,
    comments: d.comments_count,
    tags: d.tags,
    hot: d.hot,
    liked: d.liked_by_me,
  }
}

export default function CommunityHub() {
  const { isAuthenticated } = useAuth()
  const toast = useToast()
  const [posts, setPosts] = useState<CommunityPost[]>([])
  const [loading, setLoading] = useState(true)
  const [detailId, setDetailId] = useState<number | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [publishOpen, setPublishOpen] = useState(false)

  useEffect(() => {
    let alive = true
    communityApi
      .getPosts()
      .then((res) => {
        if (!alive) return
        if (res.data && res.data.length) setPosts(res.data.map(mapDto))
      })
      .catch(() => {
        // 后端不可用：保留兜底示例数据
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [])

  const refreshPosts = () => {
    communityApi
      .getPosts()
      .then((res) => {
        if (res.data && res.data.length) setPosts(res.data.map(mapDto))
      })
      .catch(() => {})
  }

  const toggleLike = async (post: CommunityPost) => {
    if (!isAuthenticated) {
      toast.error('请先登录', '登录后才能为帖子点赞')
      return
    }
    // 乐观更新点赞状态与计数
    const prevLiked = post.liked
    const prevLikes = post.likes
    setPosts((cur) =>
      cur.map((p) =>
        p.id === post.id
          ? { ...p, liked: !p.liked, likes: p.likes + (p.liked ? -1 : 1) }
          : p,
      ),
    )
    try {
      await communityApi.likePost(post.id)
    } catch {
      // 失败回滚
      setPosts((cur) =>
        cur.map((p) =>
          p.id === post.id ? { ...p, liked: prevLiked, likes: prevLikes } : p,
        ),
      )
    }
  }

  return (
    <PageContainer animate>
      <PageHeader
        icon={<Users size={20} />}
        title="学习社区"
        subtitle="分享你的作品与心得，和伙伴一起成长"
      />

      {/* 热门帖子列表 */}
      <SectionCard
        title={loading ? '社区热帖（加载中…）' : '社区热帖'}
        icon={<Flame size={18} />}
        className="mt-section"
      >
        <div className="flex flex-col gap-3">
          {posts.map((post, i) => (
            <motion.div
              key={post.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.25, delay: i * 0.05 }}
              className="cursor-pointer rounded-xl border border-line bg-white p-4 transition-all duration-200 hover:border-grade hover:shadow-soft"
              onClick={() => {
                setDetailId(post.id)
                setDetailOpen(true)
              }}
            >
              <div className="flex items-start gap-3">
                <UserAvatar name={post.author} size={44} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-14 font-medium text-ink">{post.author}</span>
                    {post.hot && (
                      <Badge tone="grade">
                        <Flame size={11} className="mr-0.5" /> 热门
                      </Badge>
                    )}
                  </div>
                  <h3 className="mt-1 text-15 font-semibold text-ink">{post.title}</h3>
                  <p className="mt-1 line-clamp-2 text-13 text-ink-sub">{post.excerpt}</p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    {post.tags.map((tag) => (
                      <span key={tag} className="rounded-md bg-surface px-2 py-0.5 text-12 text-ink-sub">
                        #{tag}
                      </span>
                    ))}
                    <div className="ml-auto flex items-center gap-3 text-13 text-ink-sub">
                      <button
                        type="button"
                        onClick={() => toggleLike(post)}
                        className={cn(
                          'flex items-center gap-1 transition-colors',
                          post.liked ? 'text-rose-500' : 'hover:text-rose-500',
                        )}
                      >
                        <Heart size={14} fill={post.liked ? 'currentColor' : 'none'} /> {post.likes}
                      </button>
                      <span className="flex items-center gap-1">
                        <MessageCircle size={14} /> {post.comments}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </SectionCard>

      {/* 发帖入口 */}
      <div className="mt-section flex items-center justify-between rounded-xl bg-gradient-to-r from-grade-soft to-surface p-5">
        <div>
          <h3 className="text-16 font-semibold text-ink">分享你的学习心得</h3>
          <p className="mt-1 text-13 text-ink-sub">记录成长足迹，帮助更多同学少走弯路</p>
        </div>
        <button className="btn-base bg-grade px-5 text-white hover:opacity-90" onClick={() => setPublishOpen(true)}>
          <PenSquare size={18} className="mr-1.5" />
          发布作品
        </button>
      </div>

      {/* [③ 点赞持久化] 关闭详情时刷新列表，使卡片 ♡ 数与后端持久化值一致 */}
      <PostDetailModal postId={detailId} open={detailOpen} onClose={() => { setDetailOpen(false); refreshPosts() }} />
      <PublishModal open={publishOpen} onClose={() => setPublishOpen(false)} onPublished={refreshPosts} />
    </PageContainer>
  )
}
