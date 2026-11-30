import { Link } from 'react-router-dom';
import Badge from '../common/Badge.jsx';
import { roleLabel } from '../projects/ProjectCard.jsx';

const MAX_PROJECTS_SHOWN = 2;

export default function TeamMemberCard({ person }) {
  const { user, projects, taskStats } = person;
  const shown = projects.slice(0, MAX_PROJECTS_SHOWN);
  const extra = projects.length - shown.length;

  return (
    <Link
      to={`/team/${user._id}`}
      className="flex flex-col rounded-2xl border border-line bg-card p-5 transition-colors hover:border-primary"
    >
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-extrabold text-on-primary">
          {user.username[0].toUpperCase()}
        </span>
        <div className="min-w-0">
          <h3 className="truncate text-base font-extrabold text-ink">{user.username}</h3>
          <p className="truncate text-sm text-muted">{user.uid}</p>
        </div>
      </div>

      <p className="mt-3 truncate text-sm text-muted">{user.email}</p>

      <div className="mt-3 flex flex-wrap gap-2">
        {shown.map((project) => (
          <Badge key={project._id}>
            {project.projectName} ({roleLabel[project.role]})
          </Badge>
        ))}
        {extra > 0 && <Badge>+{extra} more</Badge>}
      </div>

      <p className="mt-4 text-sm font-semibold text-ink">
        {taskStats.open} open, {taskStats.completed} completed
        <span className="font-normal text-muted"> in shared projects</span>
      </p>
    </Link>
  );
}
