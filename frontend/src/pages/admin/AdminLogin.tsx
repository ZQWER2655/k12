/** 管理后台登录页（独立会话，与用户端互不干扰）。 */
import { FormEvent, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ShieldCheck, Loader2 } from 'lucide-react'
import Button from '../../components/Button'
import Input from '../../components/Input'
import { ADMIN_TOKEN_KEY, ADMIN_USER_KEY, adminAuthApi, extractError } from '../../api/admin'

export default function AdminLogin() {
  const navigate = useNavigate()
  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data } = await adminAuthApi.login(username.trim(), password)
      localStorage.setItem(ADMIN_TOKEN_KEY, data.access_token)
      localStorage.setItem(
        ADMIN_USER_KEY,
        JSON.stringify({ id: data.id, username: data.username, nickname: data.nickname, role: data.role, avatar: data.avatar }),
      )
      navigate('/admin', { replace: true })
    } catch (err) {
      setError(extractError(err, '登录失败'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4">
      <div className="w-full max-w-md rounded-lg bg-white p-8 shadow-soft">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-lg bg-primary/10">
            <ShieldCheck className="h-7 w-7 text-primary" />
          </div>
          <h1 className="text-24 font-bold text-ink">管理后台</h1>
          <p className="mt-1 text-13 text-ink-sub">K12 AI 学习伴侣 · 运营管理系统</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-13 font-medium text-ink">管理员账号</label>
            <Input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="请输入管理员账号" autoFocus />
          </div>
          <div>
            <label className="mb-1.5 block text-13 font-medium text-ink">密码</label>
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="请输入密码" />
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 px-3 py-2 text-13 text-red-600">{error}</div>
          )}

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" /> 登录中…
              </span>
            ) : (
              '登录'
            )}
          </Button>
        </form>

        <p className="mt-6 text-center text-13 text-ink-sub">仅限管理员访问，需 role=admin 账号</p>
      </div>
    </div>
  )
}
