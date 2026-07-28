import React, { useEffect, useState } from 'react'
import GlobalModal from '@/components/GlobalModal'
import { Sparkles, Loader2, Tag, X } from 'lucide-react'
import { communityApi } from '@/api/community'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/components/Toast'

interface Props {
  open: boolean
  onClose: () => void
  onPublished: () => void
}

const TITLE_MAX = 50
const CONTENT_MAX = 2000
// [① 发布按钮] 标题非空 + 正文≥3 即可发布；不依赖标签/AI 生成状态
const CONTENT_MIN = 3
// [② 标签双模式] AI 生成 + 手动输入合并展示，最多 5 个，可选
const TAG_MAX = 5

/**
 * 发布作品弹窗（提示词 P2）
 * - 标题(≤50) / 正文(3~2000) 带字数实时统计
 * - 标签为可选：可点「AI 智能生成标签」手动触发，或手动添加；合并展示、可删除、最多 5 个
 * - AI 生成失败降级为空（由用户手动填写）
 * - 标题非空且正文≥3 字时，发布按钮可点击
 */
export default function PublishModal({ open, onClose, onPublished }: Props) {
  const { isAuthenticated } = useAuth()
  const toast = useToast()
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [aiTags, setAiTags] = useState<string[]>([])
  const [manualTags, setManualTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')
  const [generating, setGenerating] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [error, setError] = useState('')

  // 打开时重置
  useEffect(() => {
    if (open) {
      setTitle('')
      setContent('')
      setAiTags([])
      setManualTags([])
      setTagInput('')
      setError('')
    }
  }, [open])

  const displayedTags = Array.from(new Set([...aiTags, ...manualTags])).slice(0, TAG_MAX)
  /* [① 发布按钮] 仅依赖标题非空 + 正文≥3，不挂标签/AI 生成状态 */
  const canPublish =
    title.trim().length > 0 && content.trim().length >= CONTENT_MIN && !publishing

  /* [② 标签双模式] 手动触发 AI 生成：覆盖式写入 aiTags，与手动标签合并展示 */
  const runGenerate = async (t: string, c: string) => {
    if (!t.trim() && !c.trim()) return
    setGenerating(true)
    try {
      const res = await communityApi.generateTags(t, c)
      setAiTags((res.data.tags || []).slice(0, TAG_MAX))
    } catch {
      setAiTags([])
    } finally {
      setGenerating(false)
    }
  }

  // [② 标签双模式] 标签改为手动触发（AI 按钮调用 runGenerate），不再输入即自动生成
  const onChangeTitle = (v: string) => setTitle(v)
  const onChangeContent = (v: string) => setContent(v)

  const addManualTag = () => {
    const t = tagInput.trim().replace(/^#/, '')
    if (!t || displayedTags.includes(t) || displayedTags.length >= TAG_MAX) return
    setManualTags((cur) => [...cur, t])
    setTagInput('')
  }

  const removeTag = (tag: string) => {
    setAiTags((cur) => cur.filter((x) => x !== tag))
    setManualTags((cur) => cur.filter((x) => x !== tag))
  }

  const handlePublish = async () => {
    if (!isAuthenticated) {
      toast.error('请先登录', '登录后才能发布作品')
      return
    }
    if (title.trim().length === 0 || content.trim().length < CONTENT_MIN) {
      setError(`请填写标题，且正文不少于 ${CONTENT_MIN} 字`)
      return
    }
    setPublishing(true)
    setError('')
    try {
      await communityApi.createPost({
        title: title.trim(),
        content: content.trim(),
        tags: displayedTags,
      })
      toast.success('发布成功', '你的作品已分享到社区')
      onPublished()
      onClose()
    } catch {
      setError('发布失败，请稍后重试')
    } finally {
      setPublishing(false)
    }
  }

  return (
    <GlobalModal open={open} onClose={onClose} title="发布作品">
      <div className="flex flex-col gap-4">
        {/* 标题 */}
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-13 text-ink-sub">标题</label>
            <span className="text-12 text-ink-sub">
              {title.length}/{TITLE_MAX}
            </span>
          </div>
          <input
            value={title}
            maxLength={TITLE_MAX}
            onChange={(e) => onChangeTitle(e.target.value)}
            placeholder="给作品起个标题吧"
            className="w-full rounded-lg border border-line px-3 py-2 text-14 outline-none transition-colors focus:border-grade"
          />
        </div>

        {/* 正文 */}
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-13 text-ink-sub">正文</label>
            <span className="text-12 text-ink-sub">
              {content.length}/{CONTENT_MAX}
            </span>
          </div>
          <textarea
            value={content}
            maxLength={CONTENT_MAX}
            rows={6}
            onChange={(e) => onChangeContent(e.target.value)}
            placeholder="分享你的学习心得、项目经验、踩坑记录…"
            className="w-full resize-y rounded-lg border border-line px-3 py-2 text-14 outline-none transition-colors focus:border-grade"
          />
        </div>

        {/* [② 标签双模式] 手动 AI 触发 + 手动输入，合并展示，可选可删 */}
        <div>
          <label className="mb-1 flex items-center gap-1 text-13 text-ink-sub">
            <Tag size={13} /> 标签（可选，最多 {TAG_MAX} 个）
          </label>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => runGenerate(title, content)}
              disabled={(!title.trim() && !content.trim()) || generating}
              className="btn-base flex items-center gap-1 border border-line px-3 py-1.5 text-13 text-ink disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Sparkles size={13} /> {generating ? '生成中…' : 'AI 智能生成标签'}
            </button>
            <span className="text-13 text-ink-sub">或下方手动添加</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {displayedTags.map((t) => (
              <span
                key={t}
                className="flex items-center gap-1 rounded-md bg-surface px-2 py-0.5 text-12 text-ink-sub"
              >
                #{t}
                <button
                  type="button"
                  onClick={() => removeTag(t)}
                  className="transition-colors hover:text-rose-500"
                  aria-label={`移除标签 ${t}`}
                >
                  <X size={11} />
                </button>
              </span>
            ))}
            {generating && (
              <span className="flex items-center gap-1 text-13 text-ink-sub">
                <Loader2 size={13} className="animate-spin" /> AI 正在分析内容…
              </span>
            )}
          </div>
          <div className="mt-2 flex items-center gap-2">
            <input
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') addManualTag()
              }}
              placeholder="手动添加标签（回车确认）"
              disabled={displayedTags.length >= TAG_MAX}
              className="flex-1 rounded-lg border border-line px-3 py-1.5 text-13 outline-none transition-colors focus:border-grade disabled:opacity-50"
            />
            <button
              type="button"
              onClick={addManualTag}
              disabled={displayedTags.length >= TAG_MAX}
              className="btn-base border border-line px-3 py-1.5 text-13 text-ink disabled:opacity-50"
            >
              添加
            </button>
          </div>
        </div>

        {error && (
          <p className="rounded-md bg-rose-50 px-3 py-2 text-13 text-rose-600">{error}</p>
        )}
      </div>

      <div className="mt-6 flex justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          className="btn-base border border-line px-4 text-ink"
        >
          取消
        </button>
        <button
          type="button"
          onClick={handlePublish}
          disabled={!canPublish}
          className="btn-base bg-grade px-5 text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {publishing ? '发布中…' : '发布作品'}
        </button>
      </div>
    </GlobalModal>
  )
}
