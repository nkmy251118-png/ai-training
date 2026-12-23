import type { Priority, Task } from '../types'

/** 優先度の表示名 */
const PRIORITY_LABELS: Record<Priority, string> = {
  high: '高',
  medium: '中',
  low: '低',
}

/** カード1枚。説明文・優先度・期限が空のときは、その項目を表示しない */
function TaskCard({ task }: { task: Task }) {
  return (
    <article className="card">
      <p className="card-title">{task.title}</p>

      {task.description !== '' && (
        <p className="card-description">{task.description}</p>
      )}

      {(task.priority !== null || task.due !== null) && (
        <div className="card-meta">
          {task.priority !== null && (
            <span className={`priority priority-${task.priority}`}>
              {PRIORITY_LABELS[task.priority]}
            </span>
          )}
          {task.due !== null && (
            // YYYY-MM-DD を YYYY/MM/DD にして表示する
            <span className="due">期限 {task.due.replaceAll('-', '/')}</span>
          )}
        </div>
      )}
    </article>
  )
}

export default TaskCard
