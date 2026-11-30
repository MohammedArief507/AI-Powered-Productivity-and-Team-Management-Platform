import Project from '../models/Project.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

// Checks that the logged-in user belongs to the project (and has the right role).
//
//   projectAccess()                  any member
//   projectAccess('owner')           owner only
//   projectAccess('owner', 'manager')
//
// On success it adds req.project and req.membership for the controller to use.
const projectAccess = (...allowedRoles) =>
  asyncHandler(async (req, res, next) => {
    const project = await Project.findById(req.params.id);
    const membership = project?.members.find((m) => String(m.user) === String(req.user._id));

    // Same answer for "does not exist" and "not yours", so nobody can probe for project ids
    if (!project || !membership) {
      throw new ApiError(404, 'Project not found');
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(membership.role)) {
      throw new ApiError(403, 'You do not have permission to do this in this project');
    }

    req.project = project;
    req.membership = membership;
    next();
  });

export default projectAccess;
