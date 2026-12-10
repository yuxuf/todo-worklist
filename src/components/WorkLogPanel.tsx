import { useEffect, useMemo, useState } from 'react'
import { type Todo, type WorkLog } from '../types'

interface Props {
  logs: WorkLog[]
  todos: Todo[]
  loading: boolean
  onAdd: () => void
  onEdit: (log: WorkLog) => void
  onDelete: (log: WorkLog) => void
}

const ALL = 'all'
const PAGE_SIZES = [10, 20, 50]

function formatHours(hours: number) {
  return `${hours.toFixed(1).replace(/\.0$/, '')} h`
}

export default function WorkLogPanel({ logs, todos, loading, onAdd, onEdit, onDelete }: Props) {
  const [keyword, setKeyword] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [todoFilter, setTodoFilter] = useState(ALL)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0])

  const todoById = useMemo(() => new Map(todos.map((todo) => [todo.id, todo])), [todos])

  const visibleLogs = useMemo(() => {
    const keywordLower = keyword.trim().toLowerCase()
    return logs
      .filter((log) => {
        if (dateFrom && log.work_date < dateFrom) return false
        if (dateTo && log.work_date > dateTo) return false
        if (todoFilter !== ALL && log.todo_id !== todoFilter) return false
        if (!keywordLower) return true
        const task = log.todo_id ? todoById.get(log.todo_id) : undefined
        const haystack = `${log.content} ${task?.title ?? ''} ${task?.source ?? ''}`.toLowerCase()
        return haystack.includes(keywordLower)
      })
      .sort((a, b) => b.work_date.localeCompare(a.work_date) || b.created_at.localeCompare(a.created_at))
  }, [logs, keyword, dateFrom, dateTo, todoFilter, todoById])

  const totalHours = visibleLogs.reduce((sum, log) => sum + log.hours, 0)
  const totalPages = Math.max(1, Math.ceil(visibleLogs.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const pagedLogs = visibleLogs.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  useEffect(() => {
    if (page > totalPages) setPage(totalPages)
  }, [page, totalPages])

  return (
    <section className="panel">
      <div className="panel__head">
        <div>
          <h2>工作日志</h2>
          <p>共 {visibleLogs.length} 条记录，累计 {formatHours(totalHours)}</p>
        </div>
        <button className="btn btn--primary" onClick={onAdd}>
          ＋ 记录工作
        </button>
      </div>

      <div className="toolbar">
        <input
          className="control control--search"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value)
            setPage(1)
          }}
          placeholder="搜索日志内容 / 任务 / 来源"
          aria-label="搜索工作日志"
        />
        <input
          className="control"
          type="date"
          value={dateFrom}
          onChange={(e) => {
            setDateFrom(e.target.value)
            setPage(1)
          }}
          aria-label="开始日期"
          title="开始日期"
        />
        <input
          className="control"
          type="date"
          value={dateTo}
          onChange={(e) => {
            setDateTo(e.target.value)
            setPage(1)
          }}
          aria-label="结束日期"
          title="结束日期"
        />
        <select
          className="control"
          value={todoFilter}
          onChange={(e) => {
            setTodoFilter(e.target.value)
            setPage(1)
          }}
          aria-label="按关联任务筛选"
        >
          <option value={ALL}>全部任务</option>
          {todos.map((todo) => (
            <option key={todo.id} value={todo.id}>
              {todo.seq}. {todo.title}
            </option>
          ))}
        </select>
      </div>

      <div className="list">
        {loading && <p className="state">正在加载…</p>}

        {!loading && visibleLogs.length === 0 && (
          <div className="state state--empty">
            <p>{logs.length === 0 ? '还没有工作日志，点击「记录工作」开始登记。' : '没有符合筛选条件的日志。'}</p>
          </div>
        )}

        {!loading && visibleLogs.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th className="table__col-date">工作日期</th>
                <th className="table__col-hours">工时</th>
                <th>工作内容</th>
                <th className="table__col-task">关联任务</th>
                <th className="table__col-actions">操作</th>
              </tr>
            </thead>
            <tbody>
              {pagedLogs.map((log) => {
                const task = log.todo_id ? todoById.get(log.todo_id) : undefined
                return (
                  <tr key={log.id}>
                    <td data-label="工作日期">{log.work_date}</td>
                    <td data-label="工时" className="cell-hours">
                      {formatHours(log.hours)}
                    </td>
                    <td data-label="工作内容" className="cell-content">
                      {log.content}
                    </td>
                    <td data-label="关联任务">
                      {task ? (
                        <>
                          <div className="cell-title">{task.title}</div>
                          {task.source && <div className="cell-sub">{task.source}</div>}
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td data-label="操作" className="table__col-actions">
                      <button className="btn btn--ghost" onClick={() => onEdit(log)}>
                        编辑
                      </button>
                      <button className="btn btn--danger" onClick={() => onDelete(log)}>
                        删除
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {!loading && visibleLogs.length > 0 && (
        <div className="pagination">
          <span className="pagination__total">共 {visibleLogs.length} 条</span>
          <label className="pagination__size">
            每页
            <select
              className="control"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value))
                setPage(1)
              }}
              aria-label="每页显示条数"
            >
              {PAGE_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size} 条
                </option>
              ))}
            </select>
          </label>
          <div className="pagination__nav">
            <button
              className="btn"
              disabled={currentPage === 1}
              onClick={() => setPage(currentPage - 1)}
              aria-label="上一页"
            >
              上一页
            </button>
            <span className="pagination__page">
              第 {currentPage} / {totalPages} 页
            </span>
            <button
              className="btn"
              disabled={currentPage === totalPages}
              onClick={() => setPage(currentPage + 1)}
              aria-label="下一页"
            >
              下一页
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
