import type { Task } from '../types'
import TaskCard from './TaskCard'

type Props = {
  /** リスト名（未着手など） */
  name: string
  /** このリストに表示するタスク */
  tasks: Task[]
}

/** リスト1列分（見出しと、その中のカード） */
function TaskList({ name, tasks }: Props) {
  return (
    <section className="list">
      <h2 className="list-title">
        {name}
        <span className="count">（{tasks.length}）</span>
      </h2>
      <div className="cards">
        {tasks.map((task) => (
          <TaskCard key={task.id} task={task} />
        ))}
      </div>
    </section>
  )
}

export default TaskList
