import { useEffect, useState } from 'react'
import { todayISO, type Todo, type WorkLog, type WorkLogDraft } from '../types'

interface Props {
  /** 传入即为编辑模式，null 为新增 */
  log: WorkLog | null
  todos: Todo[]
  saving: boolean
  onCancel: () => void
  onSubmit: (draft: WorkLogDraft) => void
}

export default function WorkLogForm({ log, todos, saving, onCancel, onSubmit }: Props) {
  const [workDate, setWorkDate] = useState(todayISO())
  const [todoId, setTodoId] = useState('')
  const [content, setContent] = useState('')
  const [hours, setHours] = useState('1')
  const [formError, setFormError] = useState('')

  useEffect(() => {
    setWorkDate(log?.work_date ?? todayISO())
    setTodoId(log?.todo_id ?? '')
    setContent(log?.content ?? '')
    setHours(String(log?.hours ?? 1))
    setFormError('')
  }, [log])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const parsedHours = Number(hours)
    if (!workDate) {
      setFormError('请选择「工作日期」')
      return
    }
    if (!content.trim()) {
      setFormError('请填写「工作内容」')
      return
    }
    if (!Number.isFinite(parsedHours) || parsedHours <= 0 || parsedHours > 24) {
      setFormError('工时需在 0 到 24 小时之间')
      return
    }
    onSubmit({
      work_date: workDate,
      todo_id: todoId || null,
      content: content.trim(),
      hours: Math.round(parsedHours * 10) / 10,
    })
  }

  return (
    <div className="modal" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="modal__dialog" role="dialog" aria-modal="true" aria-label={log ? '编辑工作日志' : '新增工作日志'}>
        <div className="modal__head">
          <h2>{log ? '编辑工作日志' : '新增工作日志'}</h2>
          <button type="button" className="modal__close" onClick={onCancel} aria-label="关闭">
            ×
          </button>
        </div>

        <form className="form" onSubmit={handleSubmit}>
          <div className="field-row">
            <label className="field">
              <span className="field__label">
                工作日期 <em>*</em>
              </span>
              <input
                className="field__input"
                type="date"
                value={workDate}
                onChange={(e) => setWorkDate(e.target.value)}
                autoFocus
              />
            </label>

            <label className="field">
              <span className="field__label">
                工时（小时） <em>*</em>
              </span>
              <input
                className="field__input"
                type="number"
                min="0.1"
                max="24"
                step="0.1"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
              />
            </label>
          </div>

          <label className="field">
            <span className="field__label">关联任务</span>
            <select className="field__input" value={todoId} onChange={(e) => setTodoId(e.target.value)}>
              <option value="">不关联任务</option>
              {todos.map((todo) => (
                <option key={todo.id} value={todo.id}>
                  {todo.seq}. {todo.title}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span className="field__label">
              工作内容 <em>*</em>
            </span>
            <textarea
              className="field__input field__input--area"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="记录今天做了什么、进展和结果"
              rows={5}
            />
          </label>

          {formError && <p className="form__error">{formError}</p>}

          <div className="form__actions">
            <button type="button" className="btn" onClick={onCancel} disabled={saving}>
              取消
            </button>
            <button type="submit" className="btn btn--primary" disabled={saving}>
              {saving ? '保存中…' : '保存'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
