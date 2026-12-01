import Project from '../models/Project.js';
import Task from '../models/Task.js';
import Todo from '../models/Todo.js';

const DAY = 86400000;
const WEEKS = 8; // how many weeks the weekly chart covers

// "2026-11-29" -> the start of that day (UTC). Due dates are stored this way.
const startOfDay = (dateString) => new Date(`${dateString}T00:00:00.000Z`);

const addDays = (dateString, days) =>
  new Date(startOfDay(dateString).getTime() + days * DAY).toISOString().slice(0, 10);

const percent = (part, total) => (total === 0 ? 0 : Math.round((part / total) * 100));

const PRIORITIES = ['high', 'medium', 'low'];
const MAX_ROWS = 12; // charts stay readable

// Everything the Analytics page shows, using only the user's own data:
//   - their personal to-dos
//   - tasks assigned to them in projects they belong to
//   - the projects they belong to, and the tasks inside those projects
//
// today     the user's local date, like "2026-11-29"
// tzOffset  the browser's time zone offset in minutes (Date.getTimezoneOffset())
export const getAnalyticsData = async (userId, today, tzOffset = 0) => {
  const todayStart = startOfDay(today);
  const myId = String(userId);

  const projects = await Project.find({ 'members.user': userId }).populate('members.user', 'username');
  const projectIds = projects.map((p) => p._id);

  const [todos, projectTasks] = await Promise.all([
    Todo.find({ userId }).lean(),
    Task.find({ projectId: { $in: projectIds } }).lean(),
  ]);

  // "My items" = personal to-dos + project tasks assigned to me
  const myTasks = projectTasks.filter((t) => t.assignedTo && String(t.assignedTo) === myId);
  const items = [
    ...todos.map((t) => ({ ...t, source: 'personal' })),
    ...myTasks.map((t) => ({ ...t, source: 'project' })),
  ];

  const isDone = (item) => item.status === 'completed';
  const isOverdue = (item) => !isDone(item) && item.dueDate && item.dueDate < todayStart;

  // ---------- 1. Completed vs pending ----------
  const completed = items.filter(isDone).length;
  const overdue = items.filter(isOverdue).length;
  const statusSplit = {
    total: items.length,
    completed,
    pending: items.length - completed - overdue, // not completed and not late
    overdue,
  };

  // ---------- 2. By priority ----------
  const priority = PRIORITIES.map((name) => {
    const group = items.filter((i) => i.priority === name);
    const done = group.filter(isDone).length;
    return { priority: name, completed: done, pending: group.length - done };
  });

  // ---------- 3. Weekly trend: the last 8 weeks, in blocks of 7 days ending today ----------
  const firstDay = addDays(today, -(7 * WEEKS - 1));
  const firstStart = startOfDay(firstDay).getTime() + tzOffset * 60000; // the user's local midnight
  const weeks = Array.from({ length: WEEKS }, (_, i) => ({
    start: addDays(firstDay, i * 7),
    end: addDays(firstDay, i * 7 + 6),
    personal: 0,
    project: 0,
  }));
  const daily = Array.from({ length: 7 }, (_, i) => ({ date: addDays(today, i - 6), count: 0 }));
  const lastDayStart = startOfDay(daily[0].date).getTime() + tzOffset * 60000;

  items
    .filter((i) => isDone(i) && i.completedAt)
    .forEach((item) => {
      const time = new Date(item.completedAt).getTime();
      const week = Math.floor((time - firstStart) / (7 * DAY));
      if (week >= 0 && week < WEEKS) weeks[week][item.source] += 1;
      const day = Math.floor((time - lastDayStart) / DAY);
      if (day >= 0 && day < 7) daily[day].count += 1;
    });

  // ---------- 4. Projects: completion and team progress ----------
  const projectRows = projects
    .map((project) => {
      const tasks = projectTasks.filter((t) => String(t.projectId) === String(project._id));
      const done = tasks.filter(isDone).length;
      const inProgress = tasks.filter((t) => t.status === 'in_progress').length;
      return {
        _id: project._id,
        projectName: project.projectName,
        total: tasks.length,
        completed: done,
        inProgress,
        todo: tasks.length - done - inProgress,
        progress: percent(done, tasks.length),
      };
    })
    .sort((a, b) => b.total - a.total || a.projectName.localeCompare(b.projectName))
    .slice(0, MAX_ROWS);

  // ---------- 5. People: tasks assigned to each person, inside my projects only ----------
  const names = new Map();
  projects.forEach((project) =>
    project.members.forEach((m) => names.set(String(m.user._id), m.user.username))
  );
  const perPerson = new Map();
  projectTasks
    .filter((t) => t.assignedTo)
    .forEach((task) => {
      const id = String(task.assignedTo);
      if (!names.has(id)) return;
      if (!perPerson.has(id)) perPerson.set(id, { completed: 0, open: 0 });
      perPerson.get(id)[isDone(task) ? 'completed' : 'open'] += 1;
    });

  const members = [...perPerson.entries()]
    .map(([id, counts]) => ({
      userId: id,
      username: names.get(id),
      isMe: id === myId,
      ...counts,
      total: counts.completed + counts.open,
      rate: percent(counts.completed, counts.completed + counts.open),
    }))
    .sort((a, b) => b.total - a.total || a.username.localeCompare(b.username))
    .slice(0, MAX_ROWS);

  // ---------- 6. Summary ----------
  // "On time" = finished on or before the deadline day (in the user's local time)
  const withDeadline = items.filter((i) => isDone(i) && i.completedAt && i.dueDate);
  const onTime = withDeadline.filter((i) => {
    const completedDay = new Date(new Date(i.completedAt).getTime() - tzOffset * 60000)
      .toISOString()
      .slice(0, 10);
    return completedDay <= i.dueDate.toISOString().slice(0, 10);
  }).length;

  const best = daily.reduce((top, day) => (day.count > top.count ? day : top), { date: null, count: 0 });
  const thisWeek = weeks[WEEKS - 1];
  const lastWeek = weeks[WEEKS - 2];

  const summary = {
    totalTasks: items.length,
    completed,
    completionRate: percent(completed, items.length),
    overdue,
    highPriorityOpen: items.filter((i) => !isDone(i) && i.priority === 'high').length,
    completedThisWeek: thisWeek.personal + thisWeek.project,
    completedLastWeek: lastWeek.personal + lastWeek.project,
    onTimeRate: withDeadline.length === 0 ? null : percent(onTime, withDeadline.length),
    onTimeSample: withDeadline.length,
    bestDay: best.count > 0 ? best : null,
  };

  return { summary, statusSplit, priority, weeks, projects: projectRows, members };
};
