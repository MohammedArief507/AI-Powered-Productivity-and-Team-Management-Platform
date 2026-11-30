import Project from '../models/Project.js';
import Task from '../models/Task.js';
import Todo from '../models/Todo.js';
import User from '../models/User.js';

const DAY = 86400000;

// "2026-11-29" -> the start of that day (UTC). Due dates are stored this way.
const startOfDay = (dateString) => new Date(`${dateString}T00:00:00.000Z`);

// Adds or subtracts days from a "2026-11-29" style date
const addDays = (dateString, days) =>
  new Date(startOfDay(dateString).getTime() + days * DAY).toISOString().slice(0, 10);

const percent = (done, total) => (total === 0 ? 0 : Math.round((done / total) * 100));

// Collects every number the Dashboard shows, using only the user's own data:
//   - their personal to-dos
//   - tasks assigned to them in projects they belong to
//   - the projects they belong to
//
// today     the user's local date, like "2026-11-29" (sent by the browser)
// tzOffset  the browser's timezone offset in minutes (Date.getTimezoneOffset())
export const getDashboardData = async (userId, today, tzOffset = 0) => {
  const todayStart = startOfDay(today);
  const myId = String(userId);

  const projects = await Project.find({ 'members.user': userId }).populate('members.user', 'username');
  const projectIds = projects.map((p) => p._id);

  const [todos, projectTasks] = await Promise.all([
    Todo.find({ userId }).lean(),
    Task.find({ projectId: { $in: projectIds } }).lean(),
  ]);
  const myTasks = projectTasks.filter((t) => t.assignedTo && String(t.assignedTo) === myId);

  // ---------- 1. The numbers on the cards ----------
  const isOverdue = (item) => item.status !== 'completed' && item.dueDate && item.dueDate < todayStart;

  const count = (items) => {
    const completed = items.filter((i) => i.status === 'completed').length;
    return {
      total: items.length,
      completed,
      pending: items.length - completed, // pending = everything not completed
      overdue: items.filter(isOverdue).length, // overdue tasks are also counted as pending
    };
  };

  const personal = count(todos);
  const assigned = count(myTasks);
  const stats = {
    totalTasks: personal.total + assigned.total,
    completed: personal.completed + assigned.completed,
    pending: personal.pending + assigned.pending,
    overdue: personal.overdue + assigned.overdue,
    totalProjects: projects.length,
    personal,
    assigned,
  };

  // ---------- 2. Weekly productivity: completed items per day, last 7 days ----------
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const weekly = days.map((date) => ({ date, personal: 0, project: 0 }));
  // The first day starts at the user's local midnight, which is shifted by tzOffset in UTC
  const firstDayStart = startOfDay(days[0]).getTime() + tzOffset * 60000;

  const addToWeek = (completedAt, key) => {
    const index = Math.floor((new Date(completedAt).getTime() - firstDayStart) / DAY);
    if (index >= 0 && index < 7) weekly[index][key] += 1;
  };
  todos
    .filter((t) => t.status === 'completed' && t.completedAt)
    .forEach((t) => addToWeek(t.completedAt, 'personal'));
  myTasks
    .filter((t) => t.status === 'completed' && t.completedAt)
    .forEach((t) => addToWeek(t.completedAt, 'project'));
  const weeklyTotal = weekly.reduce((sum, day) => sum + day.personal + day.project, 0);

  // ---------- 3. Project progress ----------
  const projectProgress = projects.map((project) => {
    const tasks = projectTasks.filter((t) => String(t.projectId) === String(project._id));
    const completed = tasks.filter((t) => t.status === 'completed').length;
    return {
      _id: project._id,
      projectName: project.projectName,
      endDate: project.endDate,
      myRole: project.members.find((m) => String(m.user._id) === myId).role,
      total: tasks.length,
      completed,
      progress: percent(completed, tasks.length),
    };
  });
  const isFinished = (p) => p.total > 0 && p.progress === 100;

  const projectOverview = [...projectProgress]
    .sort((a, b) => Number(isFinished(a)) - Number(isFinished(b)) || a.endDate - b.endDate)
    .slice(0, 5);

  // ---------- 4. Upcoming deadlines (from today onwards, not finished) ----------
  const upcoming = [
    ...todos
      .filter((t) => t.status !== 'completed' && t.dueDate && t.dueDate >= todayStart)
      .map((t) => ({ type: 'todo', id: t._id, title: t.title, dueDate: t.dueDate, priority: t.priority })),
    ...myTasks
      .filter((t) => t.status !== 'completed' && t.dueDate && t.dueDate >= todayStart)
      .map((t) => ({
        type: 'task',
        id: t._id,
        title: t.title,
        dueDate: t.dueDate,
        priority: t.priority,
        projectName: projects.find((p) => String(p._id) === String(t.projectId))?.projectName,
      })),
    ...projectProgress
      .filter((p) => p.endDate >= todayStart && !isFinished(p))
      .map((p) => ({ type: 'project', id: p._id, title: p.projectName, dueDate: p.endDate })),
  ]
    .sort((a, b) => a.dueDate - b.dueDate)
    .slice(0, 8);

  // ---------- 5. Recent activity (only things that were really recorded) ----------
  const newest = (items, field) =>
    items
      .filter((i) => i[field])
      .sort((a, b) => b[field] - a[field])
      .slice(0, 10);

  const taskById = new Map(projectTasks.map((t) => [String(t._id), t]));
  const projectName = (id) => projects.find((p) => String(p._id) === String(id))?.projectName;

  const createdTasks = newest(projectTasks, 'createdAt');
  const completedTasks = newest(
    projectTasks.filter((t) => t.status === 'completed'),
    'completedAt'
  );

  // One lookup for the names of people who created tasks
  const creatorIds = [...new Set(createdTasks.map((t) => String(t.createdBy)))];
  const creators = await User.find({ _id: { $in: creatorIds } }).select('username').lean();
  const nameOf = new Map(creators.map((u) => [String(u._id), u.username]));

  const events = [];

  newest(todos, 'createdAt').forEach((t) =>
    events.push({ type: 'todo_created', date: t.createdAt, taskTitle: t.title })
  );
  newest(
    todos.filter((t) => t.status === 'completed'),
    'completedAt'
  ).forEach((t) => events.push({ type: 'todo_completed', date: t.completedAt, taskTitle: t.title }));

  createdTasks.forEach((t) =>
    events.push({
      type: 'task_created',
      date: t.createdAt,
      taskTitle: t.title,
      projectName: projectName(t.projectId),
      personName: nameOf.get(String(t.createdBy)),
      isMe: String(t.createdBy) === myId,
    })
  );
  completedTasks.forEach((t) =>
    events.push({
      type: 'task_completed',
      date: t.completedAt,
      taskTitle: taskById.get(String(t._id)).title,
      projectName: projectName(t.projectId),
    })
  );

  projects.forEach((project) => {
    project.members.forEach((member) => {
      const isMe = String(member.user._id) === myId;
      let type = 'member_joined';
      if (member.role === 'owner') type = 'project_created';
      events.push({
        type,
        date: member.addedAt,
        projectName: project.projectName,
        personName: member.user.username,
        isMe,
      });
    });
  });

  const activity = events.sort((a, b) => b.date - a.date).slice(0, 10);

  return { stats, weekly, weeklyTotal, upcoming, projects: projectOverview, activity };
};
