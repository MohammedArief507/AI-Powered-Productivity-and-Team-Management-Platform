import { Link } from 'react-router-dom';
import { FiUsers, FiCalendar } from 'react-icons/fi';
import Badge from '../common/Badge.jsx';
import ProgressBar from '../common/ProgressBar.jsx';
import { getDeadlineInfo } from '../../utils/dates.js';

export const roleLabel = { owner: 'Owner', manager: 'Manager', member: 'Member' };
export const roleTone = { owner: 'success', manager: 'info', member: 'neutral' };

export default function ProjectCard({ project, today }) {
  const deadline = getDeadlineInfo(project, today);
  const { stats } = project;

  return (
    <Link
      to={`/projects/${project._id}`}
      className="flex flex-col rounded-2xl border border-line bg-card p-5 transition-colors hover:border-primary"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="break-words text-lg font-extrabold text-ink">{project.projectName}</h3>
        <Badge tone={roleTone[project.myRole]}>{roleLabel[project.myRole]}</Badge>
      </div>

      <p className="mt-1 line-clamp-2 min-h-[2.5rem] break-words text-sm text-muted">
        {project.description || 'No description'}
      </p>

      <div className="mt-4">
        <div className="mb-1.5 flex justify-between text-sm">
          <span className="font-semibold text-ink">{stats.progress}% complete</span>
          <span className="text-muted">
            {stats.completed} of {stats.total} tasks
          </span>
        </div>
        <ProgressBar value={stats.progress} label={`${project.projectName} progress`} />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Badge icon={FiUsers}>
          {project.memberCount} {project.memberCount === 1 ? 'member' : 'members'}
        </Badge>
        <Badge tone={deadline.tone} icon={FiCalendar}>
          {deadline.text}
        </Badge>
      </div>
    </Link>
  );
}
