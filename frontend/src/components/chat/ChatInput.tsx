/**
 * 对话输入区（自适应高度文本框 + 发送 / 停止 / 语音输入）
 * - Enter 发送、Shift+Enter 换行
 * - 聚焦态 border 学段主色 + shadow-hover（token 驱动）
 * - 发送按钮用 .btn-base；生成中显示停止按钮（Square 图标）
 *
 * 语音输入（2026-07-26 第五次重构，双引擎）：
 * - 首选引擎：浏览器 Web Speech API（SpeechRecognition，lang=zh-CN）。
 *   Edge 使用微软服务、国内可直接用，识别结果实时上屏；Chrome 依赖谷歌
 *   云服务，在国内可能识别不到文字，此时会提示换 Edge。
 *   必须用户点击触发（浏览器安全策略），页面必须是 localhost/HTTPS。
 * - 兜底引擎：MediaRecorder 本地录音 → 上传后端 POST /chat/asr。
 *   当浏览器不支持 Web Speech API 时使用（如部分 Firefox/Safari）。
 * - 常见失败都有中文提示：权限拒绝 / 无麦克风 / 被占用 / 识别服务不可用。
 */
import React, { useState, useRef, useCallback, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Send, Square, Mic, MicOff, Loader2 } from 'lucide-react'
import { cn } from '@/lib/cn'

export interface ChatInputProps {
  value: string
  onChange: (value: string) => void
  onSend: () => void
  onStop?: () => void
  disabled?: boolean
  loading?: boolean
  placeholder?: string
}

type VoicePhase = 'idle' | 'recording' | 'transcribing'

/** SpeechRecognition 实例最小类型（避免引入 lib.dom 之外的声明） */
interface SpeechRecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  onstart: (() => void) | null
  onresult: ((e: any) => void) | null
  onerror: ((e: any) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null
  const w = window as any
  return w.SpeechRecognition || w.webkitSpeechRecognition || null
}

/** 选出当前浏览器支持的录音格式（优先 webm/opus，其次 mp4） */
function pickMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return ''
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ]
  for (const t of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(t)) return t
    } catch {
      // ignore
    }
  }
  return ''
}

export default function ChatInput({
  value,
  onChange,
  onSend,
  onStop,
  disabled,
  loading,
  placeholder = '输入你的问题，Enter 发送，Shift + Enter 换行',
}: ChatInputProps) {
  const [voicePhase, setVoicePhase] = useState<VoicePhase>('idle')
  const [voiceError, setVoiceError] = useState<string | null>(null)
  const [recordSeconds, setRecordSeconds] = useState(0)

  // --- Web Speech API 状态 ---
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  /** 是否处于「用户想要的」聆听状态（异步回调里读 ref，杜绝闭包陷阱） */
  const listeningRef = useRef(false)
  /** 开始聆听时输入框已有内容（识别结果追加在其后） */
  const baseTextRef = useRef('')
  /** 已确认的识别文本（final 结果累加） */
  const finalTextRef = useRef('')

  // --- MediaRecorder 兜底状态 ---
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const mediaStreamRef = useRef<MediaStream | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const timerRef = useRef<number | null>(null)
  const recordStartRef = useRef(0)
  const mountedRef = useRef(true)

  const speechSupported = typeof window !== 'undefined' && !!getSpeechRecognitionCtor()
  const recorderSupported =
    typeof navigator !== 'undefined' &&
    !!navigator.mediaDevices?.getUserMedia &&
    typeof MediaRecorder !== 'undefined'
  const micSupported = speechSupported || recorderSupported

  useEffect(() => {
    // 关键：挂载时置 true，卸载时置 false。
    // React 18 StrictMode 开发模式会「挂载→清理→再挂载」，
    // 若只在清理里置 false 而不在挂载时置回 true，
    // 所有语音识别/录音的异步回调都会被 mountedRef 误杀。
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      listeningRef.current = false
      try { recognitionRef.current?.abort() } catch { /* ignore */ }
      recognitionRef.current = null
      cleanupRecorder()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 输入框内容被清空（发送成功）时，同步语音基准文本，避免旧识别文本残留
  useEffect(() => {
    if (!value && !listeningRef.current) {
      baseTextRef.current = ''
      finalTextRef.current = ''
    }
  }, [value])

  /** 释放 MediaRecorder 麦克风流与计时器 */
  const cleanupRecorder = useCallback(() => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try { mediaRecorderRef.current.stop() } catch { /* ignore */ }
    }
    mediaRecorderRef.current = null
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop())
      mediaStreamRef.current = null
    }
  }, [])

  // ================= Web Speech API 主引擎 =================

  const stopSpeechRecognition = useCallback(() => {
    listeningRef.current = false
    const rec = recognitionRef.current
    recognitionRef.current = null
    if (rec) {
      try { rec.stop() } catch { /* ignore */ }
    }
    setVoicePhase('idle')
  }, [])

  const startSpeechRecognition = useCallback((): boolean => {
    const Ctor = getSpeechRecognitionCtor()
    if (!Ctor) return false

    const rec = new Ctor()
    rec.lang = 'zh-CN'          // 关键：指定中文识别，否则默认英文识别不出中文
    rec.continuous = true       // 持续聆听，直到用户再点一次停止
    rec.interimResults = true   // 临时结果也实时上屏，边说边看字
    rec.maxAlternatives = 1

    baseTextRef.current = value
    finalTextRef.current = ''
    listeningRef.current = true

    rec.onstart = () => {
      if (!mountedRef.current) return
      setVoicePhase('recording')
      setVoiceError(null)
    }

    rec.onresult = (e: any) => {
      if (!mountedRef.current) return
      let interim = ''
      // 只增量处理新结果；final 累加，interim 仅当次展示
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i]
        if (r.isFinal) {
          finalTextRef.current += r[0].transcript
        } else {
          interim += r[0].transcript
        }
      }
      // 中文 ASR 常夹空格，去掉空格更自然
      const clean = (finalTextRef.current + interim).replace(/\s+/g, '')
      const base = baseTextRef.current
      onChange(base ? base + clean : clean)
    }

    rec.onerror = (e: any) => {
      if (!mountedRef.current) return
      const kind = e?.error || ''
      if (kind === 'not-allowed' || kind === 'service-not-allowed') {
        listeningRef.current = false
        recognitionRef.current = null
        setVoicePhase('idle')
        setVoiceError('麦克风权限被拒绝，请点击地址栏左侧图标将麦克风设为"允许"后重试')
      } else if (kind === 'audio-capture') {
        listeningRef.current = false
        recognitionRef.current = null
        setVoicePhase('idle')
        setVoiceError('未检测到可用麦克风，请检查设备连接或是否被其他软件占用')
      } else if (kind === 'network') {
        listeningRef.current = false
        recognitionRef.current = null
        setVoicePhase('idle')
        setVoiceError('当前浏览器的在线识别服务不可用，建议改用 Edge 浏览器打开本页面')
      } else if (kind === 'no-speech') {
        // 没听到声音：continuous 模式下保持聆听，不打断用户
      } else {
        listeningRef.current = false
        recognitionRef.current = null
        setVoicePhase('idle')
        setVoiceError('语音识别出错了，请再点一次麦克风重试')
      }
    }

    rec.onend = () => {
      if (!mountedRef.current) return
      // 浏览器在长句停顿后可能自动结束：用户没点停止就自动重启，保持连续聆听。
      // 注意：在 onend 里同步调 start() 可能被浏览器拒绝（InvalidStateError），
      // 延迟一拍再重启更稳。
      if (listeningRef.current && recognitionRef.current === rec) {
        window.setTimeout(() => {
          if (!mountedRef.current || !listeningRef.current || recognitionRef.current !== rec) return
          try { rec.start() } catch { /* 重启失败则由用户再点一次 */ }
        }, 120)
        return
      }
      if (recognitionRef.current === rec) recognitionRef.current = null
      setVoicePhase((p) => (p === 'recording' ? 'idle' : p))
    }

    recognitionRef.current = rec
    try {
      rec.start()
    } catch {
      recognitionRef.current = null
      listeningRef.current = false
      setVoiceError('语音识别启动失败，请刷新页面后重试')
      return false
    }
    return true
  }, [onChange, value])

  // ================= MediaRecorder 兜底引擎 =================

  /** 上传录音到后端 ASR，识别结果填入输入框 */
  const transcribe = useCallback(async (audioBlob: Blob) => {
    setVoicePhase('transcribing')
    setVoiceError(null)
    try {
      const token = localStorage.getItem('k12_ai_token')
      const formData = new FormData()
      const ext = audioBlob.type.includes('mp4') ? 'mp4'
        : audioBlob.type.includes('ogg') ? 'ogg'
        : 'webm'
      formData.append('file', audioBlob, `recording.${ext}`)

      const resp = await fetch('/api/v1/chat/asr', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      })

      if (!resp.ok) {
        const detail = await resp.text().catch(() => '')
        throw new Error(detail || `识别服务异常 (${resp.status})`)
      }

      const data = await resp.json()
      const text = (data?.text || '').trim()
      if (!mountedRef.current) return

      if (text) {
        const cleaned = text.replace(/\s+/g, '')
        onChange(value ? value + cleaned : cleaned)
      } else {
        setVoiceError('没有识别到内容，请靠近麦克风大声一点再试')
      }
    } catch (err) {
      if (!mountedRef.current) return
      const msg = err instanceof Error ? err.message : ''
      setVoiceError(
        msg.includes('语音识别失败') || msg.includes('识别服务')
          ? msg.slice(0, 80)
          : '云端语音识别暂不可用，建议使用 Edge 浏览器的实时语音识别',
      )
    } finally {
      if (mountedRef.current) setVoicePhase('idle')
    }
  }, [onChange, value])

  /** 开始录音（兜底引擎） */
  const startRecording = useCallback(async () => {
    setVoiceError(null)

    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch (err) {
      const name = (err as DOMException)?.name
      if (name === 'NotAllowedError') {
        setVoiceError('麦克风权限被拒绝，请点击地址栏左侧图标将麦克风设为"允许"')
      } else if (name === 'NotFoundError') {
        setVoiceError('未检测到麦克风设备，请检查连接')
      } else if (name === 'NotReadableError') {
        setVoiceError('麦克风被其他应用占用，请关闭会议/语音软件后重试')
      } else {
        setVoiceError('无法启动麦克风，请检查设备后重试')
      }
      return
    }

    const mimeType = pickMimeType()
    let recorder: MediaRecorder
    try {
      recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream)
    } catch {
      stream.getTracks().forEach((t) => t.stop())
      setVoiceError('录音初始化失败，请刷新页面重试')
      return
    }

    chunksRef.current = []
    mediaStreamRef.current = stream
    mediaRecorderRef.current = recorder

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunksRef.current.push(e.data)
    }

    recorder.onstop = () => {
      const duration = Date.now() - recordStartRef.current
      const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' })
      chunksRef.current = []
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop())
      mediaStreamRef.current = null
      if (!mountedRef.current) return
      if (duration < 600 || blob.size < 1000) {
        setVoicePhase('idle')
        setVoiceError('录音时间太短，请按住说话后再松开')
        return
      }
      void transcribe(blob)
    }

    recorder.onerror = () => {
      if (!mountedRef.current) return
      setVoiceError('录音过程中出错，请重试')
      setVoicePhase('idle')
      cleanupRecorder()
    }

    recordStartRef.current = Date.now()
    setRecordSeconds(0)
    recorder.start(250)
    setVoicePhase('recording')

    timerRef.current = window.setInterval(() => {
      setRecordSeconds(Math.floor((Date.now() - recordStartRef.current) / 1000))
    }, 500)
  }, [cleanupRecorder, transcribe])

  /** 停止录音（触发 onstop → 上传识别） */
  const stopRecording = useCallback(() => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
    const recorder = mediaRecorderRef.current
    if (recorder && recorder.state !== 'inactive') {
      try { recorder.stop() } catch { /* ignore */ }
    } else {
      setVoicePhase('idle')
    }
    mediaRecorderRef.current = null
  }, [])

  // ================= 交互入口 =================

  const handleToggleVoice = () => {
    setVoiceError(null)
    if (voicePhase === 'recording') {
      // 用户点停止：两条引擎路径分别收尾
      if (recognitionRef.current) stopSpeechRecognition()
      else stopRecording()
      return
    }
    if (voicePhase !== 'idle') return // transcribing 中不响应

    if (!micSupported) {
      setVoiceError('当前浏览器不支持语音输入，请使用 Edge / Chrome')
      return
    }
    // 优先使用浏览器原生语音识别：Edge/Chrome 支持最好，识别结果实时上屏。
    // Chrome 在国内若无法连接谷歌识别服务会报 network 错误，提示换 Edge。
    // 不支持 Web Speech 的浏览器再退回 MediaRecorder 录音 + 后端 ASR。
    if (speechSupported) {
      startSpeechRecognition()
    } else if (recorderSupported) {
      void startRecording()
    } else {
      setVoiceError('当前浏览器不支持语音输入，请使用 Edge / Chrome')
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (voicePhase !== 'idle') return // 语音处理中不发送
      if (!disabled && !loading && value.trim()) onSend()
    }
  }

  const voiceBusy = voicePhase !== 'idle'
  const canSend = !disabled && !loading && !voiceBusy && value.trim().length > 0

  const voiceHint = voiceError
    ? voiceError
    : voicePhase === 'recording'
      ? recognitionRef.current
        ? '正在聆听…请说话，说完再点一次麦克风'
        : `正在录音 ${recordSeconds}s …再点一次麦克风结束并识别`
      : voicePhase === 'transcribing'
        ? '正在识别语音…'
        : placeholder

  return (
    <div className="relative flex items-end gap-2 rounded-lg border border-line bg-white p-2 shadow-soft transition-all duration-200 focus-within:border-primary focus-within:shadow-hover">
      {voiceError && (
        <div className="absolute -top-8 left-0 right-0 text-12 text-red-500 whitespace-normal max-w-full">
          {voiceError}
        </div>
      )}
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={voiceHint}
        rows={1}
        className={cn(
          'max-h-32 min-h-[44px] flex-1 resize-none bg-transparent px-2 py-2 text-15 text-ink outline-none placeholder:text-ink-sub',
          voiceBusy && 'placeholder:text-grade',
        )}
      />
      {/* 语音输入按钮：首选实时语音识别，兜底录音上传 */}
      {micSupported && (
        <motion.button
          type="button"
          onClick={handleToggleVoice}
          whileTap={{ scale: 0.95 }}
          disabled={voicePhase === 'transcribing'}
          aria-label={
            voicePhase === 'recording'
              ? '结束语音输入'
              : voicePhase === 'transcribing'
                ? '正在识别'
                : '语音输入'
          }
          title={
            voicePhase === 'recording'
              ? '结束语音输入'
              : voicePhase === 'transcribing'
                ? '正在识别…'
                : '语音输入'
          }
          className={cn(
            'flex h-11 w-11 shrink-0 items-center justify-center rounded-lg transition-colors duration-200',
            voicePhase === 'recording'
              ? 'bg-red-50 text-red-500 animate-pulse'
              : voicePhase === 'transcribing'
                ? 'bg-grade-soft text-grade cursor-wait'
                : 'bg-surface text-ink-sub hover:text-grade',
          )}
        >
          {voicePhase === 'recording' ? (
            <MicOff size={18} />
          ) : voicePhase === 'transcribing' ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <Mic size={18} />
          )}
        </motion.button>
      )}
      {loading && onStop ? (
        <motion.button
          type="button"
          onClick={onStop}
          whileTap={{ scale: 0.95 }}
          aria-label="停止生成"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-surface text-ink-sub transition-colors duration-200 hover:text-ink"
        >
          <Square size={18} />
        </motion.button>
      ) : (
        <motion.button
          type="button"
          onClick={onSend}
          disabled={!canSend}
          whileHover={canSend ? { scale: 1.03 } : undefined}
          whileTap={canSend ? { scale: 0.97 } : undefined}
          aria-label="发送"
          className={cn(
            'btn-base w-11 shrink-0 px-0 bg-primary text-white',
            !canSend && 'cursor-not-allowed opacity-50',
          )}
        >
          <Send size={18} />
        </motion.button>
      )}
    </div>
  )
}
