export interface ChatMessage {
  id: number
  role: 'user' | 'assistant' | 'system'
  content: string
  created_at: string
}

export interface Conversation {
  id: number
  title: string
  last_message: string
  created_at: string
  updated_at: string
}

export interface ConversationDetail {
  id: number
  title: string
  messages: ChatMessage[]
  created_at: string
  updated_at: string
}

export interface SendMessageResponse {
  conversation_id: number
  message: {
    id: number
    role: 'assistant'
    content: string
    content_type: string
    timestamp: string
  }
  suggestions: string[]
}

export interface SendMessageRequest {
  message: string
  conversation_id?: number | null
  agent_type?: string | null
  /** 本次交互学习时长（秒），用于学习趋势统计 */
  time_used?: number
}

export interface GetSuggestionsResponse {
  suggestions: string[]
}

const BASE_URL = '/api/v1'

const getAuthHeaders = () => {
  const token = localStorage.getItem('k12_ai_token')
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  }
}

// 解析后端错误响应，优先取 detail/message，便于前端展示友好文案
const extractErrorDetail = async (response: Response): Promise<string> => {
  const text = await response.text()
  try {
    const data = JSON.parse(text)
    if (typeof data?.detail === 'string') return data.detail
    if (typeof data?.message === 'string') return data.message
  } catch {
    // 非 JSON，按原文返回
  }
  return text || `请求失败 (${response.status})`
}

export const chatApi = {
  sendMessage: async (
    request: SendMessageRequest
  ): Promise<SendMessageResponse> => {
    const response = await fetch(`${BASE_URL}/chat/send`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(request),
    })

    if (!response.ok) {
      throw new Error(await extractErrorDetail(response))
    }

    return response.json()
  },

  sendMessageStream: async (
    request: SendMessageRequest,
    onChunk: (chunk: string) => void,
    onComplete: (fullContent: string) => void,
    onError: (error: Error) => void
  ) => {
    const STREAM_TIMEOUT_MS = 15000
    const MAX_RETRIES = 1
    let latestAbort: (() => void) | null = null

    const runAttempt = async (attempt: number): Promise<void> => {
      const abortController = new AbortController()
      latestAbort = () => abortController.abort()
      let receivedAny = false

      // 超时保护：超过阈值仍未收到首个数据块则中断（提示用户重试）
      const timeoutId = window.setTimeout(() => {
        if (!receivedAny) abortController.abort()
      }, STREAM_TIMEOUT_MS)

      try {
        const response = await fetch(`${BASE_URL}/chat/send/stream`, {
          method: 'POST',
          headers: {
            ...getAuthHeaders(),
            Accept: 'text/event-stream',
          },
          body: JSON.stringify(request),
          signal: abortController.signal,
        })

        if (!response.ok) {
          throw new Error(await extractErrorDetail(response))
        }

        const reader = response.body?.getReader()
        if (!reader) {
          throw new Error('No response body')
        }

        const decoder = new TextDecoder('utf-8')
        let buffer = ''
        let fullContent = ''
        let currentEvent: string | null = null

        // eslint-disable-next-line no-constant-condition
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          receivedAny = true
          window.clearTimeout(timeoutId)
          buffer += decoder.decode(value, { stream: true })

          const lines = buffer.split('\n')
          buffer = lines.pop() || ''

          for (const line of lines) {
            if (line.startsWith('event: ')) {
              currentEvent = line.slice(7).trim()
              continue
            }
            if (line.startsWith('data: ')) {
              const data = line.slice(6)
              if (data === '[DONE]') {
                onComplete(fullContent)
                return
              }
              // Backward-compat + safety: any legacy [ERROR] marker must be
              // treated as an error event, never appended to the message.
              if (currentEvent === 'error' || data.startsWith('[ERROR]')) {
                const errorText = data.startsWith('[ERROR]')
                  ? data.slice(5).trim()
                  : data
                onError(new Error(errorText || '生成出错了'))
                return
              }
              // 后端将每个 chunk JSON 编码发送（\n 等被转义），
              // 这里 JSON.parse 还原，保证换行/段落结构完整到达渲染层。
              // 解析失败时按纯文本兜底，不中断流。
              let text: string
              try {
                text = JSON.parse(data)
              } catch {
                text = data
              }
              fullContent += text
              onChunk(text)
              currentEvent = null
            }
          }
        }

        onComplete(fullContent)
      } catch (error) {
        window.clearTimeout(timeoutId)
        if (error instanceof Error && error.name === 'AbortError') {
          if (!receivedAny) {
            onError(new Error('连接超时，请点击重试'))
          } else {
            onError(new Error('连接已中断，请点击重试'))
          }
          return
        }
        // 瞬时错误自动重连一次
        if (attempt < MAX_RETRIES) {
          await new Promise((resolve) => setTimeout(resolve, 800))
          return runAttempt(attempt + 1)
        }
        onError(error instanceof Error ? error : new Error('发送消息失败'))
      }
    }

    await runAttempt(0)
    return () => latestAbort?.()
  },

  createConversation: async (data?: { title?: string }): Promise<Conversation> => {
    const response = await fetch(`${BASE_URL}/chat/conversations`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data ?? {}),
    })
    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(errorText || 'Failed to create conversation')
    }
    return response.json()
  },

  getConversations: async (): Promise<Conversation[]> => {
    const response = await fetch(`${BASE_URL}/chat/conversations`, {
      headers: getAuthHeaders(),
    })

    if (!response.ok) {
      throw new Error('Failed to fetch conversations')
    }

    return response.json()
  },

  getConversation: async (conversationId: number): Promise<ConversationDetail> => {
    const response = await fetch(`${BASE_URL}/chat/conversations/${conversationId}`, {
      headers: getAuthHeaders(),
    })

    if (!response.ok) {
      throw new Error('Failed to fetch conversation')
    }

    return response.json()
  },

  deleteConversation: async (conversationId: number): Promise<void> => {
    const response = await fetch(`${BASE_URL}/chat/conversations/${conversationId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    })

    if (!response.ok) {
      throw new Error('Failed to delete conversation')
    }
  },

  getSuggestions: async (limit?: number): Promise<GetSuggestionsResponse> => {
    const url = limit
      ? `${BASE_URL}/chat/suggestions?limit=${limit}`
      : `${BASE_URL}/chat/suggestions`

    const response = await fetch(url, {
      headers: getAuthHeaders(),
    })

    if (!response.ok) {
      throw new Error('Failed to fetch suggestions')
    }

    return response.json()
  },
}