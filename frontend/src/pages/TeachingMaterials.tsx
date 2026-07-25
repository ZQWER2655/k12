/**
 * 教学资源（赛题②多模态教学）
 * 按学段自适应推荐视频 / 文档 / PPT / 文章等教学材料，支持按类型筛选与关键词检索。
 */
import { useCallback, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  BookMarked,
  Video,
  FileText,
  Presentation,
  Newspaper,
  Link2,
  Clock,
  Search,
  ExternalLink,
} from 'lucide-react'
import PageContainer from '@/components/PageContainer'
import PageHeader from '@/components/PageHeader'
import Card from '@/components/Card'
import Badge from '@/components/Badge'
import Input from '@/components/Input'
import { useAuth } from '@/context/AuthContext'
import { materialsApi, type TeachingMaterial } from '@/api/materials'

const TYPE_META: Record<
  string,
  { label: string; icon: typeof Video; gradient: string }
> = {
  video: { label: '视频', icon: Video, gradient: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' },
  document: { label: '文档', icon: FileText, gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)' },
  ppt: { label: '课件', icon: Presentation, gradient: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)' },
  article: { label: '文章', icon: Newspaper, gradient: 'linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%)' },
  link: { label: '外链', icon: Link2, gradient: 'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)' },
}

const FILTERS: { value: string; label: string }[] = [
  { value: '', label: '全部' },
  { value: 'video', label: '视频' },
  { value: 'document', label: '文档' },
  { value: 'ppt', label: '课件' },
  { value: 'article', label: '文章' },
]

function typeMeta(t: string) {
  return TYPE_META[t] ?? TYPE_META.link
}

export default function TeachingMaterials() {
  const { user } = useAuth()
  const [items, setItems] = useState<TeachingMaterial[]>([])
  const [loading, setLoading] = useState(true)
  const [type, setType] = useState('')
  const [q, setQ] = useState('')
  const [keyword, setKeyword] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      if (!keyword && !type) {
        // 无筛选：按学段推荐
        const res = await materialsApi.recommend({ limit: 30 })
        setItems(res.data.items)
      } else {
        const res = await materialsApi.list({
          material_type: type || undefined,
          q: keyword || undefined,
          grade_level: user?.grade_level,
          limit: 60,
        })
        setItems(res.data.items)
      }
    } catch {
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [keyword, type, user?.grade_level])

  useEffect(() => {
    load()
  }, [load])

  return (
    <PageContainer animate>
      <PageHeader
        icon={<BookMarked size={20} />}
        title="教学资源"
        subtitle="按学段为你推荐的视频、课件与文档，点击即可学习"
      />

      {/* 筛选栏 */}
      <div className="mt-section flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => setType(f.value)}
              className={
                'rounded-full border px-4 py-1.5 text-13 font-medium transition-colors ' +
                (type === f.value
                  ? 'border-primary bg-primary text-white'
                  : 'border-line bg-white text-ink-sub hover:border-primary hover:text-primary')
              }
            >
              {f.label}
            </button>
          ))}
        </div>
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            setKeyword(q.trim())
          }}
        >
          <Input
            placeholder="搜索教学资源"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            leftIcon={<Search size={16} />}
          />
        </form>
      </div>

      {/* 列表 */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-40 animate-shimmer rounded-xl bg-gradient-to-r from-line via-surface to-line bg-[length:200%_100%]"
              />
            ))
          : items.map((m, i) => {
              const meta = typeMeta(m.material_type)
              const Icon = meta.icon
              return (
                <motion.a
                  key={m.id}
                  href={m.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: i * 0.04 }}
                  className="group block overflow-hidden rounded-xl border border-line bg-white shadow-soft transition-all duration-200 hover:-translate-y-1 hover:shadow-hover"
                >
                  <div className="h-1.5" style={{ background: meta.gradient }} />
                  <div className="p-5">
                    <div className="flex items-center justify-between">
                      <div
                        className="flex h-11 w-11 items-center justify-center rounded-xl text-white"
                        style={{ background: meta.gradient }}
                      >
                        <Icon size={22} />
                      </div>
                      <ExternalLink
                        size={16}
                        className="text-ink-sub opacity-0 transition-opacity group-hover:opacity-100"
                      />
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Badge tone="grade">{meta.label}</Badge>
                      <Badge tone="default">{m.subject_area}</Badge>
                      {typeof m.duration === 'number' && (
                        <span className="flex items-center gap-1 text-12 text-ink-sub">
                          <Clock size={12} />
                          {m.duration} 分钟
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 line-clamp-2 text-15 font-semibold text-ink">{m.title}</h3>
                    {m.description && (
                      <p className="mt-1.5 line-clamp-2 text-13 text-ink-sub">{m.description}</p>
                    )}
                  </div>
                </motion.a>
              )
            })}
        {!loading && items.length === 0 && (
          <p className="col-span-full py-12 text-center text-13 text-ink-sub">
            暂无教学资源，管理员可在后台「教学材料」中添加
          </p>
        )}
      </div>
    </PageContainer>
  )
}
