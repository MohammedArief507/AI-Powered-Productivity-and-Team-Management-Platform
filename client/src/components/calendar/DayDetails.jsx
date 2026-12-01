import { Link } from 'react-router-dom';
import { FiFlag } from 'react-icons/fi';
import Badge from '../common/Badge.jsx';
import ProgressBar from '../common/ProgressBar.jsx';
import { kindLabel, isOverdue, longDate } from '../../utils/calendar.js';
import { statusLabel, statusTone, priorityLabel, priorityTone } from '../../utils/taskLabels.js';

const links = {
  todo: { to: () => '/todo', text: 'Open My To-Do' },
  task: { to: () => '/tasks', text: 'Open Task Assignment' },
  project: { to: (event) => `/projects/${event.id}`, text: 'Open project' },
};

// To-dos use "pending" / "completed"; project tasks use "todo" / "in_progress" / "completed"
const todoStatus = { pending: 'Pending', completed: 'Completed' };

function EventDetails({ event, today }) {
  const link = links[event.type];
  const overdue = isOverdue(event, today);

  return (
    <li className="rounded-xl border border-line p-3.5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge>{kindLabel[event.type]}</Badge>
        {overdue && <Badge tone="danger">Overdue</Badge>}
        {event.completed && <Badge tone="success">Completed</Badge>}
      </div>

      <p className={`mt-2 break-words font-bold ${event.completed ? 'text-muted line-through' : 'text-ink'}`}>
        {event.title}
      </p>
      {event.projectName && <p className="text-sm text-muted">{event.projectName}</p>}
      {event.description && (
        <p className="mt-1 line-clamp-3 whitespace-pre-line break-words text-sm text-muted">{event.description}</p>
      )}

      {event.type === 'project' ? (
        <div className="mt-3">
          <div className="mb-1 flex justify-between text-xs text-muted">
            <span>{event.progress}% complete</span>
            <span>
              {event.taskCount} {event.taskCount === 1 ? 'task' : 'tasks'}
            </span>
          </div>
          <ProgressBar value={event.progress} label={`${event.title} progress`} />
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Badge tone={priorityTone[event.priority]} icon={FiFlag}>
            {priorityLabel[event.priority]}
          </Badge>
          {!event.completed &&
            (event.type === 'task' ? (
              <Badge tone={statusTone[event.status]}>{statusLabel[event.status]}</Badge>
            ) : (
              <Badge tone="warning">{todoStatus[event.status]}</Badge>
            ))}
        </div>
      )}

      <Link to={link.to(event)} className="mt-3 inline-block text-sm font-semibold text-primary hover:underline">
        {link.text}
      </Link>
    </li>
  );
}

// Everything due on the selected day
export default function DayDetails({ date, events, today }) {
  return (
    <section className="rounded-2xl border border-line bg-card p-5" aria-label="Selected day">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h3 className="text-base font-bold text-ink">{longDate(date)}</h3>
        {date === today && <Badge tone="success">Today</Badge>}
      </div>

      {events.length === 0 ? (
        <p className="text-sm text-muted">Nothing is due on this day.</p>
      ) : (
        <ul className="space-y-3">
          {events.map((event) => (
            <EventDetails key={`${event.type}-${event.id}`} event={event} today={today} />
          ))}
        </ul>
      )}
    </section>
  );
}
