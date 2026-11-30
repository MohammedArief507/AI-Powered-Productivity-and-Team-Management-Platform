import Task from '../models/Task.js';
import { findMembership } from '../services/projectService.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

// For routes like /api/tasks/:id
// Loads the task and checks the user belongs to the task's project.
// It adds to req: task, project, role, canManage, isAssignee
export const MANAGER_ROLES = ['owner', 'manager'];

const taskAccess = asyncHandler(async (req, res, next) => {
  const task = await Task.findById(req.params.id);
  const result = task ? await findMembership(task.projectId, req.user._id) : null;

  // Same answer for "does not exist" and "not yours", so nobody can probe for task ids
  if (!task || !result) {
    throw new ApiError(404, 'Task not found');
  }

  req.task = task;
  req.project = result.project;
  req.role = result.membership.role;
  req.canManage = MANAGER_ROLES.includes(req.role);
  req.isAssignee = Boolean(task.assignedTo) && String(task.assignedTo) === String(req.user._id);
  next();
});

export default taskAccess;
