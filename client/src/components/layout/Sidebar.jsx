import { NavLink, useNavigate } from 'react-router-dom';
import { FiLogOut, FiX } from 'react-icons/fi';
import hubIcon from '../../../ai-productivity-hub-icon.png';
import { navItems } from '../../utils/navItems.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useDashboardDesign } from '../../context/DashboardDesignContext.jsx';

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  const { dashboardDesign } = useDashboardDesign();
  const modern = dashboardDesign === 'modern';
  const toast = useToast();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    toast.info('You have been logged out.');
    navigate('/login');
  };

  return (
    <>
      {/* Dark overlay behind the menu on phones and tablets */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Main navigation"
        className={`sidebar fixed inset-y-0 left-0 z-40 flex ${
          modern ? 'w-20' : 'w-64'
        } flex-col bg-sidebar text-white transition-all duration-200 ${
          open ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0`}
      >
        <div
          className={`flex h-16 shrink-0 items-center ${
            modern ? 'justify-center px-2' : 'justify-between px-5'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <img
              src={hubIcon}
              alt=""
              className="h-9 w-9 rounded-xl object-contain"
            />
            <span
              className={
                modern ? 'hidden' : 'text-lg font-extrabold tracking-tight text-white'
              }
            >
              AI Productivity Hub
            </span>
          </div>
          <button
            onClick={onClose}
            aria-label="Close menu"
            className="rounded-lg p-1 text-white/90 hover:bg-white/10 lg:hidden"
          >
            <FiX size={22} />
          </button>
        </div>

        <nav
          className={`flex-1 overflow-y-auto ${
            modern
              ? 'sidebar-nav--modern space-y-2 px-2 py-4'
              : 'space-y-1 px-3 py-2'
          }`}
        >
          {navItems.map(({ path, label, icon: Icon, ai }) => (
            <NavLink
              key={path}
              to={path}
              onClick={onClose}
              title={modern ? label : undefined}
              aria-label={modern ? label : undefined}
              className={({ isActive }) =>
                modern
                  ? `relative mx-auto flex h-14 w-12 items-center justify-center rounded-full text-white transition-all duration-300 ease-out ${
                      isActive
                        ? 'bg-primary-hover shadow-sm'
                        : 'text-white/85 hover:scale-105 hover:text-white'
                    }`
                  : `flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-semibold transition-colors ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'text-white/85 hover:bg-white/10 hover:text-white'
                    }`
              }
            >
              <Icon size={19} />
              <span className={modern ? 'sr-only' : ''}>{label}</span>
              {ai && !modern && (
                <span className="ml-auto rounded-md bg-ai px-1.5 py-0.5 text-[11px] font-bold text-white">
                  AI
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="shrink-0 border-t border-white/15 p-3">
          <div
            className={`flex rounded-xl px-2 py-2 ${
              modern ? 'flex-col items-center gap-2' : 'items-center gap-3'
            }`}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-sm font-extrabold text-primary">
              {user?.username?.[0]?.toUpperCase()}
            </span>
            <div className={`min-w-0 flex-1 ${modern ? 'hidden' : ''}`}>
              <p className="truncate text-sm font-bold">{user?.username}</p>
              <p className="truncate text-xs text-white/75">{user?.uid}</p>
            </div>
            <button
              onClick={handleLogout}
              aria-label="Log out"
              title="Log out"
              className={`rounded-lg p-2 text-white/90 transition-colors hover:bg-white/10 ${
                modern ? '' : 'ml-auto'
              }`}
            >
              <FiLogOut size={18} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
