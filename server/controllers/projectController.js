import Project from '../models/Project.js';
import Task from '../models/Task.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

const MEMBER_FIELDS = 'username email uid profile.fullName';

// ----- Helpers -----

// Counts tasks by status and works out the completion percentage
const buildStats = (tasks) => {
  const stats = { total: tasks.length, todo: 0, inProgress: 0, completed: 0, progress: 0 };
  tasks.forEach((task) => {
    if (task.status === 'completed') stats.completed += 1;
    else if (task.status === 'in_progress') stats.inProgress += 1;
    else stats.todo += 1;
  });
  stats.progress = stats.total === 0 ? 0 : Math.round((stats.completed / stats.total) * 100);
  return stats;
};

const roleOf = (project, userId) =>
  project.members.find((m) => String(m.user) === String(userId))?.role;

// ----- Projects -----

// GET /api/projects   (only projects the user belongs to)
export const getProjects = asyncHandler(async (req, res) => {
  const projects = await Project.find({ 'members.user': req.user._id }).sort({ createdAt: -1 });

  // One query for the tasks of all these projects, then count in JavaScript
  const tasks = await Task.find({ projectId: { $in: projects.map((p) => p._id) } })
    .select('projectId status')
    .lean();

  const result = projects.map((project) => {
    const projectTasks = tasks.filter((t) => String(t.projectId) === String(project._id));
    return {
      ...project.toJSON(),
      members: undefined, // the list page only needs the number
      memberCount: project.members.length,
      myRole: roleOf(project, req.user._id),
      stats: buildStats(projectTasks),
    };
  });

  res.json({ success: true, projects: result });
});

// POST /api/projects
export const createProject = asyncHandler(async (req, res) => {
  const { projectName, description, startDate, endDate } = req.body;

  const project = await Project.create({
    projectName,
    description,
    startDate,
    endDate,
    createdBy: req.user._id,
    members: [{ user: req.user._id, role: 'owner' }], // the creator is the owner
  });

  res.status(201).json({ success: true, project });
});

// GET /api/projects/:id   (any member)
export const getProject = asyncHandler(async (req, res) => {
  const project = req.project;
  await project.populate('members.user', MEMBER_FIELDS);

  const tasks = await Task.find({ projectId: project._id }).select('status').lean();

  res.json({
    success: true,
    project: {
      ...project.toJSON(),
      myRole: req.membership.role,
      stats: buildStats(tasks),
    },
  });
});

// PUT /api/projects/:id   (owner or manager)
export const updateProject = asyncHandler(async (req, res) => {
  const project = req.project;
  const { projectName, description, startDate, endDate } = req.body ?? {};

  if (projectName !== undefined) project.projectName = projectName;
  if (description !== undefined) project.description = description;
  if (startDate !== undefined) project.startDate = startDate;
  if (endDate !== undefined) project.endDate = endDate;

  await project.save();
  res.json({ success: true, project });
});

// DELETE /api/projects/:id   (owner only)
export const deleteProject = asyncHandler(async (req, res) => {
  await Task.deleteMany({ projectId: req.project._id });
  await Message.deleteMany({ projectId: req.project._id });
  await req.project.deleteOne();
  res.json({ success: true, message: 'Project deleted' });
});

// GET /api/projects/:id/tasks   (any member, read only)
export const getProjectTasks = asyncHandler(async (req, res) => {
  const tasks = await Task.find({ projectId: req.project._id })
    .populate('assignedTo', 'username uid')
    .sort({ createdAt: -1 });

  res.json({ success: true, tasks });
});

// ----- Members -----

// POST /api/projects/:id/members   (owner or manager)
// Body: { identifier: "UH-7K2M9Q" or "name@example.com", role: "member" | "manager" }
export const addMember = asyncHandler(async (req, res) => {
  const project = req.project;
  const { identifier, role = 'member' } = req.body;

  // Only the owner can create managers
  if (role !== 'member' && req.membership.role !== 'owner') {
    throw new ApiError(403, 'Only the project owner can add managers');
  }

  const value = identifier.trim();
  const query = value.includes('@') ? { email: value.toLowerCase() } : { uid: value.toUpperCase() };
  const user = await User.findOne(query);
  if (!user) {
    throw new ApiError(404, 'No registered user found with that User ID or email');
  }

  if (roleOf(project, user._id)) {
    throw new ApiError(409, `${user.username} is already in this project`);
  }

  project.members.push({ user: user._id, role });
  await project.save();
  await project.populate('members.user', MEMBER_FIELDS);

  res.status(201).json({
    success: true,
    message: `${user.username} was added to the project`,
    members: project.members,
  });
});

// PATCH /api/projects/:id/members/:userId   (owner only)
// Body: { role: "manager" | "member" }
export const changeMemberRole = asyncHandler(async (req, res) => {
  const project = req.project;
  const member = project.members.find((m) => String(m.user) === req.params.userId);

  if (!member) throw new ApiError(404, 'That person is not in this project');
  if (member.role === 'owner') throw new ApiError(400, "The owner's role cannot be changed");

  member.role = req.body.role;
  await project.save();
  await project.populate('members.user', MEMBER_FIELDS);

  res.json({ success: true, members: project.members });
});

// DELETE /api/projects/:id/members/:userId   (see the rules below)
export const removeMember = asyncHandler(async (req, res) => {
  const project = req.project;
  const targetId = req.params.userId;
  const target = project.members.find((m) => String(m.user) === targetId);
  const isSelf = targetId === String(req.user._id);
  const myRole = req.membership.role;

  if (!target) throw new ApiError(404, 'That person is not in this project');

  if (target.role === 'owner') {
    throw new ApiError(400, 'The owner cannot be removed. Delete the project instead.');
  }

  // Anyone may leave. Removing someone else needs a higher role.
  if (!isSelf) {
    if (myRole === 'member') {
      throw new ApiError(403, 'You do not have permission to remove members');
    }
    if (myRole === 'manager' && target.role !== 'member') {
      throw new ApiError(403, 'Managers can only remove regular members');
    }
  }

  project.members = project.members.filter((m) => String(m.user) !== targetId);
  await project.save();

  // Their tasks in this project become unassigned instead of pointing at someone who left
  await Task.updateMany({ projectId: project._id, assignedTo: targetId }, { assignedTo: null });

  res.json({
    success: true,
    message: isSelf ? 'You left the project' : 'Member removed from the project',
  });
});
