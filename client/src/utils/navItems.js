import {
  FiGrid,
  FiCpu,
  FiCheckSquare,
  FiFolder,
  FiUsers,
  FiClipboard,
  FiMessageSquare,
  FiCalendar,
  FiBarChart2,
  FiSettings,
} from 'react-icons/fi';

// The 10 modules. The sidebar and the page title both read this list.
export const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: FiGrid },
  { path: '/ai-assistant', label: 'AI Assistant', icon: FiCpu, ai: true },
  { path: '/todo', label: 'My To-Do', icon: FiCheckSquare },
  { path: '/projects', label: 'Projects', icon: FiFolder },
  { path: '/team', label: 'Team Management', icon: FiUsers },
  { path: '/tasks', label: 'Task Assignment', icon: FiClipboard },
  { path: '/messages', label: 'Messages', icon: FiMessageSquare },
  { path: '/calendar', label: 'Calendar', icon: FiCalendar },
  { path: '/analytics', label: 'Analytics', icon: FiBarChart2 },
  { path: '/settings', label: 'Settings', icon: FiSettings },
];
