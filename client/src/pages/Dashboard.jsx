import { useCallback, useEffect, useState } from 'react';
import { FiCopy, FiList, FiCheckCircle, FiClock, FiAlertTriangle, FiFolder, FiAlertCircle } from 'react-icons/fi';
import Button from '../components/common/Button.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import Spinner from '../components/common/Spinner.jsx';
import StatCard from '../components/dashboard/StatCard.jsx';
import WeeklyChart from '../components/dashboard/WeeklyChart.jsx';
import UpcomingDeadlines from '../components/dashboard/UpcomingDeadlines.jsx';
import ProjectProgressList from '../components/dashboard/ProjectProgressList.jsx';
import RecentActivity from '../components/dashboard/RecentActivity.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getDashboard } from '../services/dashboardApi.js';
import { getErrorMessage } from '../utils/errors.js';

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

function Panel({ title, note, children, className = '' }) {
  return (
    <section className={`rounded-2xl border border-line bg-card p-5 ${className}`}>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-base font-bold text-ink">{title}</h3>
        {note && <p className="text-sm text-muted">{note}</p>}
      </div>
      {children}
    </section>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const toast = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await getDashboard();
      setData(res.data);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const copyUid = async () => {
    try {
      await navigator.clipboard.writeText(user.uid);
      toast.success('User ID copied.');
    } catch {
      toast.error('Could not copy. Select the ID and copy it manually.');
    }
  };

  const renderBody = () => {
    if (loading) {
      return (
        <div className="flex justify-center py-20 text-primary">
          <Spinner size={36} />
        </div>
      );
    }

    if (error) {
      return (
        <EmptyState
          icon={FiAlertCircle}
          title="Could not load the dashboard"
          description={error}
          action={<Button onClick={load}>Try again</Button>}
        />
      );
    }

    const { stats, weekly, weeklyTotal, upcoming, projects, activity } = data;
    const donePercent = stats.totalTasks === 0 ? 0 : Math.round((stats.completed / stats.totalTasks) * 100);

    return (
      <>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-5">
          <StatCard
            label="Total tasks"
            value={stats.totalTasks}
            note={`${stats.personal.total} personal, ${stats.assigned.total} from projects`}
            icon={FiList}
            tone="primary"
          />
          <StatCard
            label="Completed"
            value={stats.completed}
            note={`${donePercent}% of all tasks`}
            icon={FiCheckCircle}
            tone="success"
          />
          <StatCard label="Pending" value={stats.pending} note="Not completed yet" icon={FiClock} tone="warning" />
          <StatCard
            label="Overdue"
            value={stats.overdue}
            note={stats.overdue > 0 ? 'Past their deadline' : 'Nothing is late'}
            icon={FiAlertTriangle}
            tone="danger"
          />
          <StatCard
            label="Projects"
            value={stats.totalProjects}
            note={stats.totalProjects === 1 ? 'You are in 1 project' : `You are in ${stats.totalProjects} projects`}
            icon={FiFolder}
            tone="info"
          />
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <Panel
            title="Weekly productivity"
            note={`${weeklyTotal} completed in the last 7 days`}
            className="lg:col-span-2"
          >
            <WeeklyChart weekly={weekly} total={weeklyTotal} />
          </Panel>
          <Panel title="Upcoming deadlines">
            <UpcomingDeadlines items={upcoming} />
          </Panel>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="Project progress">
            <ProjectProgressList projects={projects} />
          </Panel>
          <Panel title="Recent activity">
            <RecentActivity events={activity} />
          </Panel>
        </div>
      </>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-ink sm:text-3xl">
            {greeting()}, {user.username}
          </h2>
          <p className="mt-1 text-muted">Here is where your work stands today.</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-line bg-card py-1.5 pl-3.5 pr-1.5">
          <span className="text-sm text-muted">Your User ID</span>
          <code className="text-sm font-bold tracking-wide text-ink">{user.uid}</code>
          <Button variant="secondary" onClick={copyUid} aria-label="Copy User ID" className="!px-2.5 !py-1.5">
            <FiCopy size={15} />
          </Button>
        </div>
      </div>

      {renderBody()}
    </div>
  );
}
