import Task from '../models/Task.js';
import Project from '../models/Project.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getProjectMembership, isMember } from '../services/projectService.js';
import { MANAGER_ROLES } from '../middleware/taskAccess.js';

const POPULATE = [
  { path: 'assignedTo', select: 'username uid' },
  { path: 'createdBy', select: 'username uid' },
  { path: 'projectId', select: 'projectName' },
];

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 };

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Adds two flags so the screen knows which buttons to show (the server checks again anyway)
const withFlags = (task, role, userId) => {
  const assigneeId = task.assignedTo?._id ?? task.assignedTo;
  const canManage = MANAGER_ROLES.includes(role);
  return {
    ...task.toJSON(),
    canManage,
    canUpdateStatus: canManage || (Boolean(assigneeId) && String(assigneeId) === String(userId)),
  };
};

const assertAssigneeIsMember = (project, userId) => {
  if (!isMember(project, userId)) {
    throw new ApiError(400, 'That person is not a member of this project');
  }
};

// ----- Sorting helpers -----
const byNewest = (a, b) => b.createdAt - a.createdAt;
const byDueDate = (a, b) => {
  if (!a.dueDate && !b.dueDate) return byNewest(a, b);
  if (!a.dueDate) return 1;
  if (!b.dueDate) return -1;
  return a.dueDate - b.dueDate || byNewest(a, b);
};
const byPriority = (a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || byDueDate(a, b);
const SORTERS = { newest: byNewest, due: byDueDate, priority: byPriority };

// GET /api/tasks?view=&projectId=&assignedTo=&status=&priority=&search=&sort=
//   view = all (default) | received (assigned to me) | assigned (created by me)
export const getTasks = asyncHandler(async (req, res) => {
  const { view, projectId, assignedTo, status, priority, search, sort } = req.query;
  const myId = req.user._id;

  // Only projects the user belongs to are ever searched
  const projects = await Project.find({ 'members.user': myId }).select('members');
  const roles = new Map(
    projects.map((p) => [String(p._id), p.members.find((m) => String(m.user) === String(myId)).role])
  );

  let projectIds = projects.map((p) => p._id);
  if (projectId) {
    if (!roles.has(projectId)) throw new ApiError(404, 'Project not found');
    projectIds = [projectId];
  }
  const scope = { projectId: { $in: projectIds } };

  // Filter for the list
  const filter = { ...scope };
  if (view === 'received') filter.assignedTo = myId;
  if (view === 'assigned') filter.createdBy = myId;
  if (assignedTo && view !== 'received') {
    filter.assignedTo = assignedTo === 'unassigned' ? null : assignedTo;
  }
  if (status) filter.status = status;
  if (priority) filter.priority = priority;

  const text = typeof search === 'string' ? search.trim().slice(0, 100) : '';
  if (text) {
    const pattern = new RegExp(escapeRegex(text), 'i');
    filter.$or = [{ title: pattern }, { description: pattern }];
  }

  const [tasks, all, received, assigned] = await Promise.all([
    Task.find(filter).populate(POPULATE),
    Task.countDocuments(scope),
    Task.countDocuments({ ...scope, assignedTo: myId }),
    Task.countDocuments({ ...scope, createdBy: myId }),
  ]);

  tasks.sort(SORTERS[sort] || byNewest);

  res.json({
    success: true,
    tasks: tasks.map((task) => withFlags(task, roles.get(String(task.projectId._id)), myId)),
    counts: { all, received, assigned },
  });
});

// GET /api/tasks/:id   (any member of the task's project)
export const getTask = asyncHandler(async (req, res) => {
  await req.task.populate(POPULATE);
  res.json({ success: true, task: withFlags(req.task, req.role, req.user._id) });
});

// POST /api/tasks   (project owner or manager)
export const createTask = asyncHandler(async (req, res) => {
  const { projectId, title, description, priority, dueDate, assignedTo } = req.body;

  const { project, membership } = await getProjectMembership(projectId, req.user._id);
  if (!MANAGER_ROLES.includes(membership.role)) {
    throw new ApiError(403, 'Only the project owner or a manager can create tasks');
  }
  if (assignedTo) assertAssigneeIsMember(project, assignedTo);

  const task = await Task.create({
    title,
    description,
    projectId: project._id,
    assignedTo: assignedTo || null,
    createdBy: req.user._id, // always from the verified token
    priority,
    dueDate: dueDate || null,
  });

  await task.populate(POPULATE);
  res.status(201).json({ success: true, task: withFlags(task, membership.role, req.user._id) });
});

// PUT /api/tasks/:id   (owner or manager: details and assignee)
export const updateTask = asyncHandler(async (req, res) => {
  if (!req.canManage) {
    throw new ApiError(403, 'Only the project owner or a manager can edit task details');
  }

  const task = req.task;
  const { title, description, priority, dueDate, assignedTo } = req.body ?? {};

  if (title !== undefined) task.title = title;
  if (description !== undefined) task.description = description;
  if (priority !== undefined) task.priority = priority;
  if (dueDate !== undefined) task.dueDate = dueDate || null;
  if (assignedTo !== undefined) {
    if (assignedTo) assertAssigneeIsMember(req.project, assignedTo);
    task.assignedTo = assignedTo || null;
  }

  await task.save();
  await task.populate(POPULATE);
  res.json({ success: true, task: withFlags(task, req.role, req.user._id) });
});

// PATCH /api/tasks/:id/status   (the assignee, or an owner or manager)
export const updateTaskStatus = asyncHandler(async (req, res) => {
  if (!req.canManage && !req.isAssignee) {
    throw new ApiError(403, 'Only the assignee, the project owner or a manager can change the status');
  }

  req.task.status = req.body.status;
  await req.task.save(); // the model sets or clears completedAt
  await req.task.populate(POPULATE);
  res.json({ success: true, task: withFlags(req.task, req.role, req.user._id) });
});

// DELETE /api/tasks/:id   (owner or manager)
export const deleteTask = asyncHandler(async (req, res) => {
  if (!req.canManage) {
    throw new ApiError(403, 'Only the project owner or a manager can delete tasks');
  }
  await req.task.deleteOne();
  res.json({ success: true, message: 'Task deleted' });
});
