import { FiCheck, FiEdit2, FiTrash2, FiCalendar, FiFlag } from 'react-icons/fi';
import Badge from '../common/Badge.jsx';
import { getDueInfo } from '../../utils/dates.js';

const priorityTone = { high: 'danger', medium: 'warning', low: 'info' };
const priorityLabel = { high: 'High', medium: 'Medium', low: 'Low' };

export default function TodoItem({ todo, today, onToggle, onEdit, onDelete }) {
  const done = todo.status === 'completed';
  const due = getDueInfo(todo, today);

  return (
    <li className="flex items-start gap-3 rounded-2xl border border-line bg-card p-4">
      <button
        onClick={() => onToggle(todo)}
        aria-label={done ? `Mark "${todo.title}" as pending` : `Mark "${todo.title}" as completed`}
        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
          done
            ? 'border-success bg-success text-white'
            : 'border-muted text-transparent hover:border-primary hover:text-primary'
        }`}
      >
        <FiCheck size={14} strokeWidth={3} />
      </button>

      <div className="min-w-0 flex-1">
        <p className={`break-words font-bold ${done ? 'text-muted line-through' : 'text-ink'}`}>
          {todo.title}
        </p>
        {todo.description && (
          <p className="mt-0.5 line-clamp-2 break-words text-sm text-muted">{todo.description}</p>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Badge tone={priorityTone[todo.priority]} icon={FiFlag}>
            {priorityLabel[todo.priority]}
          </Badge>
          {due && (
            <Badge tone={due.tone} icon={FiCalendar}>
              {due.text}
            </Badge>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <button
          onClick={() => onEdit(todo)}
          aria-label={`Edit "${todo.title}"`}
          className="rounded-lg p-2 text-muted transition-colors hover:bg-page hover:text-ink"
        >
          <FiEdit2 size={17} />
        </button>
        <button
          onClick={() => onDelete(todo)}
          aria-label={`Delete "${todo.title}"`}
          className="rounded-lg p-2 text-muted transition-colors hover:bg-danger/10 hover:text-danger"
        >
          <FiTrash2 size={17} />
        </button>
      </div>
    </li>
  );
}
