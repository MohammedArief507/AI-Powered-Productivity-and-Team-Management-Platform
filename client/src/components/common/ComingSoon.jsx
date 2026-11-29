import { FiTool } from 'react-icons/fi';

// Temporary page shown for modules we have not built yet.
// Each later step replaces one of these pages with the real module.
export default function ComingSoon({ title, step, description }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line bg-card px-6 py-16 text-center">
      <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/15 text-primary">
        <FiTool size={24} />
      </span>
      <h2 className="text-xl font-extrabold text-ink">{title}</h2>
      <p className="mt-2 max-w-md text-sm text-muted">{description}</p>
      <p className="mt-4 text-sm font-semibold text-ink">This module is built in Step {step}.</p>
    </div>
  );
}
