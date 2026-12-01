import Project from '../models/Project.js';
import Task from '../models/Task.js';
import Todo from '../models/Todo.js';

// "2026-11-29" -> the start of that day (UTC). Due dates are stored this way.
const startOfDay = (dateString) => new Date(`${dateString}T00:00:00.000Z`);

// Date -> "2026-11-29"
const dateOf = (date) => date.toISOString().slice(0, 10);

const TYPE_ORDER = { project: 0, task: 1, todo: 2 };
const byDate = (a, b) =>
  a.date.localeCompare(b.date) || TYPE_ORDER[a.type] - TYPE_ORDER[b.type] || a.title.localeCompare(b.title);

// Everything with a date, for one user:
//   - their personal to-dos
//   - project tasks assigned to them
//   - end dates of the projects they belong to
//
// events    items whose date is between `from` and `to` (the visible calendar grid)
// upcoming  the next unfinished items from `today` onwards, wherever they fall
export const getCalendarData = async (userId, from, to, today) => {
  const fromDate = startOfDay(from);
  const toDate = startOfDay(to);
  const todayStart = startOfDay(today);

  const projects = await Project.find({ 'members.user': userId }).select(
    'projectName description endDate'
  );
  const projectIds = projects.map((p) => p._id);
  const projectName = new Map(projects.map((p) => [String(p._id), p.projectName]));

  const inRange = { $gte: fromDate, $lte: toDate };
  const upcomingStart = { $gte: todayStart };

  const [todosInRange, tasksInRange, upcomingTodos, upcomingTasks, allTasks] = await Promise.all([
    Todo.find({ userId, dueDate: inRange }).lean(),
    Task.find({ assignedTo: userId, projectId: { $in: projectIds }, dueDate: inRange }).lean(),
    Todo.find({ userId, status: 'pending', dueDate: upcomingStart }).sort({ dueDate: 1 }).limit(10).lean(),
    Task.find({
      assignedTo: userId,
      projectId: { $in: projectIds },
      status: { $ne: 'completed' },
      dueDate: upcomingStart,
    })
      .sort({ dueDate: 1 })
      .limit(10)
      .lean(),
    // Used to work out each project's progress
    Task.find({ projectId: { $in: projectIds } }).select('projectId status').lean(),
  ]);

  // ----- Turn database records into calendar items -----
  const todoItem = (t) => ({
    type: 'todo',
    id: t._id,
    title: t.title,
    description: t.description,
    date: dateOf(t.dueDate),
    status: t.status,
    completed: t.status === 'completed',
    priority: t.priority,
  });

  const taskItem = (t) => ({
    type: 'task',
    id: t._id,
    title: t.title,
    description: t.description,
    date: dateOf(t.dueDate),
    status: t.status,
    completed: t.status === 'completed',
    priority: t.priority,
    projectId: t.projectId,
    projectName: projectName.get(String(t.projectId)),
  });

  const projectItem = (p) => {
    const tasks = allTasks.filter((t) => String(t.projectId) === String(p._id));
    const done = tasks.filter((t) => t.status === 'completed').length;
    const progress = tasks.length === 0 ? 0 : Math.round((done / tasks.length) * 100);
    return {
      type: 'project',
      id: p._id,
      title: p.projectName,
      description: p.description,
      date: dateOf(p.endDate),
      completed: tasks.length > 0 && progress === 100,
      progress,
      taskCount: tasks.length,
    };
  };

  // ----- Visible range -----
  const events = [
    ...todosInRange.map(todoItem),
    ...tasksInRange.map(taskItem),
    ...projects.filter((p) => p.endDate >= fromDate && p.endDate <= toDate).map(projectItem),
  ].sort(byDate);

  // ----- Upcoming schedule -----
  const upcoming = [
    ...upcomingTodos.map(todoItem),
    ...upcomingTasks.map(taskItem),
    ...projects.filter((p) => p.endDate >= todayStart).map(projectItem),
  ]
    .filter((item) => !item.completed)
    .sort(byDate)
    .slice(0, 10);

  return { events, upcoming };
};
