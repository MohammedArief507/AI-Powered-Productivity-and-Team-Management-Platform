import Project from '../models/Project.js';
import ApiError from '../utils/ApiError.js';

// Finds a project AND the logged-in user's membership in it.
// Returns null when the project does not exist or the user is not a member.
export const findMembership = async (projectId, userId) => {
  const project = await Project.findById(projectId);
  const membership = project?.members.find((m) => String(m.user) === String(userId));
  return project && membership ? { project, membership } : null;
};

// Same, but throws a 404 so controllers can use it in one line
export const getProjectMembership = async (projectId, userId) => {
  const result = await findMembership(projectId, userId);
  if (!result) throw new ApiError(404, 'Project not found');
  return result;
};

export const isMember = (project, userId) =>
  project.members.some((m) => String(m.user) === String(userId));
