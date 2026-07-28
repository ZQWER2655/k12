/**
 * AI 绘本页
 * - 左 BookShelf 书架列表；右 GenerateForm 生成面板 + BookViewer 3D 翻书阅读器（含 TTS 朗读）
 * - 调用 storybookApi.getStorybookList / getStorybook / generateStorybook
 * - 仅用设计令牌、lucide 线性图标、framer-motion 动画
 */
import React, { useState, useEffect, useCallback } from 'react'
import { BookOpen, Plus } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useGradeConfig } from '@/hooks/useGradeConfig'
import type { GradeLevel } from '@/types'
import { storybookApi, type Storybook, type StorybookListItem, type GenerateRequest } from '@/api/storybook'
import PageContainer from '@/components/PageContainer'
import PageHeader from '@/components/PageHeader'
import SectionCard from '@/components/SectionCard'
import BookShelf from '@/components/storybook/BookShelf'
import BookViewer from '@/components/storybook/BookViewer'
import GenerateForm from '@/components/storybook/GenerateForm'
import Button from '@/components/Button'

export default function Storybook() {
  const { user } = useAuth()
  const { gradeList } = useGradeConfig()
  const grade = (user?.grade_level ?? 'primary_low') as GradeLevel

  const [books, setBooks] = useState<StorybookListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [currentBook, setCurrentBook] = useState<Storybook | null>(null)
  const [bookLoading, setBookLoading] = useState(false)
  const [generating, setGenerating] = useState(false)

  const loadList = useCallback(() => {
    setLoading(true)
    storybookApi
      .getStorybookList(1, 24)
      .then((res) => setBooks(res.data.storybooks))
      .catch(() => setBooks([]))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    loadList()
  }, [loadList])

  const openBook = useCallback(async (id: string) => {
    setActiveId(id)
    setBookLoading(true)
    try {
      const res = await storybookApi.getStorybook(id)
      setCurrentBook(res.data.storybook)
    } catch {
      setCurrentBook(null)
    } finally {
      setBookLoading(false)
    }
  }, [])

  const handleGenerate = useCallback(
    async (req: GenerateRequest) => {
      setGenerating(true)
      try {
        const res = await storybookApi.generateStorybook(req)
        const newBook = res.data.storybook
        loadList()
        if (newBook?.id) await openBook(newBook.id)
      } catch {
        // 生成失败保留当前列表
      } finally {
        setGenerating(false)
      }
    },
    [loadList, openBook],
  )

  const gradeOptions = gradeList.map((g) => ({ value: g.key, label: g.label }))

  return (
    <PageContainer animate>
      <PageHeader icon={<BookOpen size={20} />} title="AI 绘本" subtitle="阅读 AI 生成的故事书，享受翻页与朗读" />

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* 左：书架 */}
        <SectionCard
          title="我的绘本"
          icon={<BookOpen size={18} />}
          className="lg:col-span-2"
          bodyClassName="max-h-[calc(100vh-16rem)] overflow-y-auto"
          action={
            <Button variant="secondary" leftIcon={<Plus size={16} />} onClick={() => document.getElementById('generate-panel')?.scrollIntoView({ behavior: 'smooth' })}>
              生成
            </Button>
          }
        >
          <BookShelf books={books} onOpen={openBook} activeId={activeId ?? undefined} loading={loading} />
        </SectionCard>

        {/* 右：生成 + 阅读 */}
        <div className="flex flex-col gap-4">
          <div id="generate-panel">
            <GenerateForm
              onGenerate={handleGenerate}
              loading={generating}
              gradeOptions={gradeOptions}
              defaultGrade={grade}
            />
          </div>

          <SectionCard title="阅读" icon={<BookOpen size={18} />} hover>
            {bookLoading ? (
              <div className="h-64 animate-shimmer rounded-lg bg-gradient-to-r from-line via-surface to-line bg-[length:200%_100%]" />
            ) : currentBook ? (
              <BookViewer storyId={currentBook.id} pages={currentBook.pages} />
            ) : (
              <div className="flex flex-col items-center justify-center gap-2 py-card-y text-center">
                <BookOpen size={26} className="text-grade" />
                <p className="text-15 font-medium text-ink">选择一本绘本</p>
                <p className="text-13 text-ink-sub">从左侧书架打开，开始阅读与朗读</p>
              </div>
            )}
          </SectionCard>
        </div>
      </div>
    </PageContainer>
  )
}
