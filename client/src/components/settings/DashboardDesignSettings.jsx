import { navItems } from '../../utils/navItems.js';
import { useDashboardDesign } from '../../context/DashboardDesignContext.jsx';

const designs = [
  { value: 'normal', label: 'Normal', description: 'Icons with menu names' },
  { value: 'modern', label: 'Modern', description: 'Compact, icon-only sidebar' },
];

function DashboardPreview({ modern }) {
  const previewItems = navItems.slice(0, 5);

  return (
    <div className="flex h-24 overflow-hidden rounded-lg border border-line bg-page">
      <div
        className={`flex shrink-0 flex-col items-center gap-1.5 bg-sidebar py-2 ${
          modern ? 'w-8' : 'w-12'
        }`}
      >
        {previewItems.map(({ path, label, icon: Icon }, index) => (
          <span
            key={path}
            title={label}
            className={`flex h-5 items-center ${
              modern ? 'w-5 justify-center rounded-md' : 'w-9 gap-1 px-1'
            } ${index === 0 ? 'bg-white/25 text-white' : 'text-white/75'}`}
          >
            <Icon size={11} />
            {!modern && index < 3 && (
              <span className="h-1 w-4 rounded bg-white/70" />
            )}
          </span>
        ))}
      </div>
      <div className="min-w-0 flex-1 p-2">
        <div className="mb-2 h-2 w-1/3 rounded bg-line" />
        <div className="grid grid-cols-2 gap-1.5">
          <div className="h-7 rounded bg-card shadow-sm" />
          <div className="h-7 rounded bg-card shadow-sm" />
          <div className="col-span-2 h-7 rounded bg-card shadow-sm" />
        </div>
      </div>
    </div>
  );
}

export default function DashboardDesignSettings() {
  const { dashboardDesign, setDashboardDesign } = useDashboardDesign();

  return (
    <fieldset>
      <legend className="sr-only">Dashboard design</legend>
      <div className="grid grid-cols-2 gap-3">
        {designs.map((design) => (
          <label key={design.value} className="relative block cursor-pointer">
            <input
              type="radio"
              name="dashboardDesign"
              value={design.value}
              checked={dashboardDesign === design.value}
              onChange={() => setDashboardDesign(design.value)}
              className="peer sr-only"
            />
            <span className="block rounded-xl border-2 border-line p-2.5 transition-colors peer-checked:border-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary/40 sm:p-3">
              <DashboardPreview modern={design.value === 'modern'} />
              <span className="mt-2 block text-sm font-bold text-ink">
                {design.label}
              </span>
              <span className="block text-xs text-muted">
                {design.description}
              </span>
            </span>
          </label>
        ))}
      </div>
      <p className="mt-3 text-sm text-muted">
        Your choice is saved to your account and applies to the sidebar immediately.
      </p>
    </fieldset>
  );
}
