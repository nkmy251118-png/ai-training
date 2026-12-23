// API でやり取りするデータの型（docs/05_api-design.md の A-06）

/** 進み具合：未着手 / 進行中 / 完了 */
export type TaskStatus = 'todo' | 'in_progress' | 'done'

/** 優先度：高 / 中 / 低 */
export type Priority = 'high' | 'medium' | 'low'

/** タスク1件 */
export type Task = {
  id: number
  title: string
  /** 説明文。なしのときは空文字 */
  description: string
  status: TaskStatus
  /** 優先度。null は「なし」 */
  priority: Priority | null
  /** 期限（YYYY-MM-DD）。null は「なし」 */
  due: string | null
  createdAt: string
  updatedAt: string
}
