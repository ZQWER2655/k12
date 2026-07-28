/**
 * 故事书阅读器（3D 翻页 + TTS 朗读）
 * - 单页 3D 翻转（rotateY + perspective），切换时书页翻动
 * - 上/下一页按钮 + 页码指示；图文分区展示
 * - TTS 朗读：优先播放后端已返回 audio_url；缺失时调用 /storybook/:id/tts 生成后播放
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronLeft, ChevronRight, ImageIcon, Volume2, Loader2, Square } from 'lucide-react'
import { storybookApi, type StoryPage } from '@/api/storybook'
import { cn } from '@/lib/cn'
import LazyImage from '@/components/LazyImage'

export interface BookViewerProps {
  /** 故事书 id，用于按需生成 TTS */
  storyId: string
  pages: StoryPage[]
  initialPage?: number
  onPageChange?: (page: number) => void
  className?: string
}

export default function BookViewer({
  storyId,
  pages: pagesProp,
  initialPage = 0,
  onPageChange,
  className,
}: BookViewerProps) {
  const [pages, setPages] = useState<StoryPage[]>(pagesProp)
  const [current, setCurrent] = useState(initialPage)
  const [dir, setDir] = useState(1)
  const [ttsLoading, setTtsLoading] = useState(false)
  const [playing, setPlaying] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    setPages(pagesProp)
  }, [pagesProp])

  const total = pages.length
  const page = pages[current]

  // 切页时停止朗读
  const stopAudio = useCallback(() => {
    const audio = audioRef.current
    if (audio) {
      audio.pause()
      audio.currentTime = 0
    }
    setPlaying(false)
  }, [])

  useEffect(() => stopAudio, [current, stopAudio])

  const go = (next: number) => {
    if (next < 0 || next >= total) return
    setDir(next > current ? 1 : -1)
    setCurrent(next)
    onPageChange?.(next)
  }

  const playUrl = useCallback((url: string) => {
    const audio = audioRef.current
    if (!audio) return
    audio.src = url
    audio.currentTime = 0
    void audio.play()
    setPlaying(true)
  }, [])

  const handleSpeak = useCallback(async () => {
    if (!page) return
    if (playing) {
      stopAudio()
      return
    }
    // 已有音频，直接播放
    if (page.audio_url) {
      playUrl(page.audio_url)
      return
    }
    // 否则按需生成
    setTtsLoading(true)
    try {
      const { data } = await storybookApi.generateTTS(storyId, [page.page])
      const updated = data.storybook?.pages ?? []
      if (updated.length > 0) setPages(updated)
      const target = updated.find((p) => p.page === page.page)
      if (target?.audio_url) playUrl(target.audio_url)
    } finally {
      setTtsLoading(false)
    }
  }, [page, playing, playUrl, stopAudio, storyId])

  if (total === 0 || !page) {
    return (
      <div className="card-base flex items-center justify-center py-card-y text-13 text-ink-sub">
        暂无内容
      </div>
    )
  }

  return (
    <div className={cn('flex flex-col gap-4', className)}>
      {/* 隐藏音频元素承载 TTS 播放 */}
      <audio ref={audioRef} onEnded={() => setPlaying(false)} className="hidden" />

      <div className="relative flex justify-center" style={{ perspective: 1400 }}>
        <div className="w-full max-w-2xl" style={{ transformStyle: 'preserve-3d' }}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={page.page}
              initial={{ rotateY: dir > 0 ? -90 : 90, opacity: 0 }}
              animate={{ rotateY: 0, opacity: 1 }}
              exit={{ rotateY: dir > 0 ? 90 : -90, opacity: 0 }}
              transition={{ duration: 0.5, ease: 'easeInOut' }}
              style={{ transformOrigin: 'center' }}
              className="card-base overflow-hidden p-0"
            >
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-surface">
                {page.image_url ? (
                  <LazyImage
                    src={page.image_url}
                    alt={`第 ${page.page} 页`}
                    className="h-full w-full"
                    imgClassName="object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-6 text-center text-ink-sub">
                    <ImageIcon size={30} className="opacity-70" />
                    {page.scene_description ? (
                      <p className="line-clamp-3 text-13 leading-relaxed">
                        画面：{page.scene_description}
                      </p>
                    ) : (
                      <p className="text-12">插图生成服务未配置</p>
                    )}
                  </div>
                )}
              </div>
              <div className="p-card-x">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-13 text-ink-sub">第 {page.page} 页</p>
                  <motion.button
                    type="button"
                    onClick={handleSpeak}
                    disabled={ttsLoading}
                    whileTap={{ scale: 0.94 }}
                    className={cn(
                      'flex items-center gap-1.5 rounded-full px-3 py-1.5 text-13 font-medium transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-60',
                      playing ? 'bg-grade-soft text-grade' : 'bg-surface text-ink-sub hover:text-grade',
                    )}
                    aria-label={playing ? '停止朗读' : '朗读本页'}
                  >
                    {ttsLoading ? (
                      <motion.span
                        animate={{ rotate: 360 }}
                        transition={{ duration: 0.9, ease: 'linear', repeat: Infinity }}
                        className="inline-flex"
                      >
                        <Loader2 size={14} />
                      </motion.span>
                    ) : playing ? (
                      <Square size={14} />
                    ) : (
                      <Volume2 size={14} />
                    )}
                    {ttsLoading ? '生成中' : playing ? '停止' : '朗读'}
                  </motion.button>
                </div>
                <p className="mt-2 text-15 leading-relaxed text-ink">{page.text}</p>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => go(current - 1)}
          disabled={current === 0}
          className={cn(
            'flex items-center gap-1 rounded-lg border px-4 py-2.5 text-15 font-medium transition-colors duration-200',
            current === 0
              ? 'cursor-not-allowed border-line bg-surface text-ink-sub opacity-60'
              : 'border-line bg-white text-ink hover:border-primary',
          )}
        >
          <ChevronLeft size={16} />
          上一页
        </button>
        <span className="text-13 text-ink-sub">
          {current + 1} / {total}
        </span>
        <button
          type="button"
          onClick={() => go(current + 1)}
          disabled={current === total - 1}
          className={cn(
            'flex items-center gap-1 rounded-lg border px-4 py-2.5 text-15 font-medium transition-colors duration-200',
            current === total - 1
              ? 'cursor-not-allowed border-line bg-surface text-ink-sub opacity-60'
              : 'border-line bg-white text-ink hover:border-primary',
          )}
        >
          下一页
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  )
}
