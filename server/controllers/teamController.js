import Project from '../models/Project.js';
import Task from '../models/Task.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

// Only these fields of another user are ever shared with teammates
const USER_FIELDS = 'username email uid profile.fullName profile.bio';

// All projects the logged-in user belongs to, with member details filled in
const loadMyProjects = (userId) =>
  Project.find({ 'members.user': userId }).populate('members.user', USER_FIELDS);

const findMember = (project, userId) =>
  project.members.find((m) => String(m.user._id) === String(userId));

// GET /api/team?projectId=&search=
// Everyone who shares at least one project with me (not including me).
export const getTeam = asyncHandler(async (req, res) => {
  const { projectId, search } = req.query;
  const myId = String(req.user._id);

  let projects = await loadMyProjects(req.user._id);

  // Optional: only look at one project (it must be one of mine)
  if (projectId) {
    projects = projects.filter((p) => String(p._id) === projectId);
    if (projects.length === 0) throw new ApiError(404, 'Project not found');
  }

  // Build one entry per person, listing the projects we share
  const people = new Map();
  projects.forEach((project) => {
    project.members.forEach((member) => {
      const id = String(member.user._id);
      if (id === myId) return;
      if (!people.has(id)) people.set(id, { user: member.user, projects: [] });
      people.get(id).projects.push({
        _id: project._id,
        projectName: project.projectName,
        role: member.role,
      });
    });
  });

  // Count each person's tasks inside these shared projects
  const tasks = await Task.find({
    projectId: { $in: projects.map((p) => p._id) },
    assignedTo: { $ne: null },
  })
    .select('assignedTo status')
    .lean();

  let team = [...people.values()].map((person) => {
    const mine = tasks.filter((t) => String(t.assignedTo) === String(person.user._id));
    const completed = mine.filter((t) => t.status === 'completed').length;
    return {
      user: person.user,
      projects: person.projects,
      taskStats: { open: mine.length - completed, completed },
    };
  });

  const text = typeof search === 'string' ? search.trim().toLowerCase() : '';
  if (text) {
    team = team.filter(({ user }) =>
      [user.username, user.uid, user.email, user.profile?.fullName].some(
        (value) => value && value.toLowerCase().includes(text)
      )
    );
  }

  team.sort((a, b) => a.user.username.toLowerCase().localeCompare(b.user.username.toLowerCase()));

  res.json({ success: true, team });
});

// GET /api/team/:userId
// Details of one teammate. Only works if we share at least one project.
export const getTeamMember = asyncHandler(async (req, res) => {
  const targetId = req.params.userId;

  const myProjects = await loadMyProjects(req.user._id);
  const shared = myProjects.filter((p) => findMember(p, targetId));

  // Same answer for "no such user" and "not on your team"
  if (shared.length === 0) throw new ApiError(404, 'Team member not found');

  const person = findMember(shared[0], targetId).user;
  const sharedIds = shared.map((p) => p._id);

  // Only tasks inside projects we share are visible
  const [assigned, created] = await Promise.all([
    Task.find({ projectId: { $in: sharedIds }, assignedTo: targetId })
      .populate('projectId', 'projectName')
      .sort({ updatedAt: -1 }),
    Task.find({ projectId: { $in: sharedIds }, createdBy: targetId }).populate('projectId', 'projectName'),
  ]);

  const sharedProjects = shared.map((project) => ({
    _id: project._id,
    projectName: project.projectName,
    endDate: project.endDate,
    theirRole: findMember(project, targetId).role,
    myRole: findMember(project, req.user._id).role,
  }));

  // Activity is built only from things we really recorded
  const events = [];
  shared.forEach((project) => {
    const member = findMember(project, targetId);
    events.push({
      type: member.role === 'owner' ? 'project_created' : 'joined',
      date: member.addedAt,
      projectName: project.projectName,
    });
  });
  created.forEach((task) => {
    events.push({
      type: 'task_created',
      date: task.createdAt,
      projectName: task.projectId?.projectName,
      taskTitle: task.title,
    });
  });
  assigned
    .filter((task) => task.status === 'completed' && task.completedAt)
    .forEach((task) => {
      events.push({
        type: 'task_completed',
        date: task.completedAt,
        projectName: task.projectId?.projectName,
        taskTitle: task.title,
      });
    });
  events.sort((a, b) => b.date - a.date);

  const completed = assigned.filter((t) => t.status === 'completed').length;

  res.json({
    success: true,
    member: person,
    sharedProjects,
    tasks: assigned,
    stats: { assigned: assigned.length, open: assigned.length - completed, completed },
    activity: events.slice(0, 15),
  });
});
