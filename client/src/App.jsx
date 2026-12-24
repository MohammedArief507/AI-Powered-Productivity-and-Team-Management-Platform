import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/layout/ProtectedRoute.jsx';
import PublicRoute from './components/layout/PublicRoute.jsx';
import AppLayout from './components/layout/AppLayout.jsx';
import Spinner from './components/common/Spinner.jsx';

// The two entry pages are loaded straight away.
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';

// Every other page is downloaded only when it is opened. This keeps the first
// load fast (the charts library, for example, is only needed on two pages).
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const AIAssistant = lazy(() => import('./pages/AIAssistant.jsx'));
const Todo = lazy(() => import('./pages/Todo.jsx'));
const Projects = lazy(() => import('./pages/Projects.jsx'));
const ProjectDetails = lazy(() => import('./pages/ProjectDetails.jsx'));
const TeamManagement = lazy(() => import('./pages/TeamManagement.jsx'));
const TeamMemberDetails = lazy(() => import('./pages/TeamMemberDetails.jsx'));
const TaskAssignment = lazy(() => import('./pages/TaskAssignment.jsx'));
const Messages = lazy(() => import('./pages/Messages.jsx'));
const Calendar = lazy(() => import('./pages/Calendar.jsx'));
const Analytics = lazy(() => import('./pages/Analytics.jsx'));
const Settings = lazy(() => import('./pages/Settings.jsx'));

// Shown for a moment while a page is being downloaded
const page = (Component) => (
  <Suspense
    fallback={
      <div className="flex justify-center py-20 text-primary">
        <Spinner size={36} />
      </div>
    }
  >
    <Component />
  </Suspense>
);

export default function App() {
  return (
    <Routes>
      {/* Pages for visitors who are not logged in */}
      <Route element={<PublicRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

      {/* Pages that need login. They all share the sidebar layout */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={page(Dashboard)} />
          <Route path="/ai-assistant" element={page(AIAssistant)} />
          <Route path="/todo" element={page(Todo)} />
          <Route path="/projects" element={page(Projects)} />
          <Route path="/projects/:id" element={page(ProjectDetails)} />
          <Route path="/team" element={page(TeamManagement)} />
          <Route path="/team/:userId" element={page(TeamMemberDetails)} />
          <Route path="/tasks" element={page(TaskAssignment)} />
          <Route path="/messages" element={page(Messages)} />
          <Route path="/calendar" element={page(Calendar)} />
          <Route path="/analytics" element={page(Analytics)} />
          <Route path="/settings" element={page(Settings)} />
        </Route>
      </Route>

      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
