/**
 * 书架（故事书列表网格）
 * - 封面图 + 标题 + 主题徽标 + 页数；hover 轻微上浮
 * - 加载骨架用 shimmer；空态提示生成
 */
import React from 'react'
import { motion } from 'framer-motion'
import { BookOpen, FileText } from 'lucide-react'
import type { StorybookListItem } from '@/api/storybook'
import { cn } from '@/lib/cn'
import Badge from '@/components/Badge'
import LazyImage from '@/components/LazyImage'

export interface BookShelfProps {
  books: StorybookListItem[]
  onOpen: (id: string) => void
  activeId?: string
  loading?: boolean
  className?: string
}

export default function BookShelf({ books, onOpen, activeId, loading, className }: BookShelfProps) {
  if (loading && books.length === 0) {
    return (
      <div className={cn('grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4', className)}>
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="h-56 rounded-lg bg-gradient-to-r from-line via-surface to-line bg-[length:200%_100%] animate-shimmer"
          />
        ))}
      </div>
    )
  }

  if (books.length === 0) {
    return (
      <div className="card-base flex flex-col items-center justify-center gap-2 py-card-y text-center">
        <BookOpen size={28} className="text-grade" />
        <p className="text-15 font-medium text-ink">还没有故事书</p>
        <p className="text-13 text-ink-sub">在右侧生成你的第一本 AI 故事书吧</p>
      </div>
    )
  }

  return (
    <div className={cn('grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4', className)}>
      {books.map((book) => {
        const active = book.id === activeId
        return (
          <motion.button
            key={book.id}
            type="button"
            onClick={() => onOpen(book.id)}
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.98 }}
            className={cn(
              'flex flex-col overflow-hidden rounded-lg border bg-white text-left transition-colors duration-200',
              active ? 'border-primary' : 'border-line hover:border-primary',
            )}
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface">
              {book.cover_image ? (
                <LazyImage
                  src={book.cover_image}
                  alt={book.title}
                  className="h-full w-full"
                  imgClassName="object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-ink-sub">
                  <BookOpen size={28} />
                </div>
              )}
            </div>
            <div className="flex flex-col gap-1.5 p-3">
              <span className="truncate text-15 font-medium text-ink">{book.title}</span>
              <div className="flex items-center justify-between">
                <Badge tone="grade">{book.topic}</Badge>
                <span className="flex items-center gap-1 text-13 text-ink-sub">
                  <FileText size={13} />
                  {book.page_count} 页
                </span>
              </div>
            </div>
          </motion.button>
        )
      })}
    </div>
  )
}
