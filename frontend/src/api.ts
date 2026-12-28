// API の呼び出し
import type { Task } from './types'

/** A-06 すべてのタスクを取得する（ID の小さい順）。失敗したときは例外を投げる */
export async function fetchTasks(): Promise<Task[]> {
  const response = await fetch('/api/tasks')
  // fetch は 404 や 500 でも例外にならないため、自分で確かめる
  if (!response.ok) {
    throw new Error(`タスクの取得に失敗しました（${response.status}）`)
  }
  return response.json()
}
