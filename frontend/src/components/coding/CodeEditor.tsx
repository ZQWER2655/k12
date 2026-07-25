/**
 * 代码编辑器（Monaco 封装）
 * - 仅做编辑器封装，语言/值/只读由调用方控制
 * - 容器使用设计令牌（rounded-lg / border-line / 固定高度由 prop 驱动）
 */
import React from 'react'
import Editor, { type OnMount } from '@monaco-editor/react'
import { cn } from '@/lib/cn'
import { ensurePythonCompletions } from '@/lib/monacoSetup'

export interface CodeEditorProps {
  value: string
  onChange?: (value: string) => void
  language?: string
  height?: number | string
  readOnly?: boolean
  className?: string
}

export default function CodeEditor({
  value,
  onChange,
  language = 'python',
  height = 360,
  readOnly = false,
  className,
}: CodeEditorProps) {
  // 挂载后注册 Python 补全（基于本地 Monaco，离线可用）
  const handleMount: OnMount = () => {
    ensurePythonCompletions()
  }
  return (
    <div
      className={cn('overflow-hidden rounded-lg border border-line bg-white', className)}
      style={{ height }}
    >
      <Editor
        height="100%"
        language={language}
        value={value}
        onChange={(val) => onChange?.(val ?? '')}
        theme="vs"
        onMount={handleMount}
        options={{
          minimap: { enabled: false },
          fontSize: 14,
          scrollBeyondLastLine: false,
          automaticLayout: true,
          padding: { top: 12, bottom: 12 },
          readOnly,
          tabSize: 4,
          fontFamily: 'JetBrains Mono, Menlo, Consolas, monospace',
          suggestOnTriggerCharacters: true,
          quickSuggestions: true,
          parameterHints: { enabled: true },
          autoClosingBrackets: 'always',
        }}
      />
    </div>
  )
}
