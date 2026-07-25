/**
 * 通用资源管理页：表格（分页/搜索/排序）+ 新建/编辑/详情/删除。
 *
 * 表单字段由后端 schema 驱动（可编辑列自动渲染），config.ts 仅做标签与控件美化，
 * 因此不会因个别字段遗漏而报错。
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  Loader2,
  Upload,
} from 'lucide-react'
import Button from '../../components/Button'
import Input from '../../components/Input'
import AdminModal from './AdminModal'
import { cn } from '../../lib/cn'
import {
  adminResourceApi,
  adminUploadApi,
  extractError,
  type ResourceSchema,
  type SchemaField,
} from '../../api/admin'
import { getModule, type FieldConfig, type Widget } from './config'

const LONG_TEXT_KEYS = new Set([
  'content', 'description', 'explanation', 'solution', 'starter_code',
  'notes', 'question_content', 'user_answer', 'correct_answer', 'desc',
  'text', 'scene_description',
])

function inferWidget(field: SchemaField, cfg?: FieldConfig): Widget {
  if (cfg?.widget) return cfg.widget
  if (field.type === 'bool') return 'checkbox'
  if (field.type === 'int' || field.type === 'float') return 'number'
  if (LONG_TEXT_KEYS.has(field.name)) return 'textarea'
  return 'text'
}

function formatCell(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'boolean') return value ? '是' : '否'
  if (typeof value === 'object') {
    const s = JSON.stringify(value)
    return s.length > 40 ? s.slice(0, 40) + '…' : s
  }
  const s = String(value)
  if ((/T\d{2}:\d{2}/.test(s)) && !Number.isNaN(Date.parse(s))) {
    return s.replace('T', ' ').slice(0, 19)
  }
  return s.length > 60 ? s.slice(0, 60) + '…' : s
}

type Row = Record<string, unknown>

export default function ResourcePage() {
  const { resource = '' } = useParams()
  const mod = getModule(resource)

  const [schema, setSchema] = useState<ResourceSchema | null>(null)
  const [rows, setRows] = useState<Row[]>([])
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)
  const [page, setPage] = useState(1)
  const [pageSize] = useState(20)
  const [q, setQ] = useState('')
  const [qInput, setQInput] = useState('')
  const [sort, setSort] = useState<string | undefined>(undefined)
  const [order, setOrder] = useState<'asc' | 'desc'>('desc')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // 弹窗
  const [editorOpen, setEditorOpen] = useState(false)
  const [editorMode, setEditorMode] = useState<'create' | 'edit'>('create')
  const [form, setForm] = useState<Row>({})
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [detail, setDetail] = useState<Row | null>(null)

  const pk = schema?.primary_key || 'id'

  const editableFields = useMemo(
    () => (schema?.fields || []).filter((f) => !f.readonly),
    [schema],
  )

  const columns = useMemo(() => {
    if (!schema) return []
    if (mod?.columns?.length) return mod.columns.filter((c) => schema.fields.some((f) => f.name === c))
    const names = schema.fields.map((f) => f.name)
    const rest = names.filter((n) => n !== pk && n !== 'created_at').slice(0, 5)
    return [pk, ...rest, ...(names.includes('created_at') ? ['created_at'] : [])]
  }, [schema, mod, pk])

  const labelOf = useCallback(
    (name: string) => mod?.fields?.[name]?.label || name,
    [mod],
  )

  const loadSchema = useCallback(async () => {
    const { data } = await adminResourceApi.schema(resource)
    setSchema(data)
  }, [resource])

  const loadList = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await adminResourceApi.list(resource, {
        q: q || undefined,
        page,
        page_size: pageSize,
        sort,
        order,
      })
      setRows(data.items)
      setTotal(data.total)
      setPages(data.pages || 1)
    } catch (err) {
      setError(extractError(err, '加载失败'))
    } finally {
      setLoading(false)
    }
  }, [resource, q, page, pageSize, sort, order])

  // 切换资源时重置
  useEffect(() => {
    setSchema(null)
    setPage(1)
    setQ('')
    setQInput('')
    setSort(undefined)
    setOrder('desc')
    loadSchema().catch((err) => setError(extractError(err, '加载结构失败')))
  }, [resource, loadSchema])

  useEffect(() => {
    if (schema) loadList()
  }, [schema, loadList])

  const toggleSort = (name: string) => {
    if (sort === name) {
      setOrder((o) => (o === 'desc' ? 'asc' : 'desc'))
    } else {
      setSort(name)
      setOrder('asc')
    }
    setPage(1)
  }

  const openCreate = () => {
    const init: Row = {}
    editableFields.forEach((f) => {
      init[f.name] = inferWidget(f, mod?.fields?.[f.name]) === 'checkbox' ? false : ''
    })
    setForm(init)
    setEditorMode('create')
    setFormError('')
    setEditorOpen(true)
  }

  const openEdit = async (row: Row) => {
    try {
      const { data } = await adminResourceApi.get(resource, row[pk] as string)
      const init: Row = {}
      editableFields.forEach((f) => {
        const cfg = mod?.fields?.[f.name]
        const w = inferWidget(f, cfg)
        const val = data[f.name]
        if (w === 'json') init[f.name] = val != null ? JSON.stringify(val, null, 2) : ''
        else if (w === 'checkbox') init[f.name] = Boolean(val)
        else init[f.name] = val ?? ''
      })
      setForm(init)
      setEditorMode('edit')
      setForm((prev) => ({ ...prev, [pk]: data[pk] }))
      setFormError('')
      setEditorOpen(true)
    } catch (err) {
      setError(extractError(err, '获取详情失败'))
    }
  }

  const buildPayload = (): Row | null => {
    const payload: Row = {}
    for (const f of editableFields) {
      const cfg = mod?.fields?.[f.name]
      const w = inferWidget(f, cfg)
      const raw = form[f.name]
      if (w === 'password') {
        if (raw) payload[f.name] = raw
        continue
      }
      if (w === 'checkbox') {
        payload[f.name] = Boolean(raw)
        continue
      }
      if (w === 'number') {
        payload[f.name] = raw === '' || raw === null ? null : Number(raw)
        continue
      }
      if (w === 'json') {
        if (raw === '' || raw === null || raw === undefined) {
          payload[f.name] = null
        } else {
          try {
            payload[f.name] = JSON.parse(String(raw))
          } catch {
            setFormError(`字段「${labelOf(f.name)}」不是合法 JSON`)
            return null
          }
        }
        continue
      }
      payload[f.name] = raw === '' ? null : raw
    }
    return payload
  }

  const handleSave = async () => {
    const payload = buildPayload()
    if (!payload) return
    setSaving(true)
    setFormError('')
    try {
      if (editorMode === 'create') {
        await adminResourceApi.create(resource, payload)
      } else {
        await adminResourceApi.update(resource, form[pk] as string, payload)
      }
      setEditorOpen(false)
      loadList()
    } catch (err) {
      setFormError(extractError(err, '保存失败'))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (row: Row) => {
    if (!window.confirm(`确认删除该记录（${pk}=${row[pk]}）？此操作不可恢复。`)) return
    try {
      await adminResourceApi.remove(resource, row[pk] as string)
      loadList()
    } catch (err) {
      setError(extractError(err, '删除失败'))
    }
  }

  if (!mod) {
    return <div className="rounded-lg bg-white p-6 text-14 text-ink-sub shadow-soft">未知资源：{resource}</div>
  }

  return (
    <div>
      {/* 头部 */}
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-24 font-bold text-ink">{mod.label}</h1>
          <p className="mt-1 text-14 text-ink-sub">共 {total} 条记录</p>
        </div>
        <Button onClick={openCreate}>
          <span className="flex items-center gap-1.5">
            <Plus className="h-4 w-4" /> 新建
          </span>
        </Button>
      </div>

      {/* 搜索 */}
      <div className="mb-4 flex items-center gap-2">
        <div className="relative w-72">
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
            placeholder="输入关键字后回车搜索"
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
        {q && (
          <Button
            variant="ghost"
            onClick={() => {
              setQ('')
              setQInput('')
              setPage(1)
            }}
          >
            清除
          </Button>
        )}
      </div>

      {error && <div className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-13 text-red-600">{error}</div>}

      {/* 表格 */}
      <div className="overflow-hidden rounded-lg bg-white shadow-soft">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-14">
            <thead>
              <tr className="border-b border-line bg-surface/60 text-13 text-ink-sub">
                {columns.map((c) => (
                  <th key={c} className="whitespace-nowrap px-4 py-3 font-medium">
                    <button
                      className="flex items-center gap-1 hover:text-ink"
                      onClick={() => toggleSort(c)}
                    >
                      {labelOf(c)}
                      <ArrowUpDown className={cn('h-3 w-3', sort === c ? 'text-primary' : 'text-ink-sub/50')} />
                    </button>
                  </th>
                ))}
                <th className="whitespace-nowrap px-4 py-3 text-right font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={columns.length + 1} className="px-4 py-16 text-center">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length + 1} className="px-4 py-16 text-center text-ink-sub">
                    暂无数据
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={String(row[pk])} className="border-b border-line/60 last:border-0 hover:bg-surface/40">
                    {columns.map((c) => (
                      <td key={c} className="whitespace-nowrap px-4 py-3 text-ink">
                        {formatCell(row[c])}
                      </td>
                    ))}
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => setDetail(row)}
                          className="rounded-md p-1.5 text-ink-sub transition-colors hover:bg-surface hover:text-primary"
                          title="详情"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => openEdit(row)}
                          className="rounded-md p-1.5 text-ink-sub transition-colors hover:bg-surface hover:text-primary"
                          title="编辑"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(row)}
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

        {/* 分页 */}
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

      {/* 编辑/新建弹窗 */}
      <AdminModal
        open={editorOpen}
        title={`${editorMode === 'create' ? '新建' : '编辑'}${mod.label}`}
        onClose={() => setEditorOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditorOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? '保存中…' : '保存'}
            </Button>
          </>
        }
      >
        {formError && <div className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-13 text-red-600">{formError}</div>}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {editableFields.map((f) => {
            const cfg = mod.fields?.[f.name]
            const w = inferWidget(f, cfg)
            const full = w === 'textarea' || w === 'json'
            return (
              <div key={f.name} className={full ? 'md:col-span-2' : ''}>
                <label className="mb-1.5 block text-13 font-medium text-ink">
                  {labelOf(f.name)}
                  {!f.nullable && <span className="ml-1 text-red-500">*</span>}
                </label>
                <FieldInput
                  widget={w}
                  value={form[f.name]}
                  options={cfg?.options}
                  onChange={(v) => setForm((prev) => ({ ...prev, [f.name]: v }))}
                />
                {cfg?.help && <p className="mt-1 text-13 text-ink-sub">{cfg.help}</p>}
              </div>
            )
          })}
        </div>
      </AdminModal>

      {/* 详情弹窗 */}
      <AdminModal open={!!detail} title={`${mod.label}详情`} onClose={() => setDetail(null)}>
        {detail && (
          <div className="space-y-2">
            {Object.entries(detail).map(([k, v]) => (
              <div key={k} className="flex gap-3 border-b border-line/60 py-2 last:border-0">
                <div className="w-40 shrink-0 text-13 text-ink-sub">{labelOf(k)}</div>
                <div className="flex-1 break-all text-14 text-ink">
                  {typeof v === 'object' && v !== null ? (
                    <pre className="whitespace-pre-wrap rounded-md bg-surface p-2 text-13">
                      {JSON.stringify(v, null, 2)}
                    </pre>
                  ) : (
                    formatCell(v)
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </AdminModal>
    </div>
  )
}

// —— 单个字段输入 ——
function FieldInput({
  widget,
  value,
  options,
  onChange,
}: {
  widget: Widget
  value: unknown
  options?: { value: string; label: string }[]
  onChange: (v: unknown) => void
}) {
  const [uploading, setUploading] = useState(false)
  const strVal = value === null || value === undefined ? '' : String(value)

  if (widget === 'checkbox') {
    return (
      <label className="flex items-center gap-2 text-14 text-ink">
        <input
          type="checkbox"
          checked={Boolean(value)}
          onChange={(e) => onChange(e.target.checked)}
          className="h-4 w-4 rounded border-line text-primary focus:ring-primary"
        />
        {value ? '是' : '否'}
      </label>
    )
  }

  if (widget === 'select') {
    return (
      <select
        value={strVal}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-line bg-white px-3 py-2 text-14 text-ink outline-none focus:border-primary"
      >
        <option value="">请选择</option>
        {options?.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    )
  }

  if (widget === 'textarea' || widget === 'json') {
    return (
      <textarea
        value={strVal}
        onChange={(e) => onChange(e.target.value)}
        rows={widget === 'json' ? 5 : 3}
        placeholder={widget === 'json' ? '合法 JSON，如 {"a":1} 或 ["x"]' : ''}
        className="w-full rounded-lg border border-line bg-white px-3 py-2 font-mono text-13 text-ink outline-none focus:border-primary"
      />
    )
  }

  if (widget === 'number') {
    return (
      <input
        type="number"
        value={strVal}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-line bg-white px-3 py-2 text-14 text-ink outline-none focus:border-primary"
      />
    )
  }

  if (widget === 'password') {
    return (
      <input
        type="password"
        value={strVal}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-line bg-white px-3 py-2 text-14 text-ink outline-none focus:border-primary"
      />
    )
  }

  if (widget === 'image' || widget === 'audio') {
    const doUpload = async (file: File) => {
      setUploading(true)
      try {
        const { data } = await adminUploadApi.upload(file)
        onChange(data.url)
      } catch (err) {
        alert(extractError(err, '上传失败'))
      } finally {
        setUploading(false)
      }
    }
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={strVal}
            onChange={(e) => onChange(e.target.value)}
            placeholder="文件 URL，或点击右侧上传"
            className="flex-1 rounded-lg border border-line bg-white px-3 py-2 text-14 text-ink outline-none focus:border-primary"
          />
          <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-13 text-ink-sub transition-colors hover:border-primary hover:text-primary">
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            上传
            <input
              type="file"
              accept={widget === 'image' ? 'image/*' : 'audio/*'}
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) doUpload(f)
              }}
            />
          </label>
        </div>
        {widget === 'image' && strVal && (
          <img src={strVal} alt="预览" className="h-24 rounded-lg border border-line object-cover" />
        )}
        {widget === 'audio' && strVal && <audio src={strVal} controls className="w-full" />}
      </div>
    )
  }

  return (
    <input
      type="text"
      value={strVal}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-lg border border-line bg-white px-3 py-2 text-14 text-ink outline-none focus:border-primary"
    />
  )
}
