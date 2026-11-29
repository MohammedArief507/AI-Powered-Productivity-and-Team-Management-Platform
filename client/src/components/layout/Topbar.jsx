import { useLocation } from 'react-router-dom';
import { FiMenu, FiMoon, FiSun } from 'react-icons/fi';
import { navItems } from '../../utils/navItems.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';

export default function Topbar({ onMenu }) {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const title = navItems.find((item) => pathname.startsWith(item.path))?.label || 'AI Productivity Hub';

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-page/90 px-4 backdrop-blur sm:px-6">
      <button
        onClick={onMenu}
        aria-label="Open menu"
        className="rounded-lg p-2 text-ink hover:bg-card lg:hidden"
      >
        <FiMenu size={22} />
      </button>

      <h1 className="text-lg font-extrabold text-ink">{title}</h1>

      <div className="ml-auto flex items-center gap-2">
        <button
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-card text-ink transition-colors hover:border-primary hover:text-primary"
        >
          {theme === 'dark' ? <FiSun size={18} /> : <FiMoon size={18} />}
        </button>

        <div className="flex items-center gap-2 rounded-xl border border-line bg-card py-1.5 pl-1.5 pr-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-sm font-extrabold text-on-primary">
            {user?.username?.[0]?.toUpperCase()}
          </span>
          <span className="hidden max-w-[10rem] truncate text-sm font-semibold text-ink sm:block">
            {user?.username}
          </span>
        </div>
      </div>
    </header>
  );
}
