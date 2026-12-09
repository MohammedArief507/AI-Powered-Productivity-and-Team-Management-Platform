import { Link } from 'react-router-dom';
import { FiFlag, FiCalendar, FiFolder, FiArrowRight } from 'react-icons/fi';
import Badge from '../common/Badge.jsx';
import Button from '../common/Button.jsx';
import ProgressBar from '../common/ProgressBar.jsx';
import SummaryCard from '../analytics/SummaryCard.jsx';
import { formatDueDate, getDueInfo, todayString } from '../../utils/dates.js';
import { priorityLabel, priorityTone } from '../../utils/taskLabels.js';

// These cards are built by the SERVER from real database results.
// The AI's own text never decides what a card shows.

function CardFrame({ title, note, children }) {
  return (
    <section aria-label={title} className="rounded-xl border border-line bg-card p-3.5">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <h4 className="text-sm font-bold text-ink">{title}</h4>
        {note && <span className="text-xs text-muted">{note}</span>}
      </div>
      {children}
    </section>
  );
}

function TaskCards({ card }) {
  const today = todayString();

  if (card.tasks.length === 0) {
    return (
      <CardFrame title={card.title}>
        <p className="text-sm text-muted">Nothing here.</p>
      </CardFrame>
    );
  }

  return (
    <CardFrame title={card.title} note={card.total > card.tasks.length ? `Showing ${card.tasks.length} of ${card.total}` : `${card.total} ${card.total === 1 ? 'item' : 'items'}`}>
      <ul className="divide-y divide-line">
        {card.tasks.map((task) => {
          const due = getDueInfo({ ...task, status: task.status }, today);
          return (
            <li key={task.id} className="py-2">
              <Link to={task.kind === 'task' ? '/tasks' : '/todo'} className="block rounded-lg hover:text-primary">
                <p className="break-words text-sm font-bold text-ink">{task.title}</p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  {task.reason && <Badge tone="info">{task.reason}</Badge>}
                  <Badge tone={priorityTone[task.priority]} icon={FiFlag}>
                    {priorityLabel[task.priority]}
                  </Badge>
                  {due && (
                    <Badge tone={due.tone} icon={FiCalendar}>
                      {due.text}
                    </Badge>
                  )}
                  {task.status === 'in_progress' && <Badge tone="info">In progress</Badge>}
                  <span className="text-xs text-muted">{task.projectName ? task.projectName : 'Personal to-do'}</span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </CardFrame>
  );
}

function ProjectCards({ card }) {
  if (card.projects.length === 0) {
    return (
      <CardFrame title="Project progress">
        <p className="text-sm text-muted">You are not in any project yet.</p>
      </CardFrame>
    );
  }

  const timeLeft = (days) => {
    if (days > 1) return `${days} days left`;
    if (days === 1) return '1 day left';
    if (days === 0) return 'Ends today';
    return `Ended ${-days} ${days === -1 ? 'day' : 'days'} ago`;
  };

  return (
    <CardFrame title="Project progress">
      <ul className="space-y-3">
        {card.projects.map((project) => (
          <li key={project.id}>
            <Link to={`/projects/${project.id}`} className="block hover:text-primary">
              <div className="mb-1 flex items-baseline justify-between gap-2">
                <p className="flex min-w-0 items-center gap-1.5 text-sm font-bold text-ink">
                  <FiFolder size={14} className="shrink-0" />
                  <span className="truncate">{project.name}</span>
                </p>
                <p className="shrink-0 text-sm font-semibold text-ink">{project.progress}%</p>
              </div>
              <ProgressBar value={project.progress} label={`${project.name} progress`} />
              <p className="mt-1 text-xs text-muted">
                {project.completed} of {project.total} tasks done · {timeLeft(project.daysLeft)} (ends {formatDueDate(project.endDate)})
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </CardFrame>
  );
}

const weekday = (date) => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' });

function WeeklyCard({ card }) {
  const max = Math.max(1, ...card.days.map((d) => d.count));
  const diff = card.total - card.previousWeek;
  const comparison = diff === 0 ? 'same as the week before' : diff > 0 ? `${diff} more than the week before` : `${-diff} fewer than the week before`;

  return (
    <CardFrame title="Weekly summary" note={`${card.total} completed · ${comparison}`}>
      <div className="flex h-20 items-end gap-1.5" aria-hidden="true">
        {card.days.map((day) => (
          <div key={day.date} className="flex flex-1 flex-col items-center justify-end gap-1">
            <div
              className={`w-full rounded-t-md ${day.count > 0 ? 'bg-primary' : 'bg-page'}`}
              style={{ height: `${Math.max(6, (day.count / max) * 100)}%` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-1.5 text-center text-[11px] text-muted" aria-hidden="true">
        {card.days.map((day) => (
          <span key={day.date} className="flex-1">
            {weekday(day.date)}
          </span>
        ))}
      </div>
      <p className="sr-only">
        Completed per day: {card.days.map((d) => `${weekday(d.date)} ${d.count}`).join(', ')}.
      </p>

      {card.completedTitles.length > 0 && (
        <ul className="mt-3 list-disc space-y-0.5 pl-5 text-sm text-ink">
          {card.completedTitles.map((title, index) => (
            <li key={index}>{title}</li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-muted">
        Coming up: {card.dueNext7Days} due in the next 7 days · {card.overdueNow} overdue now
      </p>
    </CardFrame>
  );
}

function PriorityCards({ card, onAsk }) {
  if (card.suggestions.length === 0) {
    return (
      <CardFrame title="Suggested priority changes">
        <p className="text-sm text-muted">Your priorities already look right.</p>
      </CardFrame>
    );
  }

  return (
    <CardFrame title="Suggested priority changes">
      <ul className="divide-y divide-line">
        {card.suggestions.map((s) => (
          <li key={s.id} className="py-2">
            <p className="break-words text-sm font-bold text-ink">{s.title}</p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <Badge tone={priorityTone[s.current]}>{priorityLabel[s.current]}</Badge>
              <FiArrowRight size={13} className="text-muted" aria-label="change to" />
              <Badge tone={priorityTone[s.suggested]}>{priorityLabel[s.suggested]}</Badge>
              <span className="text-xs text-muted">{s.reason}</span>
            </div>
          </li>
        ))}
      </ul>
      <Button variant="secondary" onClick={() => onAsk('Apply the priority changes you suggested')} className="mt-3 !py-1.5">
        Apply these changes
      </Button>
      <p className="mt-1.5 text-xs text-muted">You will be asked to confirm each change.</p>
    </CardFrame>
  );
}

export default function ResultCard({ card, onAsk }) {
  switch (card.type) {
    case 'tasks':
      return <TaskCards card={card} />;
    case 'projects':
      return <ProjectCards card={card} />;
    case 'summary':
      return <SummaryCard summary={card.summary} />;
    case 'weekly':
      return <WeeklyCard card={card} />;
    case 'priorities':
      return <PriorityCards card={card} onAsk={onAsk} />;
    default:
      return null;
  }
}
