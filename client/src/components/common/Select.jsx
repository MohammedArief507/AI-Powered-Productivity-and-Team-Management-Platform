export default function Select({ label, id, children, className = '', ...props }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">
          {label}
        </label>
      )}
      <select
        id={id}
        className="w-full rounded-xl border border-line bg-card px-3.5 py-2.5 text-sm text-ink transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
        {...props}
      >
        {children}
      </select>
    </div>
  );
}
