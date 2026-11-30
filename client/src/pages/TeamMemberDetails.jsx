import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FiArrowLeft, FiAlertCircle } from 'react-icons/fi';
import Button from '../components/common/Button.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import Spinner from '../components/common/Spinner.jsx';
import MemberProjects from '../components/team/MemberProjects.jsx';
import MemberTaskList from '../components/team/MemberTaskList.jsx';
import ActivityList from '../components/team/ActivityList.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getTeamMember } from '../services/teamApi.js';
import { changeMemberRole, removeMember } from '../services/projectApi.js';
import { getErrorMessage } from '../utils/errors.js';

export default function TeamMemberDetails() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [removing, setRemoving] = useState(null); // the project to remove this person from
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await getTeamMember(userId);
      setData(res.data);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  const handleChangeRole = async (project, role) => {
    try {
      await changeMemberRole(project._id, userId, role);
      toast.success(`${data.member.username} is now a ${role} in ${project.projectName}.`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
    load(); // reload so the drop-down always shows the real role
  };

  const handleRemove = async () => {
    setBusy(true);
    try {
      await removeMember(removing._id, userId);
      toast.success(`${data.member.username} was removed from ${removing.projectName}.`);
      setRemoving(null);
      // If that was the last project we shared, this person is no longer on the team
      if (data.sharedProjects.length === 1) {
        navigate('/team');
        return;
      }
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20 text-primary">
        <Spinner size={36} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <EmptyState
        icon={FiAlertCircle}
        title="Could not open this profile"
        description={error || 'Team member not found'}
        action={
          <Link to="/team">
            <Button>Back to team</Button>
          </Link>
        }
      />
    );
  }

  const { member, sharedProjects, tasks, stats, activity } = data;

  return (
    <div className="space-y-5">
      <Link to="/team" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
        <FiArrowLeft size={16} />
        All teammates
      </Link>

      {/* Profile */}
      <section className="rounded-2xl border border-line bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary text-2xl font-extrabold text-on-primary">
            {member.username[0].toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="break-words text-2xl font-extrabold text-ink">{member.username}</h2>
            {member.profile?.fullName && <p className="font-semibold text-ink">{member.profile.fullName}</p>}
            <p className="break-all text-sm text-muted">
              {member.uid} · {member.email}
            </p>
          </div>
        </div>
        {member.profile?.bio && <p className="mt-4 whitespace-pre-line break-words text-muted">{member.profile.bio}</p>}

        <dl className="mt-5 grid grid-cols-3 gap-3 text-center">
          {[
            ['Assigned', stats.assigned],
            ['Open', stats.open],
            ['Completed', stats.completed],
          ].map(([label, count]) => (
            <div key={label} className="rounded-xl bg-page px-2 py-3">
              <dd className="text-xl font-extrabold text-ink">{count}</dd>
              <dt className="text-sm text-muted">{label}</dt>
            </div>
          ))}
        </dl>
      </section>

      {/* Shared projects (with membership controls) */}
      <section className="rounded-2xl border border-line bg-card p-5 sm:p-6">
        <h3 className="mb-1 text-base font-bold text-ink">Projects together ({sharedProjects.length})</h3>
        <MemberProjects
          username={member.username}
          projects={sharedProjects}
          onChangeRole={handleChangeRole}
          onRemove={setRemoving}
        />
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-line bg-card p-5 sm:p-6">
          <h3 className="mb-1 text-base font-bold text-ink">Tasks ({tasks.length})</h3>
          <MemberTaskList tasks={tasks} />
        </section>

        <section className="rounded-2xl border border-line bg-card p-5 sm:p-6">
          <h3 className="mb-3 text-base font-bold text-ink">Recent activity</h3>
          <ActivityList events={activity} />
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(removing)}
        title={removing ? `Remove ${member.username}?` : ''}
        message={
          removing
            ? `${member.username} will lose access to "${removing.projectName}". Their tasks in that project become unassigned.`
            : ''
        }
        confirmLabel="Remove"
        loading={busy}
        onConfirm={handleRemove}
        onCancel={() => setRemoving(null)}
      />
    </div>
  );
}
