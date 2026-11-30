// Today's date on the user's device, like "2026-11-29"
export const todayString = () => {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
};

// Due dates are saved as a calendar day (midnight UTC), so we read them as UTC
// to make sure the day never shifts.
export const formatDueDate = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

// "2026-11-29T00:00:00.000Z" -> "2026-11-29" (the format a date input needs)
export const toInputDate = (iso) => (iso ? iso.slice(0, 10) : '');

// Decides what the due-date badge should say and how it should look
export const getDueInfo = (todo, today) => {
  if (!todo.dueDate) return null;

  const due = todo.dueDate.slice(0, 10);
  const label = formatDueDate(todo.dueDate);

  if (todo.status === 'completed') return { tone: 'neutral', text: `Due ${label}` };
  if (due < today) return { tone: 'danger', text: `Overdue, due ${label}` };
  if (due === today) return { tone: 'warning', text: 'Due today' };
  return { tone: 'neutral', text: `Due ${label}` };
};

// Same idea for a project's end date (added in Step 5)
export const getDeadlineInfo = (project, today) => {
  const end = project.endDate.slice(0, 10);
  const label = formatDueDate(project.endDate);

  if (project.stats.total > 0 && project.stats.progress === 100) {
    return { tone: 'success', text: 'Completed' };
  }
  if (end < today) return { tone: 'danger', text: `Overdue, ended ${label}` };
  if (end === today) return { tone: 'warning', text: 'Ends today' };

  const daysLeft = Math.round((Date.parse(end) - Date.parse(today)) / 86400000);
  if (daysLeft <= 7) return { tone: 'warning', text: `Ends in ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}` };
  return { tone: 'neutral', text: `Ends ${label}` };
};
