/**
 * Monaco 本地化加载配置（修复 P2/P3）
 * - @monaco-editor/react 默认从 CDN 加载 Monaco，离线环境会导致高亮/补全失效。
 * - 这里改用本地已安装的 monaco-editor 包，并配置 worker，确保语法高亮与补全离线可用。
 * - 注册 Python 补全项（关键字 / 内置函数 / 函数签名提示）。
 */
import { loader } from '@monaco-editor/react'
import * as monaco from 'monaco-editor'
import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker'

declare global {
  interface Window {
    MonacoEnvironment?: {
      getWorker: (workerId: string, label: string) => Worker
    }
  }
}

// 仅编辑器主线程 worker 即可支撑高亮与基础补全（无需语言专属 worker）
self.MonacoEnvironment = {
  getWorker() {
    return new editorWorker()
  },
}

// 使用本地 monaco 实例，避免 CDN 依赖
loader.config({ monaco })

const PY_KEYWORDS = [
  'def', 'class', 'return', 'if', 'elif', 'else', 'for', 'while', 'break',
  'continue', 'pass', 'import', 'from', 'as', 'with', 'try', 'except',
  'finally', 'raise', 'lambda', 'yield', 'global', 'nonlocal', 'assert',
  'del', 'in', 'is', 'not', 'and', 'or', 'None', 'True', 'False',
]

const PY_BUILTINS = [
  'print', 'len', 'range', 'list', 'dict', 'set', 'tuple', 'str', 'int',
  'float', 'bool', 'sum', 'min', 'max', 'abs', 'sorted', 'reversed',
  'enumerate', 'zip', 'map', 'filter', 'input', 'open', 'type', 'isinstance',
  'format', 'round', 'pow', 'divmod', 'any', 'all', 'chr', 'ord',
]

let registered = false

/** 注册 Python 补全提供器（仅注册一次） */
export function ensurePythonCompletions() {
  if (registered) return
  registered = true

  monaco.languages.registerCompletionItemProvider('python', {
    provideCompletionItems(model, position) {
      const word = model.getWordUntilPosition(position)
      const range = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn,
      }

      const suggestions: monaco.languages.CompletionItem[] = []

      for (const kw of PY_KEYWORDS) {
        suggestions.push({
          label: kw,
          kind: monaco.languages.CompletionItemKind.Keyword,
          insertText: kw,
          range,
        })
      }

      for (const fn of PY_BUILTINS) {
        suggestions.push({
          label: fn,
          kind: monaco.languages.CompletionItemKind.Function,
          insertText: `${fn}($0)`,
          insertTextRules:
            monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          range,
        })
      }

      return { suggestions }
    },
  })
}
