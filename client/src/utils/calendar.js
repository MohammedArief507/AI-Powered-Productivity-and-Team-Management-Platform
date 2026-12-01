// Helpers for the monthly calendar. Dates are plain "2026-11-29" strings and
// all the maths uses UTC, so daylight saving time can never move a day.

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// 42 cells (6 weeks, Sunday first). Days of the neighbouring months fill the gaps.
export const buildMonthGrid = (year, month) => {
  const leading = new Date(Date.UTC(year, month, 1)).getUTCDay(); // 0 = Sunday
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(Date.UTC(year, month, 1 - leading + i));
    return { date: d.toISOString().slice(0, 10), day: d.getUTCDate(), inMonth: d.getUTCMonth() === month };
  });
};

// { year, month } for a date like "2026-11-29" (month starts at 0)
export const monthOf = (dateString) => ({
  year: Number(dateString.slice(0, 4)),
  month: Number(dateString.slice(5, 7)) - 1,
});

export const shiftMonth = ({ year, month }, delta) => {
  const d = new Date(Date.UTC(year, month + delta, 1));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
};

export const firstOfMonth = ({ year, month }) => new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10);

export const monthLabel = ({ year, month }) =>
  new Date(Date.UTC(year, month, 1)).toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });

export const longDate = (dateString) =>
  new Date(`${dateString}T00:00:00Z`).toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

export const shortDate = (dateString) =>
  new Date(`${dateString}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });

// ----- How each item looks -----
export const kindLabel = { todo: 'To-do', task: 'Project task', project: 'Project deadline' };

const isOverdue = (event, today) => !event.completed && event.date < today;

// Coloured label inside a day cell
export const chipClass = (event, today) => {
  if (event.completed) return 'bg-page text-muted line-through';
  if (isOverdue(event, today)) return 'bg-danger/15 text-red-700 dark:text-red-300';
  if (event.type === 'project') return 'bg-warning/20 text-amber-800 dark:text-amber-300';
  if (event.type === 'task') return 'bg-primary/15 text-emerald-800 dark:text-emerald-300';
  return 'bg-info/15 text-blue-700 dark:text-blue-300';
};

// Small coloured dot (used on phones, where the labels would not fit)
export const dotClass = (event, today) => {
  if (event.completed) return 'bg-muted';
  if (isOverdue(event, today)) return 'bg-danger';
  if (event.type === 'project') return 'bg-warning';
  if (event.type === 'task') return 'bg-primary';
  return 'bg-info';
};

export { isOverdue };
