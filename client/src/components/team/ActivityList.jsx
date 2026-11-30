import { FiUserPlus, FiFolderPlus, FiPlusCircle, FiCheckCircle } from 'react-icons/fi';
import { formatDate } from '../../utils/formatDate.js';

const describe = (event) => {
  switch (event.type) {
    case 'project_created':
      return { icon: FiFolderPlus, color: 'text-info', text: `Created the project “${event.projectName}”` };
    case 'joined':
      return { icon: FiUserPlus, color: 'text-info', text: `Joined “${event.projectName}”` };
    case 'task_created':
      return { icon: FiPlusCircle, color: 'text-warning', text: `Created the task “${event.taskTitle}” in “${event.projectName}”` };
    default:
      return { icon: FiCheckCircle, color: 'text-success', text: `Completed “${event.taskTitle}” in “${event.projectName}”` };
  }
};

export default function ActivityList({ events }) {
  if (events.length === 0) {
    return <p className="text-sm text-muted">No activity yet.</p>;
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
