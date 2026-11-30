import { Link } from 'react-router-dom';
import ProgressBar from '../common/ProgressBar.jsx';
import { formatDueDate } from '../../utils/dates.js';

export default function ProjectProgressList({ projects }) {
  if (projects.length === 0) {
    return (
      <p className="py-6 text-sm text-muted">
        You are not in any project yet.{' '}
        <Link to="/projects" className="font-semibold text-primary hover:underline">
          Create one
        </Link>{' '}
        to track progress here.
      </p>
    );
  }

  return (
    <ul className="space-y-4">
      {projects.map((project) => (
        <li key={project._id}>
          <Link to={`/projects/${project._id}`} className="block rounded-xl transition-colors hover:text-primary">
            <div className="mb-1.5 flex items-baseline justify-between gap-3">
              <p className="truncate text-sm font-bold text-ink">{project.projectName}</p>
              <p className="shrink-0 text-sm font-semibold text-ink">{project.progress}%</p>
            </div>
            <ProgressBar value={project.progress} label={`${project.projectName} progress`} />
            <p className="mt-1 text-xs text-muted">
              {project.completed} of {project.total} tasks done · Ends {formatDueDate(project.endDate)}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
