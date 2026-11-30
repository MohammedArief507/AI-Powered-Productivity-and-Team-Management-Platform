const tones = {
  danger: 'bg-danger/15 text-red-700 dark:text-red-300',
  warning: 'bg-warning/20 text-amber-800 dark:text-amber-300',
  info: 'bg-info/15 text-blue-700 dark:text-blue-300',
  success: 'bg-success/15 text-emerald-800 dark:text-emerald-300',
  neutral: 'bg-page text-muted',
};

// A small coloured label, like "High" or "Due today"
export default function Badge({ tone = 'neutral', icon: Icon, children }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-semibold ${tones[tone]}`}
    >
      {Icon && <Icon size={12} />}
      {children}
    </span>
  );
}
