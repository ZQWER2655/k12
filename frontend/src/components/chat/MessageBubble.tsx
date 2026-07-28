/**
 * 消息气泡（用户右 / AI 左，滑入动画）
 * - 用户消息纯文本；AI 消息 Markdown 渲染（react-markdown + remark-gfm）
 * - 代码块：react-syntax-highlighter 高亮 + 复制按钮 + 「在编程中打开」跳转编码页
 * - 流式输出时显示学段色光标（framer-motion 闪烁）
 * - 流式输出阶段先用纯文本 pre-wrap 展示，避免 ReactMarkdown 解析不完整内容导致挤在一起
 * - AI 消息支持朗读（Web Speech API SpeechSynthesis）
 * - 低年级字体放大 + 部分生字标注拼音
 * - 仅 lucide 线性图标
 */
import React, { memo, useState, useRef, useCallback } from 'react'
import { motion } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkBreaks from 'remark-breaks'
import rehypeRaw from 'rehype-raw'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { Copy, Check, Code2, Volume2, Square } from 'lucide-react'
import type { ChatMessage } from '@/api/chat'
import type { GradeLevel } from '@/types'
import { cn } from '@/lib/cn'
import Avatar from './Avatar'
import { annotatePinyin } from '@/utils/pinyin'
import { stripEmoji } from '@/utils/clean'

export interface MessageBubbleProps {
  message: ChatMessage
  gradeLevel: GradeLevel
  isStreaming?: boolean
  onRunCode?: (code: string, language: string) => void
}

const PROGRAMMING_LANGS = [
  'javascript',
  'typescript',
  'python',
  'java',
  'cpp',
  'c',
  'go',
  'rust',
  'html',
  'css',
  'sql',
]

/** 朗读 Hook — 使用浏览器 SpeechSynthesis API */
function useSpeech() {
  const [speaking, setSpeaking] = useState(false)
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null)

  const speak = useCallback((text: string) => {
    if (!('speechSynthesis' in window)) return
    // 停止当前朗读
    window.speechSynthesis.cancel()
    if (speaking) {
      setSpeaking(false)
      return
    }
    // 移除 markdown 标记，只朗读纯文本
    const cleanText = text
      .replace(/```[\s\S]*?```/g, '代码块')
      .replace(/[*#`>_~|-]/g, '')
      .replace(/\n{2,}/g, '。')
      .replace(/\n/g, '。')
      .trim()
    const utterance = new SpeechSynthesisUtterance(cleanText)
    utterance.lang = 'zh-CN'
    utterance.rate = 0.9
    utterance.onend = () => setSpeaking(false)
    utterance.onerror = () => setSpeaking(false)
    utteranceRef.current = utterance
    window.speechSynthesis.speak(utterance)
    setSpeaking(true)
  }, [speaking])

  const stop = useCallback(() => {
    window.speechSynthesis?.cancel()
    setSpeaking(false)
  }, [])

  return { speaking, speak, stop }
}

function CodeBlock({
  code,
  language,
  onRunCode,
}: {
  code: string
  language: string
  onRunCode?: (code: string, language: string) => void
}) {
  const [copied, setCopied] = useState(false)
  const handleCopy = () => {
    void navigator.clipboard?.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  return (
    <div className="my-2 overflow-hidden rounded-lg border border-line">
      <div className="flex items-center justify-between bg-surface px-3 py-1.5">
        <span className="text-13 text-ink-sub">{language}</span>
        <div className="flex items-center gap-1">
          {onRunCode && PROGRAMMING_LANGS.includes(language.toLowerCase()) && (
            <button
              type="button"
              onClick={() => onRunCode(code, language)}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-13 text-grade transition-colors duration-200 hover:bg-grade-soft"
            >
              <Code2 size={13} />
              在编程中打开
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-13 text-ink-sub transition-colors duration-200 hover:bg-white"
          >
            {copied ? <Check size={13} className="text-grade" /> : <Copy size={13} />}
            {copied ? '已复制' : '复制'}
          </button>
        </div>
      </div>
      <SyntaxHighlighter language={language} style={oneLight} customStyle={{ margin: 0 }}>
        {code}
      </SyntaxHighlighter>
    </div>
  )
}

function MessageBubbleBase({ message, gradeLevel, isStreaming, onRunCode }: MessageBubbleProps) {
  const isUser = message.role === 'user'
  const { speaking, speak, stop } = useSpeech()

  const isPinyinGrade = gradeLevel === 'primary_low'
  // 流式阶段不注入 ruby 标签（避免不完整 HTML 导致 rehype-raw 解析错乱），
  // 等输出完成后再渲染拼音。
  const processedContent = !isUser
    ? stripEmoji(
        isPinyinGrade && !isStreaming
          ? annotatePinyin(message.content, gradeLevel)
          : message.content,
      )
    : message.content

  // 长消息折叠：超过 800 字默认收起，提供「展开全文 / 收起」
  const isLong = !isUser && !isStreaming && message.content.length > 800
  const [expanded, setExpanded] = useState(false)

  // markdown 渲染的 components 配置
  const markdownComponents = {
    code({ node, className: codeClassName, children, ...rest }: any) {
      const match = /language-(\w+)/.exec(codeClassName || '')
      const raw = String(children).replace(/\n$/, '')
      if (match) {
        return <CodeBlock code={raw} language={match[1]} onRunCode={onRunCode} />
      }
      return (
        <code className="rounded bg-surface px-1.5 py-0.5 text-13 text-grade" {...rest}>
          {children}
        </code>
      )
    },
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
      className={cn('flex w-full gap-3', isUser ? 'flex-row-reverse' : 'flex-row')}
    >
      <Avatar gradeLevel={gradeLevel} size={36} />
      <div className={cn('flex max-w-[78%] flex-col', isUser ? 'items-end' : 'items-start')}>
        <div
          className={cn(
            'rounded-lg px-4 py-3 text-16 leading-relaxed',
            isUser ? 'bg-primary text-white' : 'border border-line bg-white text-ink shadow-soft',
          )}
        >
          {isUser ? (
            <span className="whitespace-pre-wrap">{message.content}</span>
          ) : isStreaming ? (
            // 流式输出阶段：实时 Markdown 渲染，避免文字挤在一起
            // remark-breaks 将单行换行转为 <br>，即使 Markdown 不完整也能正确排版
            <div className={cn('ai-markdown streaming-markdown', `grade-${gradeLevel}`)}>
              <ReactMarkdown
                remarkPlugins={[remarkGfm, remarkBreaks]}
                components={markdownComponents}
              >
                {stripEmoji(message.content)}
              </ReactMarkdown>
              <motion.span
                className="ml-0.5 inline-block h-4 w-0.5 rounded-full bg-grade align-middle"
                animate={{ opacity: [1, 0.2, 1] }}
                transition={{ duration: 0.8, repeat: Infinity }}
              />
            </div>
          ) : (
            <div>
              <div
                className={cn(
                  'ai-markdown',
                  `grade-${gradeLevel}`,
                  !expanded && isLong && 'plan-collapsed',
                )}
              >
                <ReactMarkdown
                  remarkPlugins={[remarkGfm, remarkBreaks]}
                  components={markdownComponents}
                  rehypePlugins={isPinyinGrade ? [rehypeRaw] : undefined}
                >
                  {processedContent}
                </ReactMarkdown>
              </div>
              {isLong && (
                <button
                  type="button"
                  onClick={() => setExpanded((v) => !v)}
                  className="mt-1 inline-flex items-center gap-1 rounded-md px-2 py-1 text-13 text-grade transition-colors hover:bg-grade-soft"
                >
                  {expanded ? '收起 ▲' : '展开全文 ▼'}
                </button>
              )}
            </div>
          )}
        </div>
        <div className="mt-1 flex items-center gap-2 px-1">
          <span className="text-13 text-ink-sub">
            {new Date(message.created_at).toLocaleTimeString('zh-CN', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
          {!isUser && !isStreaming && message.content && (
            <button
              type="button"
              onClick={() => (speaking ? stop() : speak(message.content))}
              className={cn(
                'flex items-center gap-1 rounded-md px-1.5 py-0.5 text-12 transition-colors',
                speaking ? 'text-grade bg-grade-soft' : 'text-ink-sub hover:text-grade hover:bg-grade-soft',
              )}
              title={speaking ? '停止朗读' : '朗读'}
            >
              {speaking ? <Square size={12} /> : <Volume2 size={12} />}
              {speaking ? '停止' : '朗读'}
            </button>
          )}
        </div>
      </div>
    </motion.div>
  )
}

export default memo(MessageBubbleBase)
