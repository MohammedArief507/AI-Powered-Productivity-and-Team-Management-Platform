import Badge from '../common/Badge.jsx';
import { kindLabel, shortDate } from '../../utils/calendar.js';

const whenText = (date, today) => {
  const days = Math.round((Date.parse(date) - Date.parse(today)) / 86400000);
  if (days === 0) return { tone: 'warning', text: 'Today' };
  if (days === 1) return { tone: 'warning', text: 'Tomorrow' };
  return { tone: 'neutral', text: shortDate(date) };
};

// The next unfinished items. Pressing one jumps to its day in the calendar.
export default function UpcomingSchedule({ items, today, onPick }) {
  return (
    <section className="rounded-2xl border border-line bg-card p-5" aria-label="Upcoming schedule">
      <h3 className="mb-3 text-base font-bold text-ink">Upcoming schedule</h3>

      {items.length === 0 ? (
        <p className="text-sm text-muted">Nothing coming up. Add a deadline to a task and it will appear here.</p>
      ) : (
        <ul className="-mx-2 space-y-1">
          {items.map((item) => {
            const when = whenText(item.date, today);
            return (
              <li key={`${item.type}-${item.id}`}>
                <button
                  onClick={() => onPick(item.date)}
                  className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-page"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-ink">{item.title}</p>
                    <p className="truncate text-xs text-muted">
                      {kindLabel[item.type]}
                      {item.projectName ? ` · ${item.projectName}` : ''}
                    </p>
                  </div>
                  <Badge tone={when.tone}>{when.text}</Badge>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
