import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';
import useThemeSync from '../../hooks/useThemeSync.js';

// The frame around every page after login: sidebar + top bar + page content
export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  useThemeSync(); // saves the theme choice to the user's account

  return (
    <div className="min-h-screen bg-page text-ink">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="lg:pl-64">
        <Topbar onMenu={() => setMenuOpen(true)} />
        <main className="mx-auto max-w-7xl p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
