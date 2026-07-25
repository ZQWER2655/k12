/**
 * 全局弹窗组件（唯一真源）
 * - 遮罩 + 居中卡片，点击遮罩 / 按 ESC 关闭
 * - 进出场动画使用 framer-motion（透明度 + 缩放 + 位移）
 * - 通过 Portal 渲染到 body，避免层级与样式污染
 */
import React, { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'
import { cn } from '@/lib/cn'

export interface GlobalModalProps {
  open: boolean
  onClose: () => void
  title?: string
  children: React.ReactNode
  footer?: React.ReactNode
  className?: string
}

export default function GlobalModal({
  open,
  onClose,
  title,
  children,
  footer,
  className,
}: GlobalModalProps) {
  const dialogRef = React.useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)

    // 焦点锁定：打开时记录原焦点并聚焦弹窗内首个可聚焦元素，关闭后还原
    const previouslyFocused = document.activeElement as HTMLElement | null
    const dialog = dialogRef.current
    const focusable = dialog?.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])',
    )
    if (focusable && focusable.length > 0) {
      focusable[0].focus()
    } else {
      dialog?.focus()
    }

    const trap = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !dialog) return
      const nodes = dialog.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])',
      )
      if (nodes.length === 0) {
        e.preventDefault()
        return
      }
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    dialog?.addEventListener('keydown', trap)

    return () => {
      window.removeEventListener('keydown', onKey)
      dialog?.removeEventListener('keydown', trap)
      previouslyFocused?.focus?.()
    }
  }, [open, onClose])

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            ref={dialogRef}
            tabIndex={-1}
            className={cn('card-base w-full max-w-lg px-card-x py-card-y outline-none', className)}
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={title}
          >
            {title && (
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-18 font-semibold text-ink">{title}</h3>
                <button
                  type="button"
                  onClick={onClose}
                  className="text-ink-sub transition-colors hover:text-ink"
                  aria-label="关闭"
                >
                  <X size={18} />
                </button>
              </div>
            )}
            <div className="text-15 text-ink">{children}</div>
            {footer && <div className="mt-6 flex justify-end gap-3">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
