/** 后台通用弹窗（遮罩 + 卡片），复用项目设计 token。 */
import { ReactNode } from 'react'
import { X } from 'lucide-react'
import { cn } from '../../lib/cn'

interface AdminModalProps {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  width?: string
}

export default function AdminModal({ open, title, onClose, children, footer, width = 'max-w-2xl' }: AdminModalProps) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className={cn('relative z-10 w-full rounded-lg bg-white shadow-hover', width)}>
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h3 className="text-18 font-semibold text-ink">{title}</h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-sub transition-colors hover:bg-surface hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="max-h-[65vh] overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <div className="flex items-center justify-end gap-3 border-t border-line px-5 py-4">{footer}</div>
        )}
      </div>
    </div>
  )
}
