// Times and days for the chat, always in the user's own time zone

const pad = (n) => String(n).padStart(2, '0');

// "2026-11-29" for the user's local day (used to find where a new day starts)
export const dayKey = (iso) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const formatTime = (iso) =>
  new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

export const formatFull = (iso) => new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

// "Today", "Yesterday" or "29 Nov 2026"
export const dayLabel = (iso) => {
  const key = dayKey(iso);
  if (key === dayKey(new Date())) return 'Today';
  if (key === dayKey(new Date(Date.now() - 86400000))) return 'Yesterday';
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

// Next to a conversation: the time if it was today, otherwise the date
export const shortStamp = (iso) =>
  dayKey(iso) === dayKey(new Date())
    ? formatTime(iso)
    : new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
