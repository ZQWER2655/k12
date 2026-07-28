import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { User, UserLoginInput, UserProfileUpdateInput, UserRegisterInput } from '../types'
import { authApi } from '../api/auth'

interface AuthContextType {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null
  login: (data: UserLoginInput) => Promise<void>
  register: (data: UserRegisterInput) => Promise<void>
  updateProfile: (data: UserProfileUpdateInput) => Promise<void>
  logout: () => void
  clearError: () => void
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

interface AuthProviderProps {
  children: ReactNode
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    const token = localStorage.getItem('k12_ai_token')
    const storedUser = localStorage.getItem('k12_ai_user')

    if (token && storedUser) {
      try {
        setUser(JSON.parse(storedUser))
      } catch {
        localStorage.removeItem('k12_ai_token')
        localStorage.removeItem('k12_ai_user')
      }
    }
    // 异步拉取后端最新用户态（积分等可能已变化），覆盖本地缓存，保证横幅与排行榜一致
    if (token) {
      authApi
        .getCurrentUser()
        .then((u) => {
          localStorage.setItem('k12_ai_user', JSON.stringify(u))
          setUser(u)
        })
        .catch(() => {})
    }
    setIsLoading(false)
  }, [])

  const login = async (data: UserLoginInput): Promise<void> => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await authApi.login(data)
      localStorage.setItem('k12_ai_token', response.access_token)
      localStorage.setItem('k12_ai_user', JSON.stringify(response.user))
      setUser(response.user)
      navigate('/home')
    } catch (err: unknown) {
      const error = err as { response?: { data?: { detail?: string; message?: string } } }
      const message = error.response?.data?.detail || error.response?.data?.message || '登录失败，请检查用户名和密码'
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }

  const register = async (data: UserRegisterInput): Promise<void> => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await authApi.register(data)
      localStorage.setItem('k12_ai_token', response.access_token)
      localStorage.setItem('k12_ai_user', JSON.stringify(response.user))
      setUser(response.user)
      navigate('/home')
    } catch (err: unknown) {
      const error = err as { response?: { data?: { detail?: string; message?: string }; status?: number } }
      const status = error.response?.status
      const message = error.response?.data?.detail || error.response?.data?.message
      
      if (status === 409 && message?.includes('already')) {
        setError('该用户名已存在，请重新输入')
      } else if (status === 400) {
        setError(message || '注册信息不合法，请检查输入')
      } else {
        setError(message || '注册失败，请稍后重试')
      }
    } finally {
      setIsLoading(false)
    }
  }

  const updateProfile = async (data: UserProfileUpdateInput): Promise<void> => {
    const updatedUser = await authApi.updateProfile(data)
    localStorage.setItem('k12_ai_user', JSON.stringify(updatedUser))
    setUser(updatedUser)
  }

  // 重新从后端拉取最新用户态（积分等可能已变化），覆盖缓存
  const refreshUser = useCallback(async (): Promise<void> => {
    try {
      const u = await authApi.getCurrentUser()
      localStorage.setItem('k12_ai_user', JSON.stringify(u))
      setUser(u)
    } catch {
      // 拉取失败不影响现有会话
    }
  }, [])

  const logout = (): void => {
    authApi.logout()
    setUser(null)
  }

  const clearError = () => setError(null)

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        error,
        login,
        register,
        updateProfile,
        logout,
        clearError,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}