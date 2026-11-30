import { FiFolder, FiUser, FiFlag, FiCalendar, FiEdit2, FiTrash2 } from 'react-icons/fi';
import Badge from '../common/Badge.jsx';
import { getDueInfo } from '../../utils/dates.js';
import { statusOptions, statusLabel, statusTone, priorityLabel, priorityTone } from '../../utils/taskLabels.js';

// One project task. The buttons shown depend on what the server says the user may do.
export default function TaskCard({ task, today, onStatusChange, onEdit, onDelete }) {
  const done = task.status === 'completed';
  const due = getDueInfo(task, today);

  return (
    <li className="rounded-2xl border border-line bg-card p-4">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1 basis-60">
          <p className={`break-words font-bold ${done ? 'text-muted line-through' : 'text-ink'}`}>
            {task.title}
          </p>
          {task.description && (
            <p className="mt-0.5 line-clamp-2 break-words text-sm text-muted">{task.description}</p>
          )}

          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
            <span className="inline-flex items-center gap-1.5">
              <FiFolder size={14} />
              {task.projectId?.projectName}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FiUser size={14} />
              {task.assignedTo ? `Assigned to ${task.assignedTo.username}` : 'Not assigned'}
            </span>
            <span>Created by {task.createdBy?.username}</span>
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge tone={priorityTone[task.priority]} icon={FiFlag}>
              {priorityLabel[task.priority]}
            </Badge>
            {due && (
              <Badge tone={due.tone} icon={FiCalendar}>
                {due.text}
              </Badge>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1">
          {task.canUpdateStatus ? (
            <select
              aria-label={`Status of ${task.title}`}
              value={task.status}
              onChange={(e) => onStatusChange(task, e.target.value)}
              className="rounded-xl border border-line bg-card px-3 py-1.5 text-sm font-semibold text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
            >
              {statusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          ) : (
            <Badge tone={statusTone[task.status]}>{statusLabel[task.status]}</Badge>
          )}

          {task.canManage && (
            <>
              <button
                onClick={() => onEdit(task)}
                aria-label={`Edit "${task.title}"`}
                className="rounded-lg p-2 text-muted transition-colors hover:bg-page hover:text-ink"
              >
                <FiEdit2 size={17} />
              </button>
              <button
                onClick={() => onDelete(task)}
                aria-label={`Delete "${task.title}"`}
                className="rounded-lg p-2 text-muted transition-colors hover:bg-danger/10 hover:text-danger"
              >
                <FiTrash2 size={17} />
              </button>
            </>
          )}
        </div>
      </div>
    </li>
  );
}
