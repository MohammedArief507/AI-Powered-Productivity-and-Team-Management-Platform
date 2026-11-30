import { Link } from 'react-router-dom';
import { FiFlag, FiCalendar } from 'react-icons/fi';
import Badge from '../common/Badge.jsx';
import { formatDueDate } from '../../utils/dates.js';

const statusLabel = { todo: 'To Do', in_progress: 'In Progress', completed: 'Completed' };
const statusTone = { todo: 'warning', in_progress: 'info', completed: 'success' };
const priorityTone = { high: 'danger', medium: 'warning', low: 'info' };
const priorityLabel = { high: 'High', medium: 'Medium', low: 'Low' };

// Read-only list. Creating and updating tasks is added in Step 7 (Task Assignment).
export default function ProjectTaskList({ tasks }) {
  if (tasks.length === 0) {
    return (
      <p className="text-sm text-muted">
        No tasks in this project yet. Tasks are created in{' '}
        <Link to="/tasks" className="font-semibold text-primary hover:underline">
          Task Assignment
        </Link>
        .
      </p>
    );
  }

  return (
    <ul className="divide-y divide-line">
      {tasks.map((task) => (
        <li key={task._id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
          <div className="min-w-0 flex-1">
            <p className="break-words font-bold text-ink">{task.title}</p>
            <p className="text-sm text-muted">
              {task.assignedTo ? `Assigned to ${task.assignedTo.username}` : 'Not assigned'}
            </p>
          </div>
          <Badge tone={priorityTone[task.priority]} icon={FiFlag}>
            {priorityLabel[task.priority]}
          </Badge>
          {task.dueDate && <Badge icon={FiCalendar}>Due {formatDueDate(task.dueDate)}</Badge>}
          <Badge tone={statusTone[task.status]}>{statusLabel[task.status]}</Badge>
        </li>
      ))}
    </ul>
  );
}
