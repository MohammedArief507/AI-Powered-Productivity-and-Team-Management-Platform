import { useCallback, useEffect, useState } from 'react';
import { FiAlertCircle } from 'react-icons/fi';
import Button from '../components/common/Button.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import Spinner from '../components/common/Spinner.jsx';
import SummaryCard from '../components/analytics/SummaryCard.jsx';
import StatusDonut from '../components/analytics/StatusDonut.jsx';
import WeeklyTrendChart from '../components/analytics/WeeklyTrendChart.jsx';
import PriorityChart from '../components/analytics/PriorityChart.jsx';
import ProjectCompletionChart from '../components/analytics/ProjectCompletionChart.jsx';
import TeamProgressChart from '../components/analytics/TeamProgressChart.jsx';
import MemberChart from '../components/analytics/MemberChart.jsx';
import { getAnalytics } from '../services/analyticsApi.js';
import { getErrorMessage } from '../utils/errors.js';

export default function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await getAnalytics();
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
        title="Could not load your analytics"
        description={error}
        action={<Button onClick={load}>Try again</Button>}
      />
    );
  }

  return (
    <div className="space-y-5">
      <p className="text-muted">
        Calculated from your to-dos, the project tasks assigned to you, and the projects you belong to.
      </p>

      <SummaryCard summary={data.summary} />

      <div className="grid gap-5 lg:grid-cols-3">
        <StatusDonut split={data.statusSplit} />
        <WeeklyTrendChart weeks={data.weeks} className="lg:col-span-2" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <PriorityChart priority={data.priority} />
        <ProjectCompletionChart projects={data.projects} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <TeamProgressChart projects={data.projects} />
        <MemberChart members={data.members} />
      </div>
    </div>
  );
}
