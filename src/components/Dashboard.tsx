import { useMemo } from 'react'
import { STATUS_LABEL, statusOf, todayISO, type Status, type Todo, type WorkLog } from '../types'

interface Props {
  todos: Todo[]
  logs: WorkLog[]
  onViewLogs: () => void
}

function shiftDays(iso: string, days: number) {
  const date = new Date(`${iso}T12:00:00`)
  date.setDate(date.getDate() + days)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function weekStart(iso: string) {
  const date = new Date(`${iso}T12:00:00`)
  const mondayOffset = (date.getDay() + 6) % 7
  return shiftDays(iso, -mondayOffset)
}

function sumHours(logs: WorkLog[], predicate: (log: WorkLog) => boolean = () => true) {
  return logs.reduce((sum, log) => sum + (predicate(log) ? log.hours : 0), 0)
}

function formatHours(hours: number) {
  return hours.toFixed(1).replace(/\.0$/, '')
}

const STATUS_ORDER: Status[] = ['notstarted', 'doing', 'done']

export default function Dashboard({ todos, logs, onViewLogs }: Props) {
  const today = todayISO()
  const monday = weekStart(today)
  const monthPrefix = today.slice(0, 7)

  const summary = useMemo(
    () => ({
      today: sumHours(logs, (log) => log.work_date === today),
      week: sumHours(logs, (log) => log.work_date >= monday && log.work_date <= today),
      month: sumHours(logs, (log) => log.work_date.startsWith(monthPrefix)),
      total: sumHours(logs),
      count: logs.length,
      days: new Set(logs.map((log) => log.work_date)).size,
    }),
    [logs, today, monday, monthPrefix],
  )

  const trend = useMemo(() => {
    const days = Array.from({ length: 14 }, (_, index) => {
      const date = shiftDays(today, index - 13)
      return { date, hours: sumHours(logs, (log) => log.work_date === date) }
    })
    const max = Math.max(...days.map((day) => day.hours), 1)
    return { days, max }
  }, [logs, today])

  const statusStats = useMemo(() => {
    const counts: Record<Status, number> = { notstarted: 0, doing: 0, done: 0 }
    todos.forEach((todo) => {
      counts[statusOf(todo.progress)] += 1
    })
    return STATUS_ORDER.map((status) => ({ status, count: counts[status] }))
  }, [todos])

  const sourceStats = useMemo(() => {
    const todoById = new Map(todos.map((todo) => [todo.id, todo]))
    const hoursBySource = new Map<string, number>()
    logs.forEach((log) => {
      const source = (log.todo_id ? todoById.get(log.todo_id)?.source : null) || '未关联来源'
      hoursBySource.set(source, (hoursBySource.get(source) ?? 0) + log.hours)
    })
    return Array.from(hoursBySource, ([source, hours]) => ({ source, hours }))
      .sort((a, b) => b.hours - a.hours)
      .slice(0, 6)
  }, [logs, todos])

  const recentLogs = useMemo(
    () =>
      [...logs]
        .sort((a, b) => b.work_date.localeCompare(a.work_date) || b.created_at.localeCompare(a.created_at))
        .slice(0, 5),
    [logs],
  )

  const todoById = useMemo(() => new Map(todos.map((todo) => [todo.id, todo])), [todos])

  return (
    <section className="dashboard">
      <div className="panel__head">
        <div>
          <h2>统计看板</h2>
          <p>任务状态与工作投入一目了然</p>
        </div>
        <button className="btn" onClick={onViewLogs}>
          查看全部日志
        </button>
      </div>

      <div className="metric-grid">
        <div className="metric">
          <span className="metric__label">今日工时</span>
          <strong className="metric__value">{formatHours(summary.today)}</strong>
          <span className="metric__unit">小时</span>
        </div>
        <div className="metric">
          <span className="metric__label">本周工时</span>
          <strong className="metric__value">{formatHours(summary.week)}</strong>
          <span className="metric__unit">小时</span>
        </div>
        <div className="metric">
          <span className="metric__label">本月工时</span>
          <strong className="metric__value">{formatHours(summary.month)}</strong>
          <span className="metric__unit">小时</span>
        </div>
        <div className="metric metric--accent">
          <span className="metric__label">累计工时</span>
          <strong className="metric__value">{formatHours(summary.total)}</strong>
          <span className="metric__unit">小时</span>
        </div>
      </div>

      <div className="summary-line">
        <span>任务 <b>{todos.length}</b> 项</span>
        <span>日志 <b>{summary.count}</b> 条</span>
        <span>记录天数 <b>{summary.days}</b> 天</span>
        <span>日均工时 <b>{summary.days ? formatHours(summary.total / summary.days) : '0'}</b> 小时</span>
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <h3>近 14 天工时趋势</h3>
          {summary.count === 0 ? (
            <p className="state">暂无日志数据</p>
          ) : (
            <div className="trend">
              {trend.days.map((day) => (
                <div className="trend__item" key={day.date} title={`${day.date}：${formatHours(day.hours)} 小时`}>
                  <div className="trend__track">
                    <div
                      className={`trend__bar${day.hours > 0 ? '' : ' trend__bar--empty'}`}
                      style={{ height: `${Math.max((day.hours / trend.max) * 100, day.hours > 0 ? 4 : 2)}%` }}
                    />
                  </div>
                  <span className="trend__label">{day.date.slice(5).replace('-', '/')}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h3>任务状态分布</h3>
          {todos.length === 0 ? (
            <p className="state">暂无任务数据</p>
          ) : (
            <>
              <div className="distribution">
                {statusStats.map((item) => (
                  <div
                    key={item.status}
                    className={`distribution__segment distribution__segment--${item.status}`}
                    style={{ width: `${(item.count / todos.length) * 100}%` }}
                    title={`${STATUS_LABEL[item.status]}：${item.count} 项`}
                  />
                ))}
              </div>
              <ul className="legend">
                {statusStats.map((item) => (
                  <li key={item.status}>
                    <span className={`legend__dot legend__dot--${item.status}`} />
                    {STATUS_LABEL[item.status]}
                    <b>{item.count}</b>
                    <small>{Math.round((item.count / todos.length) * 100)}%</small>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <div className="card">
          <h3>来源工时分布</h3>
          {sourceStats.length === 0 ? (
            <p className="state">暂无日志数据</p>
          ) : (
            <ul className="rank-list">
              {sourceStats.map((item) => (
                <li key={item.source}>
                  <div className="rank-list__head">
                    <span title={item.source}>{item.source}</span>
                    <b>{formatHours(item.hours)} h</b>
                  </div>
                  <div className="rank-list__track">
                    <div
                      className="rank-list__bar"
                      style={{ width: `${(item.hours / summary.total) * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <h3>最近工作日志</h3>
          {recentLogs.length === 0 ? (
            <p className="state">暂无日志数据</p>
          ) : (
            <ul className="recent-list">
              {recentLogs.map((log) => {
                const todo = log.todo_id ? todoById.get(log.todo_id) : undefined
                return (
                  <li key={log.id}>
                    <div className="recent-list__meta">
                      <span>{log.work_date}</span>
                      <b>{formatHours(log.hours)} h</b>
                    </div>
                    <div className="recent-list__content">{log.content}</div>
                    {todo && <div className="cell-sub">关联：{todo.title}</div>}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}
