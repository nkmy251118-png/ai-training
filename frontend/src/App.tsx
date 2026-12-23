import { useEffect, useState } from 'react'
import { fetchTasks } from './api'
import TaskList from './components/TaskList'
import type { Task, TaskStatus } from './types'

/** M-04 データを読み込めなかったときのメッセージ（docs/03_screen-design.md） */
const LOAD_ERROR_MESSAGE =
  'データを読み込めませんでした。サーバーが起動しているか確認してください'

/** 画面に並べるリスト（左から順） */
const LISTS: { status: TaskStatus; name: string }[] = [
  { status: 'todo', name: '未着手' },
  { status: 'in_progress', name: '進行中' },
  { status: 'done', name: '完了' },
]

/** ボード画面全体 */
function App() {
  // null は「まだ読み込めていない」。0件（空の配列）と区別する
  const [tasks, setTasks] = useState<Task[] | null>(null)
  const [hasError, setHasError] = useState(false)

  // 画面を開いたときに、タスクを1回読み込む
  useEffect(() => {
    let ignore = false // 画面が閉じられたあとに届いた結果は使わない

    fetchTasks()
      .then((result) => {
        if (!ignore) setTasks(result)
      })
      .catch((error: unknown) => {
        console.error(error)
        if (!ignore) setHasError(true)
      })

    return () => {
      ignore = true
    }
  }, [])

  return (
    <>
      <header className="header">
        <h1>タスクボード</h1>
      </header>

      {hasError && (
        <div className="message-bar" role="alert">
          {LOAD_ERROR_MESSAGE}
        </div>
      )}

      {!hasError && tasks === null && <p className="loading">読み込み中…</p>}

      {tasks !== null && (
        <main className="board">
          {LISTS.map((list) => (
            <TaskList
              key={list.status}
              name={list.name}
              tasks={tasks.filter((task) => task.status === list.status)}
            />
          ))}
        </main>
      )}
    </>
  )
}

export default App
