const tones = {
  primary: 'bg-primary/15 text-primary',
  success: 'bg-success/15 text-emerald-700 dark:text-emerald-300',
  warning: 'bg-warning/20 text-amber-700 dark:text-amber-300',
  danger: 'bg-danger/15 text-red-600 dark:text-red-300',
  info: 'bg-info/15 text-blue-600 dark:text-blue-300',
};

// One number card at the top of the dashboard
export default function StatCard({ label, value, note, icon: Icon, tone = 'primary' }) {
  return (
    <section aria-label={label} className="rounded-2xl border border-line bg-card p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-muted">{label}</h3>
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>
          <Icon size={18} />
        </span>
      </div>
      <p className="mt-2 text-3xl font-extrabold text-ink">{value}</p>
      <p className="mt-1 text-sm text-muted">{note}</p>
    </section>
  );
}
