/** 日志中心：服务端错误日志检索 / 查看 / 清理。 */
import { useCallback, useEffect, useState } from 'react'
import {
  Search,
  Trash2,
  Eye,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertTriangle,
} from 'lucide-react'
import Button from '../../components/Button'
import Input from '../../components/Input'
import AdminModal from './AdminModal'
import { adminLogApi, extractError, type ErrorLog } from '../../api/admin'

export default function LogCenter() {
  const [rows, setRows] = useState<ErrorLog[]>([])
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const [qInput, setQInput] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [detail, setDetail] = useState<ErrorLog | null>(null)
  const [stats, setStats] = useState<{ total: number; today: number }>({ total: 0, today: 0 })

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await adminLogApi.list({ q: q || undefined, page, page_size: 20 })
      setRows(data.items)
      setTotal(data.total)
      setPages(data.pages || 1)
    } catch (err) {
      setError(extractError(err, '加载失败'))
    } finally {
      setLoading(false)
    }
  }, [q, page])

  const loadStats = useCallback(async () => {
    try {
      const { data } = await adminLogApi.stats()
      setStats(data)
    } catch {
      /* ignore */
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])
  useEffect(() => {
    loadStats()
  }, [loadStats, total])

  const handleDelete = async (id: number) => {
    if (!window.confirm('确认删除该条日志？')) return
    try {
      await adminLogApi.remove(id)
      load()
    } catch (err) {
      setError(extractError(err, '删除失败'))
    }
  }

  const handleClear = async () => {
    if (!window.confirm('确认清空全部日志？此操作不可恢复。')) return
    try {
      await adminLogApi.clear()
      setPage(1)
      load()
    } catch (err) {
      setError(extractError(err, '清空失败'))
    }
  }

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-24 font-bold text-ink">日志中心</h1>
          <p className="mt-1 text-14 text-ink-sub">
            累计 {stats.total} 条 · 今日 {stats.today} 条
          </p>
        </div>
        <Button variant="secondary" onClick={handleClear}>
          <span className="flex items-center gap-1.5">
            <Trash2 className="h-4 w-4" /> 清空日志
          </span>
        </Button>
      </div>

      <div className="mb-4 flex items-center gap-2">
        <div className="relative w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-sub" />
          <Input
            value={qInput}
            onChange={(e) => setQInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setQ(qInput)
                setPage(1)
              }
            }}
            placeholder="按路径 / 异常类型 / 摘要 搜索，回车确认"
            className="pl-9"
          />
        </div>
        <Button
          variant="secondary"
          onClick={() => {
            setQ(qInput)
            setPage(1)
          }}
        >
          搜索
        </Button>
      </div>

      {error && <div className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-13 text-red-600">{error}</div>}

      <div className="overflow-hidden rounded-lg bg-white shadow-soft">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-14">
            <thead>
              <tr className="border-b border-line bg-surface/60 text-13 text-ink-sub">
                <th className="px-4 py-3 font-medium">时间</th>
                <th className="px-4 py-3 font-medium">方法</th>
                <th className="px-4 py-3 font-medium">路径</th>
                <th className="px-4 py-3 font-medium">异常类型</th>
                <th className="px-4 py-3 font-medium">摘要</th>
                <th className="px-4 py-3 text-right font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-16 text-center">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-16 text-center text-ink-sub">
                    <AlertTriangle className="mx-auto mb-2 h-6 w-6 text-ink-sub/50" />
                    暂无错误日志
                  </td>
                </tr>
              ) : (
                rows.map((log) => (
                  <tr key={log.id} className="border-b border-line/60 last:border-0 hover:bg-surface/40">
                    <td className="whitespace-nowrap px-4 py-3 text-ink">
                      {log.created_at ? log.created_at.replace('T', ' ').slice(0, 19) : '—'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink">{log.method || '—'}</td>
                    <td className="max-w-[220px] truncate px-4 py-3 text-ink" title={log.path || ''}>
                      {log.path || '—'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="rounded-md bg-red-50 px-2 py-0.5 text-13 text-red-600">
                        {log.error_type || '—'}
                      </span>
                    </td>
                    <td className="max-w-[280px] truncate px-4 py-3 text-ink-sub" title={log.summary || ''}>
                      {log.summary || '—'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => setDetail(log)}
                          className="rounded-md p-1.5 text-ink-sub transition-colors hover:bg-surface hover:text-primary"
                          title="详情"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(log.id)}
                          className="rounded-md p-1.5 text-ink-sub transition-colors hover:bg-red-50 hover:text-red-600"
                          title="删除"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-line px-4 py-3 text-13 text-ink-sub">
          <span>
            第 {page} / {pages} 页 · 共 {total} 条
          </span>
          <div className="flex items-center gap-1">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-md p-1.5 hover:bg-surface disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              disabled={page >= pages}
              onClick={() => setPage((p) => Math.min(pages, p + 1))}
              className="rounded-md p-1.5 hover:bg-surface disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <AdminModal open={!!detail} title="错误日志详情" onClose={() => setDetail(null)} width="max-w-3xl">
        {detail && (
          <div className="space-y-3 text-14">
            <Row label="时间" value={detail.created_at?.replace('T', ' ').slice(0, 19)} />
            <Row label="用户" value={detail.username || (detail.user_id ? `#${detail.user_id}` : '匿名')} />
            <Row label="请求" value={`${detail.method || ''} ${detail.path || ''}`} />
            <Row label="状态码" value={String(detail.status_code ?? '')} />
            <Row label="异常类型" value={detail.error_type || ''} />
            <Row label="摘要" value={detail.summary || ''} />
            <div>
              <div className="mb-1 text-13 text-ink-sub">堆栈</div>
              <pre className="max-h-80 overflow-auto whitespace-pre-wrap rounded-lg bg-surface p-3 text-13 text-ink">
                {detail.traceback || '—'}
              </pre>
            </div>
          </div>
        )}
      </AdminModal>
    </div>
  )
}

function Row({ label, value }: { label: string; value?: string }) {
  return (
    <div className="flex gap-3">
      <div className="w-24 shrink-0 text-13 text-ink-sub">{label}</div>
      <div className="flex-1 break-all text-ink">{value || '—'}</div>
    </div>
  )
}
