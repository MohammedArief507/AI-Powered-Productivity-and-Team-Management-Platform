export default function ProgressBar({ value, label = 'Progress' }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-2.5 w-full overflow-hidden rounded-full bg-page"
    >
      <div className="h-full rounded-full bg-success transition-all" style={{ width: `${value}%` }} />
    </div>
  );
}
