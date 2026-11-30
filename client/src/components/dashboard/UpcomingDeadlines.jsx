import { Link } from 'react-router-dom';
import { FiCheckSquare, FiClipboard, FiFolder } from 'react-icons/fi';
import Badge from '../common/Badge.jsx';
import { formatDueDate, todayString } from '../../utils/dates.js';

const kinds = {
  todo: { icon: FiCheckSquare, path: () => '/todo' },
  task: { icon: FiClipboard, path: () => '/tasks' },
  project: { icon: FiFolder, path: (item) => `/projects/${item.id}` },
};

const sourceText = (item) => {
  if (item.type === 'todo') return 'Personal to-do';
  if (item.type === 'task') return item.projectName;
  return 'Project ends';
};

// "Today", "Tomorrow", "In 3 days" or the date
const whenText = (dueDate, today) => {
  const days = Math.round((Date.parse(dueDate.slice(0, 10)) - Date.parse(today)) / 86400000);
  if (days === 0) return { tone: 'warning', text: 'Today' };
  if (days === 1) return { tone: 'warning', text: 'Tomorrow' };
  if (days <= 7) return { tone: 'neutral', text: `In ${days} days` };
  return { tone: 'neutral', text: formatDueDate(dueDate) };
};

export default function UpcomingDeadlines({ items }) {
  if (items.length === 0) {
    return <p className="py-6 text-sm text-muted">No upcoming deadlines. Add a due date to a task and it will appear here.</p>;
  }

  const today = todayString();

  return (
    <ul className="-mx-2 space-y-1">
      {items.map((item) => {
        const { icon: Icon, path } = kinds[item.type];
        const when = whenText(item.dueDate, today);
        return (
          <li key={`${item.type}-${item.id}`}>
            <Link to={path(item)} className="flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-page">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-page text-muted">
                <Icon size={17} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-ink">{item.title}</p>
                <p className="truncate text-xs text-muted">{sourceText(item)}</p>
              </div>
              <Badge tone={when.tone}>{when.text}</Badge>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
