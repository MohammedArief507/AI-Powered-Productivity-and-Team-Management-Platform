const weekdayName = (date) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'long', timeZone: 'UTC' });

const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

// Plain sentences built only from the numbers the server calculated
const buildSentences = (s) => {
  if (s.totalTasks === 0) {
    return ['You have no tasks yet. Add a to-do or join a project and your analytics will appear here.'];
  }

  const sentences = [`You have completed ${s.completed} of ${plural(s.totalTasks, 'task', 'tasks')} (${s.completionRate}%).`];

  const diff = s.completedThisWeek - s.completedLastWeek;
  if (s.completedThisWeek === 0 && s.completedLastWeek === 0) {
    sentences.push('You did not complete anything in the last 7 days or the week before.');
  } else {
    let comparison = 'the same as the week before';
    if (diff > 0) comparison = `${diff} more than the week before`;
    if (diff < 0) comparison = `${Math.abs(diff)} fewer than the week before`;
    sentences.push(`In the last 7 days you completed ${plural(s.completedThisWeek, 'item', 'items')}, ${comparison}.`);
  }

  if (s.onTimeRate !== null) {
    sentences.push(
      `${s.onTimeRate}% of your finished items with a deadline were completed on time (${plural(s.onTimeSample, 'item', 'items')}).`
    );
  }

  sentences.push(
    s.overdue > 0 ? `${plural(s.overdue, 'task is', 'tasks are')} overdue.` : 'Nothing is overdue.'
  );

  if (s.highPriorityOpen > 0) {
    sentences.push(`${plural(s.highPriorityOpen, 'high-priority task is', 'high-priority tasks are')} still open.`);
  }

  if (s.bestDay) {
    sentences.push(`Your most productive day this week was ${weekdayName(s.bestDay.date)} (${s.bestDay.count} completed).`);
  }

  return sentences;
};

function Tile({ label, value, note }) {
  return (
    <div className="rounded-xl bg-page p-4">
      <p className="text-sm font-semibold text-muted">{label}</p>
      <p className="mt-1 text-3xl font-extrabold text-ink">{value}</p>
      <p className="mt-0.5 text-sm text-muted">{note}</p>
    </div>
  );
}

export default function SummaryCard({ summary }) {
  const diff = summary.completedThisWeek - summary.completedLastWeek;
  let weekNote = 'Same as the week before';
  if (diff > 0) weekNote = `${diff} more than the week before`;
  if (diff < 0) weekNote = `${Math.abs(diff)} fewer than the week before`;

  return (
    <section aria-label="Productivity summary" className="rounded-2xl border border-line bg-card p-5">
      <h3 className="text-base font-bold text-ink">Productivity summary</h3>

      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile
          label="Completion rate"
          value={`${summary.completionRate}%`}
          note={`${summary.completed} of ${summary.totalTasks} tasks`}
        />
        <Tile label="Done in 7 days" value={summary.completedThisWeek} note={weekNote} />
        <Tile
          label="Finished on time"
          value={summary.onTimeRate === null ? '–' : `${summary.onTimeRate}%`}
          note={summary.onTimeRate === null ? 'No finished items with a deadline' : `of ${summary.onTimeSample} with a deadline`}
        />
        <Tile
          label="Overdue"
          value={summary.overdue}
          note={summary.overdue > 0 ? 'Past their deadline' : 'Nothing is late'}
        />
      </div>

      <ul className="mt-4 space-y-1.5 text-sm text-ink">
        {buildSentences(summary).map((sentence) => (
          <li key={sentence} className="flex gap-2">
            <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
            <span>{sentence}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
