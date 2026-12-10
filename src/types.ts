/** 待办任务的数据结构，对应 Supabase 表 public.todos */

export interface Todo {
  id: string
  /** 序号（表内固定顺序，删除后会自动重排） */
  seq: number
  /** 标题 */
  title: string
  /** 内容（可长文本） */
  content: string | null
  /** 日期 yyyy-mm-dd */
  due_date: string | null
  /** 进度百分比，0-100，步长 10 */
  progress: number
  /** 来源（任务提出方或系统） */
  source: string | null
  created_at: string
  updated_at: string
}

/** 新增 / 编辑表单提交的字段 */
export interface TodoDraft {
  title: string
  content: string
  due_date: string
  progress: number
  source: string
}

/** 工作日志的数据结构，对应 Supabase 表 public.work_logs */
export interface WorkLog {
  id: string
  /** 工作日期 yyyy-mm-dd */
  work_date: string
  /** 关联任务 ID；任务删除后为 null */
  todo_id: string | null
  /** 工作内容 */
  content: string
  /** 投入工时，允许一位小数 */
  hours: number
  created_at: string
  updated_at: string
}

/** 新增 / 编辑工作日志表单提交的字段 */
export interface WorkLogDraft {
  work_date: string
  todo_id: string | null
  content: string
  hours: number
}

/** 进度可选项，与原 Excel 的下拉列表保持一致 */
export const PROGRESS_OPTIONS = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]

export type Status = 'notstarted' | 'doing' | 'done'

/** 状态由进度推导：0% 未开始，1-99% 进行中，100% 已完成 */
export function statusOf(progress: number): Status {
  if (progress >= 100) return 'done'
  if (progress <= 0) return 'notstarted'
  return 'doing'
}

export const STATUS_LABEL: Record<Status, string> = {
  notstarted: '未开始',
  doing: '进行中',
  done: '已完成',
}

/** 本地时区的今天（YYYY-MM-DD） */
export function todayISO(): string {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}
