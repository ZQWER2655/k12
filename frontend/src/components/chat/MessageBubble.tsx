/**
 * 消息气泡（用户右 / AI 左，滑入动画）
 * - 用户消息纯文本；AI 消息 Markdown 渲染（react-markdown + remark-gfm）
 * - 代码块：react-syntax-highlighter 高亮 + 复制按钮 + 「在编程中打开」跳转编码页
 * - 流式输出时显示学段色光标（framer-motion 闪烁）
 * - 仅 lucide 线性图标
 */
import React, { memo, useState } from 'react'
import { motion } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { Copy, Check, Code2 } from 'lucide-react'
import type { ChatMessage } from '@/api/chat'
import type { GradeLevel } from '@/types'
import { cn } from '@/lib/cn'
import Avatar from './Avatar'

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
            'rounded-lg px-4 py-3 text-15 leading-relaxed',
            isUser ? 'bg-primary text-white' : 'border border-line bg-white text-ink shadow-soft',
          )}
        >
          {isUser ? (
            <span className="whitespace-pre-wrap">{message.content}</span>
          ) : (
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                code({ node, className: codeClassName, children, ...rest }) {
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
              }}
            >
              {message.content}
            </ReactMarkdown>
          )}
          {isStreaming && (
            <motion.span
              className="ml-0.5 inline-block h-4 w-0.5 rounded-full bg-grade align-middle"
              animate={{ opacity: [1, 0.2, 1] }}
              transition={{ duration: 0.8, repeat: Infinity }}
            />
          )}
        </div>
        <span className="mt-1 px-1 text-13 text-ink-sub">
          {new Date(message.created_at).toLocaleTimeString('zh-CN', {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
      </div>
    </motion.div>
  )
}

export default memo(MessageBubbleBase)
