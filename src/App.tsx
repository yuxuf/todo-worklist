import { useCallback, useEffect, useMemo, useState } from 'react'
import { isSupabaseConfigured, supabase } from './supabase'
import {
  STATUS_LABEL,
  statusOf,
  todayISO,
  type Status,
  type Todo,
  type TodoDraft,
} from './types'
import TodoForm from './components/TodoForm'

type SortKey = 'seq' | 'date' | 'progress' | 'updated'
type StatusFilter = 'all' | Status

const ALL = 'all'

export default function App() {
  const [todos, setTodos] = useState<Todo[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Todo | null>(null)
  const [saving, setSaving] = useState(false)

  const [keyword, setKeyword] = useState('')
  const [sourceFilter, setSourceFilter] = useState<string>(ALL)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(ALL)
  const [sortKey, setSortKey] = useState<SortKey>('seq')

  const loadTodos = useCallback(async () => {
    const client = supabase
    if (!client) {
      setLoading(false)
      return
    }
    setLoading(true)
    const { data, error: queryError } = await client.from('todos').select('*').order('seq', { ascending: true })
    if (queryError) {
      setError(`读取数据失败：${queryError.message}`)
    } else {
      setTodos((data as Todo[]) ?? [])
      setError(null)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    void loadTodos()
  }, [loadTodos])

  /** 删除后把序号重排为连续的 1..n */
  const renumber = useCallback(async () => {
    const client = supabase
    if (!client) return
    const { data, error: queryError } = await client.from('todos').select('id, seq').order('seq', { ascending: true })
    if (queryError || !data) return
    const rows = data as { id: string; seq: number }[]
    const updates = rows
      .map((row, index) => ({ id: row.id, seq: index + 1 }))
      .filter((update, index) => update.seq !== rows[index].seq)
    if (updates.length === 0) return
    await Promise.all(
      updates.map((update) => client.from('todos').update({ seq: update.seq }).eq('id', update.id)),
    )
  }, [])

  const handleSubmit = async (draft: TodoDraft) => {
    const client = supabase
    if (!client) return
    setSaving(true)
    setError(null)
    const payload = {
      title: draft.title,
      content: draft.content || null,
      due_date: draft.due_date || null,
      progress: draft.progress,
      source: draft.source || null,
    }
    const nextSeq = todos.reduce((max, todo) => Math.max(max, todo.seq), 0) + 1
    const result = editing
      ? await client.from('todos').update(payload).eq('id', editing.id)
      : await client.from('todos').insert({ ...payload, seq: nextSeq })
    if (result.error) {
      setError(`${editing ? '更新' : '新增'}失败：${result.error.message}`)
    } else {
      setFormOpen(false)
      setEditing(null)
      setNotice(editing ? '已更新任务' : '已新增任务')
      await loadTodos()
    }
    setSaving(false)
  }

  const handleDelete = async (todo: Todo) => {
    if (!supabase) return
    if (!window.confirm(`确认删除「${todo.title}」吗？删除后不可恢复。`)) return
    const { error: deleteError } = await supabase.from('todos').delete().eq('id', todo.id)
    if (deleteError) {
      setError(`删除失败：${deleteError.message}`)
      return
    }
    setNotice('已删除任务')
    await renumber()
    await loadTodos()
  }

  const sources = useMemo(() => {
    const set = new Set<string>()
    todos.forEach((todo) => {
      if (todo.source) set.add(todo.source)
    })
    return Array.from(set).sort()
  }, [todos])

  const stats = useMemo(() => {
    const today = todayISO()
    return {
      total: todos.length,
      doing: todos.filter((todo) => statusOf(todo.progress) === 'doing').length,
      done: todos.filter((todo) => statusOf(todo.progress) === 'done').length,
      overdue: todos.filter(
        (todo) => todo.due_date && todo.due_date < today && todo.progress < 100,
      ).length,
    }
  }, [todos])

  const visibleTodos = useMemo(() => {
    const keywordLower = keyword.trim().toLowerCase()
    const filtered = todos.filter((todo) => {
      if (sourceFilter !== ALL && (todo.source ?? '') !== sourceFilter) return false
      if (statusFilter !== ALL && statusOf(todo.progress) !== statusFilter) return false
      if (keywordLower) {
        const haystack = `${todo.title} ${todo.content ?? ''} ${todo.source ?? ''}`.toLowerCase()
        if (!haystack.includes(keywordLower)) return false
      }
      return true
    })

    const sorted = [...filtered]
    sorted.sort((a, b) => {
      switch (sortKey) {
        case 'date':
          return (a.due_date ?? '9999-12-31').localeCompare(b.due_date ?? '9999-12-31')
        case 'progress':
          return a.progress - b.progress
        case 'updated':
          return b.updated_at.localeCompare(a.updated_at)
        default:
          return a.seq - b.seq
      }
    })
    return sorted
  }, [todos, keyword, sourceFilter, statusFilter, sortKey])

  const today = todayISO()

  if (!isSupabaseConfigured) {
    return (
      <div className="page">
        <div className="setup">
          <h1>待办工作清单</h1>
          <p className="setup__lead">还没有连接数据库，请先完成以下配置：</p>
          <ol className="setup__steps">
            <li>
              在 <b>supabase/schema.sql</b> 中建表（Supabase 控制台 → SQL Editor → 新建查询 → 粘贴执行）。
            </li>
            <li>
              复制项目根目录下的 <code>.env.example</code> 为 <code>.env</code>，填入 Supabase 的 Project URL 和
              anon public key。
            </li>
            <li>
              重新启动 <code>npm run dev</code>（部署到 Vercel 时在环境变量中配置同名变量）。
            </li>
          </ol>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <header className="hero">
        <div className="hero__text">
          <h1>待办工作清单</h1>
          <p>说明：进度为完成百分比，可按实际推进情况更新；来源登记任务提出方或系统。</p>
        </div>
        <button
          className="btn btn--primary btn--lg"
          onClick={() => {
            setEditing(null)
            setFormOpen(true)
          }}
        >
          ＋ 新增任务
        </button>
      </header>

      <section className="toolbar">
        <input
          className="control control--search"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="搜索标题 / 内容 / 来源"
          aria-label="搜索"
        />
        <select
          className="control"
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          aria-label="按来源筛选"
        >
          <option value={ALL}>全部来源</option>
          {sources.map((source) => (
            <option key={source} value={source}>
              {source}
            </option>
          ))}
        </select>
        <select
          className="control"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
          aria-label="按状态筛选"
        >
          <option value={ALL}>全部状态</option>
          <option value="notstarted">{STATUS_LABEL.notstarted}</option>
          <option value="doing">{STATUS_LABEL.doing}</option>
          <option value="done">{STATUS_LABEL.done}</option>
        </select>
        <select
          className="control"
          value={sortKey}
          onChange={(e) => setSortKey(e.target.value as SortKey)}
          aria-label="排序方式"
        >
          <option value="seq">按序号排序</option>
          <option value="date">按日期排序</option>
          <option value="progress">按进度排序</option>
          <option value="updated">按更新时间排序</option>
        </select>
      </section>

      <section className="stats">
        <span className="stat">
          共 <b>{stats.total}</b> 项
        </span>
        <span className="stat stat--doing">
          进行中 <b>{stats.doing}</b>
        </span>
        <span className="stat stat--done">
          已完成 <b>{stats.done}</b>
        </span>
        <span className="stat stat--overdue">
          逾期 <b>{stats.overdue}</b>
        </span>
      </section>

      {error && (
        <div className="banner banner--error">
          <span>{error}</span>
          <button className="btn btn--ghost" onClick={() => void loadTodos()}>
            重试
          </button>
        </div>
      )}

      {notice && (
        <div className="banner banner--ok" onClick={() => setNotice(null)}>
          {notice}
        </div>
      )}

      <section className="list">
        {loading && <p className="state">正在加载…</p>}

        {!loading && visibleTodos.length === 0 && (
          <div className="state state--empty">
            <p>{todos.length === 0 ? '还没有任务，点击右上角「新增任务」开始安排。' : '没有符合筛选条件的任务。'}</p>
          </div>
        )}

        {!loading && visibleTodos.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th className="table__col-seq">序号</th>
                <th>标题</th>
                <th>内容</th>
                <th className="table__col-date">日期</th>
                <th className="table__col-progress">进度</th>
                <th className="table__col-source">来源</th>
                <th className="table__col-actions">操作</th>
              </tr>
            </thead>
            <tbody>
              {visibleTodos.map((todo) => {
                const overdue = Boolean(todo.due_date && todo.due_date < today && todo.progress < 100)
                const dueToday = todo.due_date === today && todo.progress < 100
                const level = todo.progress >= 100 ? 'done' : todo.progress > 0 ? 'doing' : 'none'
                return (
                  <tr key={todo.id}>
                    <td data-label="序号" className="table__cell-seq">
                      {todo.seq}
                    </td>
                    <td data-label="标题">
                      <div className="cell-title">{todo.title}</div>
                      <div className="cell-tags">
                        <span className={`badge badge--${level}`}>{STATUS_LABEL[statusOf(todo.progress)]}</span>
                        {overdue && <span className="badge badge--overdue">逾期</span>}
                        {dueToday && <span className="badge badge--today">今日到期</span>}
                      </div>
                    </td>
                    <td data-label="内容" className="cell-content">
                      {todo.content || '—'}
                    </td>
                    <td data-label="日期">{todo.due_date || '—'}</td>
                    <td data-label="进度">
                      <div className="progress-cell">
                        <div className="progress">
                          <div className={`progress__bar progress__bar--${level}`} style={{ width: `${todo.progress}%` }} />
                        </div>
                        <span className="progress__text">{todo.progress}%</span>
                      </div>
                    </td>
                    <td data-label="来源">{todo.source || '—'}</td>
                    <td data-label="操作" className="table__col-actions">
                      <button
                        className="btn btn--ghost"
                        onClick={() => {
                          setEditing(todo)
                          setFormOpen(true)
                        }}
                      >
                        编辑
                      </button>
                      <button className="btn btn--danger" onClick={() => void handleDelete(todo)}>
                        删除
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </section>

      {formOpen && (
        <TodoForm
          todo={editing}
          sources={sources}
          saving={saving}
          onCancel={() => {
            setFormOpen(false)
            setEditing(null)
          }}
          onSubmit={(draft) => void handleSubmit(draft)}
        />
      )}
    </div>
  )
}
