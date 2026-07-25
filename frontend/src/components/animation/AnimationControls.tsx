/**
 * 动画控制条
 * - 播放/暂停切换、单步前进/后退、重置、倍速切换
 * - 全程 framer-motion 微交互，纯设计令牌；倍速用一组预设按钮
 */
import React from 'react'
import { motion } from 'framer-motion'
import { Play, Pause, SkipForward, SkipBack, RotateCcw, Gauge } from 'lucide-react'
import { cn } from '@/lib/cn'

export interface AnimationControlsProps {
  playing: boolean
  onPlay: () => void
  onPause: () => void
  onStepForward: () => void
  onStepBack: () => void
  onReset: () => void
  speed?: number
  onSpeedChange?: (speed: number) => void
  disabled?: boolean
  currentStep?: number
  totalSteps?: number
  className?: string
}

const SPEED_OPTIONS = [0.5, 1, 2, 4]

export default function AnimationControls({
  playing,
  onPlay,
  onPause,
  onStepForward,
  onStepBack,
  onReset,
  speed = 1,
  onSpeedChange,
  disabled,
  currentStep,
  totalSteps,
  className,
}: AnimationControlsProps) {
  const btn =
    'flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-white text-ink transition-colors duration-200 hover:border-primary disabled:cursor-not-allowed disabled:opacity-50'

  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-2 rounded-lg border border-line bg-white p-2',
        className,
      )}
    >
      <button type="button" onClick={onReset} disabled={disabled} className={btn} aria-label="重置">
        <RotateCcw size={16} />
      </button>
      <button
        type="button"
        onClick={onStepBack}
        disabled={disabled}
        className={btn}
        aria-label="上一步"
      >
        <SkipBack size={16} />
      </button>
      <motion.button
        type="button"
        onClick={playing ? onPause : onPlay}
        disabled={disabled}
        whileTap={{ scale: 0.94 }}
        className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-white transition-colors hover:shadow-hover disabled:cursor-not-allowed disabled:opacity-50"
        aria-label={playing ? '暂停' : '播放'}
      >
        {playing ? <Pause size={16} /> : <Play size={16} />}
      </motion.button>
      <button
        type="button"
        onClick={onStepForward}
        disabled={disabled}
        className={btn}
        aria-label="下一步"
      >
        <SkipForward size={16} />
      </button>

      <div className="mx-1 h-6 w-px bg-line" />

      <div className="flex items-center gap-1">
        <Gauge size={16} className="text-ink-sub" />
        {SPEED_OPTIONS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => onSpeedChange?.(s)}
            className={cn(
              'rounded-full px-2.5 py-1 text-13 font-medium transition-colors duration-200',
              speed === s ? 'bg-grade-soft text-grade' : 'text-ink-sub hover:bg-surface',
            )}
          >
            {s}x
          </button>
        ))}
      </div>

      {typeof currentStep === 'number' && typeof totalSteps === 'number' && (
        <span className="ml-auto text-13 text-ink-sub">
          {currentStep + 1} / {totalSteps}
        </span>
      )}
    </div>
  )
}
