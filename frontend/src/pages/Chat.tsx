/**
 * 对话页（三栏）
 * - 左侧 ConversationList（新建 / 删除会话，删除二次确认）
 * - 右侧：顶部 AI 角色名 + 推荐话题 SuggestionBar + 消息区（MessageList 流式滑入）+ ChatInput
 * - 代码块「在编程中打开」跳转编码页；Enter 发送 / Shift+Enter 换行
 * - 复用 useChat hook、阶段3/4 组件；仅用设计令牌与 lucide/framer-motion
 */
import React, { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, MessageSquarePlus, Download, Trash2, ChevronDown } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import type { GradeLevel } from '@/types'
import { useChat } from '@/hooks/useChat'
import { chatApi } from '@/api/chat'
import { AI_AGENTS, getAgentById } from '@/lib/agents'
import PageContainer from '@/components/PageContainer'
import ConversationList from '@/components/chat/ConversationList'
import MessageList from '@/components/chat/MessageList'
import SuggestionBar from '@/components/chat/SuggestionBar'
import ChatInput from '@/components/chat/ChatInput'
import GlobalModal from '@/components/GlobalModal'
import Button from '@/components/Button'
import { useToast } from '@/components/Toast'
import { useAnnouncer } from '@/components/LiveRegion'
import { cn } from '@/lib/cn'

const DEFAULT_SUGGESTIONS = [
  '什么是人工智能？',
  '帮我写一段 Python 代码',
  '解释一下什么是神经网络',
  '给我出一道练习题',
]

export default function Chat() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const initialTopic = searchParams.get('topic') ?? undefined
  const grade = (user?.grade_level ?? 'primary_low') as GradeLevel

  const chat = useChat(grade, initialTopic)
  const toast = useToast()
  const announcer = useAnnouncer()
  const prevTyping = useRef(false)
  const [input, setInput] = useState(initialTopic ?? '')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [selectedAgentId, setSelectedAgentId] = useState('dispatcher')
  const [agentMenuOpen, setAgentMenuOpen] = useState(false)
  const selectedAgent = getAgentById(selectedAgentId)
  const [suggestions, setSuggestions] = useState<string[]>(selectedAgent.suggestions)
  const scrollRef = useRef<HTMLDivElement>(null)
  const agentMenuRef = useRef<HTMLDivElement>(null)

  // 低年级（小学 1-3 年级、4-6 年级）隐藏算法竞赛教练
  const isLowGrade = grade === 'primary_low' || grade === 'primary_high'
  const visibleAgents = isLowGrade
    ? AI_AGENTS.filter((a) => a.id !== 'algorithm_coach')
    : AI_AGENTS

  // 切换智能体时更新建议和后端 agent_type
  useEffect(() => {
    // 如果当前选中的智能体在当前学段不可见（如低年级的算法教练），重置为总调度
    if (!visibleAgents.some((a) => a.id === selectedAgentId)) {
      setSelectedAgentId('dispatcher')
      return
    }
    setSuggestions(getAgentById(selectedAgentId).suggestions)
    chat.setAgentType(selectedAgentId === 'dispatcher' ? null : selectedAgentId)
  }, [selectedAgentId, grade])

  // 点击外部关闭智能体菜单
  useEffect(() => {
    if (!agentMenuOpen) return
    const onClick = (e: MouseEvent) => {
      if (agentMenuRef.current && !agentMenuRef.current.contains(e.target as Node)) {
        setAgentMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [agentMenuOpen])

  // SSE 流式错误统一走全局 Toast 提示
  useEffect(() => {
    if (chat.error) {
      toast.error('消息发送失败', chat.error)
    }
  }, [chat.error, toast])

  // AI 回复完成朗读播报
  useEffect(() => {
    if (prevTyping.current && !chat.isTyping && !chat.error) {
      announcer.announce('AI 已回复，请查看对话')
    }
    prevTyping.current = chat.isTyping
  }, [chat.isTyping, chat.error, announcer])

  const handleSend = useCallback(() => {
    if (!input.trim()) return
    chat.sendMessage(input)
    setInput('')
  }, [input, chat])

  const handleRunCode = useCallback(
    (code: string, language: string) => {
      navigate(`/coding?code=${encodeURIComponent(code)}&lang=${encodeURIComponent(language)}`)
    },
    [navigate],
  )

  const handleDelete = useCallback(() => {
    chat.confirmDelete()
    setConfirmOpen(false)
  }, [chat])

  return (
    <PageContainer animate className="flex flex-col py-4">
      <div className="flex gap-4 h-[calc(100vh-6.5rem)]">
        {/* 左侧会话列表 */}
        <aside className="hidden w-72 shrink-0 flex-col rounded-lg border border-line bg-white md:flex">
          <div className="flex items-center justify-between border-b border-line px-3 py-3">
            <span className="text-15 font-semibold text-ink">会话</span>
            <button
              type="button"
              onClick={chat.createConversation}
              className="flex items-center gap-1 rounded-lg bg-grade-soft px-2.5 py-1.5 text-13 font-medium text-grade transition-colors hover:bg-grade-soft/80"
            >
              <Plus size={14} />
              新建
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <ConversationList
              conversations={chat.conversations}
              activeId={chat.activeConversation?.id}
              loading={chat.isLoadingConversations}
              onSelect={chat.selectConversation}
              onDelete={(id) => {
                chat.requestDelete(id)
                setConfirmOpen(true)
              }}
            />
          </div>
        </aside>

        {/* 右侧对话区 */}
        <section className="flex min-w-0 flex-1 flex-col rounded-lg border border-line bg-white">
          <div className="flex items-center justify-between border-b border-line px-card-x py-3">
            {/* 智能体选择器 */}
            <div className="relative" ref={agentMenuRef}>
              <button
                type="button"
                onClick={() => setAgentMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-surface"
              >
                <selectedAgent.icon size={22} />
                <div className="text-left">
                  <span className="block text-15 font-semibold text-ink">{selectedAgent.name}</span>
                  <span className="block text-12 text-ink-sub">{selectedAgent.shortDesc}</span>
                </div>
                <ChevronDown size={16} className="text-ink-sub" />
              </button>
              {agentMenuOpen && (
                <div className="card-base absolute left-0 top-14 z-40 w-80 p-2">
                  <p className="px-2 py-1 text-12 font-medium text-ink-sub">选择智能体</p>
                  {visibleAgents.map((agent) => (
                    <button
                      key={agent.id}
                      onClick={() => {
                        setSelectedAgentId(agent.id)
                        setAgentMenuOpen(false)
                      }}
                      className={cn(
                        'flex w-full items-start gap-3 rounded-lg p-2.5 text-left transition-colors',
                        agent.id === selectedAgentId ? 'bg-grade-soft' : 'hover:bg-surface',
                      )}
                    >
                      <agent.icon size={24} />
                      <div className="min-w-0 flex-1">
                        <p className={cn('text-14 font-medium', agent.id === selectedAgentId ? 'text-grade' : 'text-ink')}>
                          {agent.name}
                        </p>
                        <p className="line-clamp-1 text-12 text-ink-sub">{agent.desc}</p>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {agent.capabilities.slice(0, 3).map((cap) => (
                            <span key={cap} className="rounded bg-surface px-1.5 py-0.5 text-10 text-ink-sub">
                              {cap}
                            </span>
                          ))}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              {chat.activeConversation && (
                <button
                  type="button"
                  onClick={chat.exportConversation}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-ink-sub transition-colors hover:border-primary hover:text-grade"
                  aria-label="导出对话"
                  title="导出对话"
                >
                  <Download size={16} />
                </button>
              )}
            </div>
          </div>

          {/* 推荐话题 */}
          <div className="border-b border-line px-card-x py-2">
            <SuggestionBar suggestions={suggestions} onSelect={setInput} />
          </div>

          {/* 消息区 */}
          <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
            <MessageList
              messages={chat.messages}
              gradeLevel={grade}
              isTyping={chat.isTyping}
              streamingContent={chat.streamingContent}
              waitingTip={chat.waitingTip}
              onRunCode={handleRunCode}
            />
            {chat.error && (
              <div className="mx-auto mt-2 flex max-w-md items-center justify-center gap-3 rounded-lg bg-red-50 px-3 py-2 text-13 text-red-600">
                <span className="min-w-0 flex-1 text-center">{chat.error}</span>
                <button
                  type="button"
                  onClick={() => {
                    chat.clearError()
                    void chat.retry()
                  }}
                  className="shrink-0 rounded-md bg-red-600 px-2.5 py-1 text-12 font-medium text-white transition-colors hover:shadow-hover"
                >
                  重新发送
                </button>
              </div>
            )}
          </div>

          {/* 输入区 */}
          <div className="border-t border-line p-2">
            <ChatInput
              value={input}
              onChange={setInput}
              onSend={handleSend}
              loading={chat.isLoading}
            />
          </div>
        </section>
      </div>

      <GlobalModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="删除会话"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmOpen(false)}>
              取消
            </Button>
            <Button
              onClick={handleDelete}
              className={cn('bg-red-500 hover:shadow-hover')}
              leftIcon={<Trash2 size={16} />}
            >
              删除
            </Button>
          </>
        }
      >
        <p className="text-15 text-ink-sub">确定要删除这段会话吗？此操作不可撤销。</p>
      </GlobalModal>
    </PageContainer>
  )
}
