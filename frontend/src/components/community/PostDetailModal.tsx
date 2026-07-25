import React, { useEffect, useState } from 'react'
import GlobalModal from '@/components/GlobalModal'
import UserAvatar from '@/components/UserAvatar'
import Badge from '@/components/Badge'
import { Heart, MessageCircle, Flame, Send } from 'lucide-react'
import { communityApi, type CommunityPostDTO, type CommentDTO } from '@/api/community'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/components/Toast'

interface Props {
  postId: number | null
  open: boolean
  onClose: () => void
}

/**
 * 帖子详情弹窗（提示词 P1）
 * - 点击社区卡片进入；展示作者/正文/标签/点赞/评论
 * - 点赞与评论均校验登录态，未登录提示请先登录
 */

/* [④⑤ 评论持久化/可见性] 相对时间 + 当前用户「我」标记 */
function formatRelativeTime(iso: string): string {
  const d = new Date(iso)
  const sec = Math.floor((Date.now() - d.getTime()) / 1000)
  if (sec < 60) return '刚刚'
  const min = Math.floor(sec / 60)
  if (min < 60) return `${min} 分钟前`
  const hr = Math.floor(min / 60)
  if (hr < 24) return `${hr} 小时前`
  const day = Math.floor(hr / 24)
  if (day < 30) return `${day} 天前`
  return d.toLocaleDateString('zh-CN')
}

export default function PostDetailModal({ postId, open, onClose }: Props) {
  const { isAuthenticated, user } = useAuth()
  const toast = useToast()
  const [post, setPost] = useState<CommunityPostDTO | null>(null)
  const [comments, setComments] = useState<CommentDTO[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [commentText, setCommentText] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open || postId == null) return
    let alive = true
    setLoading(true)
    setError('')
    Promise.all([communityApi.getPost(postId), communityApi.getComments(postId)])
      .then(([p, c]) => {
        if (!alive) return
        setPost(p.data ?? p)
        setComments((c.data ?? c) as CommentDTO[])
      })
      .catch(() => {
        if (alive) setError('加载失败，请稍后重试')
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [open, postId])

  /* [③ 点赞持久化] 乐观更新 + 后台 API 持久化；关闭详情回列表时由 CommunityHub 刷新对齐 ♡ 数 */
  const handleLike = async () => {
    if (!post) return
    if (!isAuthenticated) {
      toast.error('请先登录', '登录后才能为帖子点赞')
      return
    }
    const prev = post
    // 乐观更新
    setPost({
      ...post,
      liked_by_me: !post.liked_by_me,
      likes_count: post.likes_count + (post.liked_by_me ? -1 : 1),
    })
    try {
      const res = await communityApi.likePost(post.id)
      setPost(res.data ?? res)
    } catch {
      setPost(prev)
    }
  }

  /* [④ 评论持久化] 校验登录 + 调用后端落库 + 用返回对象追加，comments_count 同步 +1 */
  const handleComment = async () => {
    if (!post) return
    const text = commentText.trim()
    if (!text) return
    if (!isAuthenticated) {
      toast.error('请先登录', '登录后才能发表评论')
      return
    }
    setSubmitting(true)
    try {
      const res = await communityApi.addComment(post.id, text)
      setComments((cur) => [...cur, (res.data ?? res) as CommentDTO])
      setCommentText('')
      setPost((cur) => (cur ? { ...cur, comments_count: cur.comments_count + 1 } : cur))
    } catch {
      setError('评论发送失败，请稍后重试')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <GlobalModal open={open} onClose={onClose} title={post?.title || '帖子详情'}>
      {loading && <div className="py-8 text-center text-13 text-ink-sub">加载中…</div>}
      {error && (
        <div className="mb-3 rounded-md bg-rose-50 px-3 py-2 text-13 text-rose-600">{error}</div>
      )}

      {post && (
        <div>
          {/* 作者信息 */}
          <div className="flex items-center gap-3">
            <UserAvatar name={post.author_name} size={40} />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-14 font-medium text-ink">{post.author_name}</span>
                {post.hot && (
                  <Badge tone="grade">
                    <Flame size={11} className="mr-0.5" /> 热门
                  </Badge>
                )}
              </div>
              <span className="text-12 text-ink-sub">
                {formatRelativeTime(post.created_at)}
              </span>
            </div>
          </div>

          {/* 正文 */}
          <p className="mt-3 whitespace-pre-wrap text-15 leading-relaxed text-ink">
            {post.content}
          </p>

          {/* 标签 */}
          {post.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {post.tags.map((t) => (
                <span
                  key={t}
                  className="rounded-md bg-surface px-2 py-0.5 text-12 text-ink-sub"
                >
                  #{t}
                </span>
              ))}
            </div>
          )}

          {/* 点赞栏 */}
          <div className="mt-4 flex items-center gap-4 border-y border-line py-3">
            <button
              type="button"
              onClick={handleLike}
              className={`flex items-center gap-1 transition-colors ${
                post.liked_by_me ? 'text-rose-500' : 'text-ink-sub hover:text-rose-500'
              }`}
              aria-pressed={post.liked_by_me}
            >
              <Heart size={16} fill={post.liked_by_me ? 'currentColor' : 'none'} />
              {post.likes_count}
            </button>
            <span className="flex items-center gap-1 text-ink-sub">
              <MessageCircle size={16} /> {post.comments_count}
            </span>
          </div>

          {/* [⑤ 评论可见性] 展示该帖全部用户评论，不按当前用户过滤 */}
          <div className="mt-4 max-h-60 overflow-y-auto pr-1">
            {comments.length === 0 ? (
              <p className="py-4 text-center text-13 text-ink-sub">还没有评论，来抢沙发吧～</p>
            ) : (
              comments.map((c) => (
                <div key={c.id} className="mb-3 flex gap-2">
                  <UserAvatar name={c.author_name} size={32} />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-13 font-medium text-ink">{c.author_name}</span>
                      {c.user_id != null && c.user_id === user?.id && (
                        <span className="rounded bg-grade-soft px-1 text-12 text-grade">我</span>
                      )}
                      <span className="text-12 text-ink-sub">
                        {formatRelativeTime(c.created_at)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-14 text-ink">{c.content}</p>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* 评论输入 */}
          <div className="mt-3 flex items-center gap-2">
            <input
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !submitting) handleComment()
              }}
              placeholder="写下你的评论…"
              className="flex-1 rounded-lg border border-line px-3 py-2 text-14 outline-none transition-colors focus:border-grade"
            />
            <button
              type="button"
              onClick={handleComment}
              disabled={submitting || !commentText.trim()}
              className="btn-base flex items-center gap-1 bg-grade px-4 text-white disabled:opacity-50"
            >
              <Send size={14} /> 发送
            </button>
          </div>
        </div>
      )}
    </GlobalModal>
  )
}
