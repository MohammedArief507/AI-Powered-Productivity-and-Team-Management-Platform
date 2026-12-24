import { useTheme } from '../../context/ThemeContext.jsx';

// Small previews drawn with fixed colours, so each one always looks like its own theme
const options = [
  { value: 'light', label: 'Light', page: '#EFF3F1', sidebar: '#01A863', card: '#FFFFFF', line: '#DCE8E2' },
  { value: 'dark', label: 'Dark', page: '#071210', sidebar: '#081F17', card: '#0E2A1F', line: '#174333' },
];

export default function AppearanceSettings() {
  const { theme, setTheme } = useTheme();

  return (
    <fieldset>
      <legend className="sr-only">Theme</legend>
      <div className="grid grid-cols-2 gap-3">
        {options.map((option) => (
          <label key={option.value} className="relative block cursor-pointer">
            <input
              type="radio"
              name="theme"
              value={option.value}
              checked={theme === option.value}
              onChange={() => setTheme(option.value)}
              className="peer sr-only"
            />
            <span className="block rounded-xl border-2 border-line p-3 transition-colors peer-checked:border-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary/40">
              <span
                aria-hidden="true"
                className="flex h-16 overflow-hidden rounded-lg border"
                style={{ background: option.page, borderColor: option.line }}
              >
                <span className="w-1/4" style={{ background: option.sidebar }} />
                <span className="m-2 flex-1 rounded-md" style={{ background: option.card, border: `1px solid ${option.line}` }} />
              </span>
              <span className="mt-2 block text-sm font-bold text-ink">{option.label}</span>
            </span>
          </label>
        ))}
      </div>
      <p className="mt-3 text-sm text-muted">Your choice is saved to your account, so it follows you to other devices.</p>
    </fieldset>
  );
}
