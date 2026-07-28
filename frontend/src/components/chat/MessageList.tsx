/**
 * 消息列表（自动滚动到底部）
 * - 渲染 MessageBubble；流式输出时显示带学段色光标的流式气泡
 * - 仅「思考中」且尚无流式内容时显示 three-dot TypingIndicator
 * - 长对话（>50 条）自动切换 VirtualList 虚拟滚动，减少 DOM 节点；短对话保持原渲染
 */
import React, { memo, useEffect, useMemo, useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import type { ChatMessage } from '@/api/chat'
import type { GradeLevel } from '@/types'
import MessageBubble from './MessageBubble'
import TypingIndicator from './TypingIndicator'
import Avatar from './Avatar'
import VirtualList from '@/components/VirtualList'

export interface MessageListProps {
  messages: ChatMessage[]
  gradeLevel: GradeLevel
  isTyping?: boolean
  streamingContent?: string
  waitingTip?: string
  onRunCode?: (code: string, language: string) => void
}

/** 长对话阈值：超过则启用虚拟滚动 */
const VIRTUAL_THRESHOLD = 50

function estimateHeight(msg: ChatMessage): number {
  const len = msg.content?.length ?? 0
  return msg.role === 'user' ? 76 : 120 + Math.min(820, len * 0.5)
}

function TypingRow({ gradeLevel, tip }: { gradeLevel: GradeLevel; tip?: string }) {
  return (
    <div className="flex items-center gap-3">
      <Avatar gradeLevel={gradeLevel} size={36} />
      <div className="rounded-lg border border-line bg-white px-4 py-3 shadow-soft">
        {tip ? (
          <div className="flex items-center gap-2 text-15 text-ink-sub">
            <Loader2 size={16} className="animate-spin text-grade" />
            <span>{tip}</span>
          </div>
        ) : (
          <TypingIndicator />
        )}
      </div>
    </div>
  )
}

function MessageListBase({ messages, gradeLevel, isTyping, streamingContent, waitingTip, onRunCode }: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const scrollToBottomRef = useRef<(() => void) | null>(null)
  const pinnedRef = useRef(true)
  const [viewportH, setViewportH] = useState(480)

  // 监听容器高度，供虚拟列表使用
  useEffect(() => {
    const el = wrapperRef.current
    if (!el) return
    const update = () => setViewportH(el.clientHeight)
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // 合成展示列表：把「思考中 / 流式」作为末尾项，统一交给列表渲染
  const displayItems = useMemo<ChatMessage[]>(() => {
    const list = [...messages]
    if (isTyping && !streamingContent) {
      list.push({ id: -2, role: 'assistant', content: '', created_at: '' })
    }
    if (isTyping && streamingContent) {
      list.push({ id: -1, role: 'assistant', content: streamingContent, created_at: new Date().toISOString() })
    }
    return list
  }, [messages, isTyping, streamingContent])

  const renderItem = (msg: ChatMessage) => {
    if (msg.id === -2) return <TypingRow gradeLevel={gradeLevel} tip={waitingTip} />
    return (
      <MessageBubble
        message={msg}
        gradeLevel={gradeLevel}
        isStreaming={msg.id === -1}
        onRunCode={onRunCode}
      />
    )
  }

  // 短对话：原始渲染 + 自动贴底
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length, streamingContent])

  // 长对话：贴底时（用户在底部）随新消息/流式刷新自动贴底
  useEffect(() => {
    if (pinnedRef.current) scrollToBottomRef.current?.()
  }, [messages.length, streamingContent])

  const useVirtual = displayItems.length > VIRTUAL_THRESHOLD

  return (
    <div ref={wrapperRef} className="min-h-0 flex-1">
      {useVirtual ? (
        <VirtualList
          items={displayItems}
          height={viewportH}
          getItemHeight={estimateHeight}
          estimatedItemHeight={120}
          overscan={6}
          scrollToBottomRef={scrollToBottomRef}
          getItemKey={(m) => m.id}
          onScroll={(e) => {
            const el = e.currentTarget
            pinnedRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120
          }}
          renderItem={renderItem}
          className="px-1 py-2"
        />
      ) : (
        <div className="flex h-full flex-col gap-3 overflow-y-auto px-1 py-2">
          {displayItems.map((msg) => (
            <React.Fragment key={msg.id}>
              {renderItem(msg)}
            </React.Fragment>
          ))}
          <div ref={bottomRef} />
        </div>
      )}
    </div>
  )
}

export default memo(MessageListBase)
