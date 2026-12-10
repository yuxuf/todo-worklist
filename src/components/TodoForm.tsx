import { useEffect, useState } from 'react'
import { PROGRESS_OPTIONS, type Todo, type TodoDraft } from '../types'

interface Props {
  /** 传入即为编辑模式，null 为新增 */
  todo: Todo | null
  /** 已有来源，用于输入联想 */
  sources: string[]
  saving: boolean
  onCancel: () => void
  onSubmit: (draft: TodoDraft) => void
}

export default function TodoForm({ todo, sources, saving, onCancel, onSubmit }: Props) {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [progress, setProgress] = useState(0)
  const [source, setSource] = useState('')
  const [formError, setFormError] = useState('')

  useEffect(() => {
    setTitle(todo?.title ?? '')
    setContent(todo?.content ?? '')
    setDueDate(todo?.due_date ?? '')
    setProgress(todo?.progress ?? 0)
    setSource(todo?.source ?? '')
    setFormError('')
  }, [todo])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      setFormError('请填写「标题」')
      return
    }
    onSubmit({
      title: title.trim(),
      content: content.trim(),
      due_date: dueDate,
      progress,
      source: source.trim(),
    })
  }

  return (
    <div className="modal" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="modal__dialog" role="dialog" aria-modal="true" aria-label={todo ? '编辑待办' : '新增待办'}>
        <div className="modal__head">
          <h2>{todo ? '编辑待办' : '新增待办'}</h2>
          <button type="button" className="modal__close" onClick={onCancel} aria-label="关闭">
            ×
          </button>
        </div>

        <form className="form" onSubmit={handleSubmit}>
          <label className="field">
            <span className="field__label">
              标题 <em>*</em>
            </span>
            <input
              className="field__input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="例如：变电验收PC同步"
              autoFocus
            />
          </label>

          <label className="field">
            <span className="field__label">内容</span>
            <textarea
              className="field__input field__input--area"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="具体做什么、交付物是什么"
              rows={4}
            />
          </label>

          <div className="field-row">
            <label className="field">
              <span className="field__label">日期</span>
              <input
                className="field__input"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </label>

            <label className="field">
              <span className="field__label">进度</span>
              <select
                className="field__input"
                value={progress}
                onChange={(e) => setProgress(Number(e.target.value))}
              >
                {PROGRESS_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}%
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="field">
            <span className="field__label">来源</span>
            <input
              className="field__input"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="待办提出方或系统，例如：变电验收项目组"
              list="source-options"
            />
            <datalist id="source-options">
              {sources.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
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
