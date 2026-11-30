import { Link } from 'react-router-dom';
import { FiUserMinus } from 'react-icons/fi';
import Badge from '../common/Badge.jsx';
import { roleLabel, roleTone } from '../projects/ProjectCard.jsx';
import { canRemoveMember } from '../../utils/permissions.js';
import { formatDueDate } from '../../utils/dates.js';

// The projects you share with this person. Where your role allows it,
// you can change their role or remove them right here.
export default function MemberProjects({ username, projects, onChangeRole, onRemove }) {
  return (
    <ul className="divide-y divide-line">
      {projects.map((project) => {
        const canChangeRole = project.myRole === 'owner' && project.theirRole !== 'owner';
        const canRemove = canRemoveMember(project.myRole, project.theirRole);

        return (
          <li key={project._id} className="flex flex-wrap items-center gap-3 py-3">
            <div className="min-w-0 flex-1">
              <Link
                to={`/projects/${project._id}`}
                className="break-words font-bold text-ink hover:text-primary hover:underline"
              >
                {project.projectName}
              </Link>
              <p className="text-sm text-muted">
                Ends {formatDueDate(project.endDate)} · Your role: {roleLabel[project.myRole]}
              </p>
            </div>

            {canChangeRole ? (
              <select
                aria-label={`Role of ${username} in ${project.projectName}`}
                value={project.theirRole}
                onChange={(e) => onChangeRole(project, e.target.value)}
                className="rounded-xl border border-line bg-card px-3 py-1.5 text-sm font-semibold text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
              >
                <option value="member">Member</option>
                <option value="manager">Manager</option>
              </select>
            ) : (
              <Badge tone={roleTone[project.theirRole]}>{roleLabel[project.theirRole]}</Badge>
            )}

            {canRemove && (
              <button
                onClick={() => onRemove(project)}
                aria-label={`Remove ${username} from ${project.projectName}`}
                title={`Remove ${username} from ${project.projectName}`}
                className="rounded-lg p-2 text-muted transition-colors hover:bg-danger/10 hover:text-danger"
              >
                <FiUserMinus size={17} />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
