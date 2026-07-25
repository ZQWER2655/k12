/**
 * 登录 / 注册页（公开路由，独立全屏布局）
 * - 6:4 左右分栏：左侧学段主题渐变宣传区，右侧表单（登录 / 注册切换）
 * - 注册展示 4 个学段选择卡片（Sparkles/Rocket/Microscope/GraduationCap）
 * - 表单实时校验；支持 ?topic= 跳转传参至对话页
 * - 仅用设计令牌、lucide 线性图标、framer-motion 动画
 */
import React, { useState, useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Sparkles, User as UserIcon, Lock, UserPlus, LogIn, ArrowRight } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useGradeConfig } from '@/hooks/useGradeConfig'
import { GRADE_ICONS } from '@/hooks/useGradeConfig'
import type { GradeLevel, UserLoginInput, UserRegisterInput } from '@/types'
import Button from '@/components/Button'
import Input from '@/components/Input'
import { cn } from '@/lib/cn'

type Mode = 'login' | 'register'

interface FormErrors {
  username?: string
  password?: string
  confirm?: string
  nickname?: string
  grade?: string
}

export default function Login() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const topic = searchParams.get('topic') ?? ''
  const { login, register, error: authError, clearError } = useAuth()
  const { gradeList } = useGradeConfig()

  const [mode, setMode] = useState<Mode>('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [nickname, setNickname] = useState('')
  const [grade, setGrade] = useState<GradeLevel>('primary_low')
  const [submitting, setSubmitting] = useState(false)

  const errors = useMemo<FormErrors>(() => {
    const e: FormErrors = {}
    if (!username.trim()) e.username = '请输入用户名'
    else if (username.trim().length < 3) e.username = '用户名至少 3 个字符'
    if (!password) e.password = '请输入密码'
    else if (password.length < 6) e.password = '密码至少 6 位'
    if (mode === 'register') {
      if (confirm && confirm !== password) e.confirm = '两次密码不一致'
      if (!nickname.trim()) e.nickname = '请输入昵称'
    }
    return e
  }, [username, password, confirm, nickname, mode])

  const canSubmit = Object.keys(errors).length === 0 && !submitting

  const handleSubmit = async () => {
    if (!canSubmit) return
    setSubmitting(true)
    clearError()
    try {
      if (mode === 'login') {
        const payload: UserLoginInput = { username: username.trim(), password }
        await login(payload)
      } else {
        const payload: UserRegisterInput = {
          username: username.trim(),
          password,
          nickname: nickname.trim(),
          grade_level: grade,
        }
        await register(payload)
      }
      // 内部已跳转首页；若带话题参数则改跳对话页
      if (topic) navigate(`/chat?topic=${encodeURIComponent(topic)}`)
      else navigate('/dashboard')
    } catch {
      // 错误已由 auth context 暴露，无需额外处理
    } finally {
      setSubmitting(false)
    }
  }

  const switchMode = (next: Mode) => {
    clearError()
    setMode(next)
  }

  return (
    <div className="flex min-h-screen bg-surface">
      {/* 左侧宣传区（6/10，仅 lg 及以上展示） */}
      <div className="relative hidden w-3/5 overflow-hidden bg-gradient-to-br from-grade-soft via-white to-grade-soft lg:flex lg:flex-col lg:justify-between lg:p-section">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-grade-soft text-grade">
            <Sparkles size={24} />
          </span>
          <span className="text-24 font-semibold text-ink">K12 学伴</span>
        </div>
        <div className="max-w-md">
          <h1 className="text-24 font-semibold leading-snug text-ink">
            和 AI 一起，
            <br />
            探索人工智能的奇妙世界
          </h1>
          <p className="mt-4 text-15 leading-relaxed text-ink-sub">
            从绘本故事到编程实践，从闯关测验到算法动画，
            为每一个学段的你量身打造的学习旅程。
          </p>
          <div className="mt-8 grid grid-cols-2 gap-3">
            {gradeList.map((g) => {
              const Icon = GRADE_ICONS[g.key]
              return (
                <div
                  key={g.key}
                  className="flex items-center gap-2 rounded-lg border border-line bg-white/70 px-3 py-3"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-grade-soft text-grade">
                    <Icon size={18} />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-15 font-medium text-ink">{g.label}</div>
                    <div className="truncate text-13 text-ink-sub">{g.range}</div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
        <p className="text-13 text-ink-sub">AI 学习助手 · 让每个孩子都能轻松学 AI</p>
      </div>

      {/* 右侧表单区（4/10） */}
      <div className="flex w-full flex-col items-center justify-center px-6 py-12 lg:w-2/5">
        <div className="w-full max-w-sm">
          <div className="mb-6 flex items-center gap-2 lg:hidden">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-grade-soft text-grade">
              <Sparkles size={20} />
            </span>
            <span className="text-18 font-semibold text-ink">K12 学伴</span>
          </div>

          <div className="mb-6">
            <h2 className="text-24 font-semibold text-ink">
              {mode === 'login' ? '欢迎回来' : '创建账号'}
            </h2>
            <p className="mt-1 text-13 text-ink-sub">
              {mode === 'login' ? '登录以继续你的学习旅程' : '选择学段，开启 AI 学习之旅'}
            </p>
          </div>

          {/* 登录 / 注册 切换 */}
          <div className="mb-6 grid grid-cols-2 gap-1 rounded-lg bg-surface p-1">
            {(['login', 'register'] as Mode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => switchMode(m)}
                className={cn(
                  'relative h-10 rounded-lg text-15 font-medium transition-colors duration-200',
                  mode === m ? 'text-grade' : 'text-ink-sub hover:text-ink',
                )}
              >
                {mode === m && (
                  <motion.span
                    layoutId="login-mode-indicator"
                    className="absolute inset-0 rounded-lg bg-white shadow-soft"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                  />
                )}
                <span className="relative z-10">{m === 'login' ? '登录' : '注册'}</span>
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={mode}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col gap-4"
            >
              <Input
                label="用户名"
                placeholder="请输入用户名"
                leftIcon={<UserIcon size={16} />}
                value={username}
                error={errors.username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
              />
              <Input
                label="密码"
                type="password"
                placeholder="请输入密码"
                leftIcon={<Lock size={16} />}
                value={password}
                error={errors.password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />

              {mode === 'register' && (
                <>
                  <Input
                    label="确认密码"
                    type="password"
                    placeholder="再次输入密码"
                    leftIcon={<Lock size={16} />}
                    value={confirm}
                    error={errors.confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    autoComplete="new-password"
                  />
                  <Input
                    label="昵称"
                    placeholder="给你的学伴起个名字"
                    leftIcon={<UserIcon size={16} />}
                    value={nickname}
                    error={errors.nickname}
                    onChange={(e) => setNickname(e.target.value)}
                  />

                  <div>
                    <span className="mb-2 block text-13 font-medium text-ink">选择学段</span>
                    <div className="grid grid-cols-2 gap-2">
                      {gradeList.map((g) => {
                        const Icon = GRADE_ICONS[g.key]
                        const active = g.key === grade
                        return (
                          <motion.button
                            key={g.key}
                            type="button"
                            whileTap={{ scale: 0.97 }}
                            onClick={() => setGrade(g.key)}
                            className={cn(
                              'flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left transition-colors duration-200',
                              active ? 'border-primary bg-grade-soft' : 'border-line bg-white hover:border-primary',
                            )}
                          >
                            <span
                              className={cn(
                                'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                                active ? 'bg-primary text-white' : 'bg-grade-soft text-grade',
                              )}
                            >
                              <Icon size={16} />
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate text-15 font-medium text-ink">{g.label}</span>
                              <span className="block truncate text-13 text-ink-sub">{g.range}</span>
                            </span>
                          </motion.button>
                        )
                      })}
                    </div>
                  </div>
                </>
              )}

              {authError && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-13 text-red-500">{authError}</p>
              )}

              <Button
                fullWidth
                disabled={!canSubmit}
                leftIcon={mode === 'login' ? <LogIn size={16} /> : <UserPlus size={16} />}
                onClick={handleSubmit}
              >
                {submitting ? '处理中…' : mode === 'login' ? '登录' : '注册并进入'}
              </Button>
            </motion.div>
          </AnimatePresence>

          {topic && (
            <div className="mt-4 flex items-center gap-1.5 rounded-lg bg-grade-soft px-3 py-2 text-13 text-grade">
              <ArrowRight size={14} />
              <span className="truncate">登录后将前往话题：{topic}</span>
            </div>
          )}

          <p className="mt-6 text-center text-13 text-ink-sub">
            {mode === 'login' ? '还没有账号？' : '已有账号？'}
            <button
              type="button"
              onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
              className="ml-1 font-medium text-grade hover:underline"
            >
              {mode === 'login' ? '立即注册' : '去登录'}
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}
