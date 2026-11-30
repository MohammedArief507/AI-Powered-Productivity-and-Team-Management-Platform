import { FiCheckSquare, FiCheckCircle, FiPlusCircle, FiUserPlus, FiFolderPlus } from 'react-icons/fi';
import { formatDate } from '../../utils/formatDate.js';

const describe = (event) => {
  const who = event.isMe ? 'You' : event.personName || 'Someone';
  switch (event.type) {
    case 'todo_created':
      return { icon: FiCheckSquare, color: 'text-info', text: `You added the to-do “${event.taskTitle}”` };
    case 'todo_completed':
      return { icon: FiCheckCircle, color: 'text-success', text: `You completed the to-do “${event.taskTitle}”` };
    case 'task_created':
      return {
        icon: FiPlusCircle,
        color: 'text-warning',
        text: `${who} created the task “${event.taskTitle}” in “${event.projectName}”`,
      };
    case 'task_completed':
      return {
        icon: FiCheckCircle,
        color: 'text-success',
        text: `The task “${event.taskTitle}” was completed in “${event.projectName}”`,
      };
    case 'project_created':
      return { icon: FiFolderPlus, color: 'text-info', text: `${who} created the project “${event.projectName}”` };
    default:
      return { icon: FiUserPlus, color: 'text-info', text: `${who} joined “${event.projectName}”` };
  }
};

export default function RecentActivity({ events }) {
  if (events.length === 0) {
    return <p className="py-6 text-sm text-muted">No activity yet. Add a task or a project to get started.</p>;
  }

  return (
    <ul className="space-y-3">
      {events.map((event, index) => {
        const { icon: Icon, color, text } = describe(event);
        return (
          <li key={index} className="flex items-start gap-3">
            <Icon size={18} className={`mt-0.5 shrink-0 ${color}`} />
            <div className="min-w-0 flex-1">
              <p className="break-words text-sm font-medium text-ink">{text}</p>
              <p className="text-xs text-muted">{formatDate(event.date)}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
