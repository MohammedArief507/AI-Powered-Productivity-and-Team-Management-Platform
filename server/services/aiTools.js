import mongoose from 'mongoose';
import { Type } from '@google/genai';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import Todo from '../models/Todo.js';
import { getAnalyticsData } from './analyticsService.js';
import { findMembership } from './projectService.js';

// =====================================================================
// The tools the AI can use. Every tool:
//   - runs on the server with the LOGGED-IN user's id (the AI never supplies a user id)
//   - checks its arguments strictly (the AI's arguments are never trusted)
//   - only reads, or only PROPOSES a change that the user must confirm
// =====================================================================

const DAY = 86400000;
const PRIORITIES = ['high', 'medium', 'low'];
const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };
const MAX_LIST = 25;

// An error whose message is safe to give back to the AI so it can correct itself
export class ToolError extends Error {}

// ----- Date helpers (all dates are "2026-11-29" style strings) -----
const startOfDay = (dateString) => new Date(`${dateString}T00:00:00.000Z`);
const addDays = (dateString, days) => new Date(startOfDay(dateString).getTime() + days * DAY).toISOString().slice(0, 10);
const dateOf = (date) => (date ? date.toISOString().slice(0, 10) : null);
const isRealDate = (value) =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && dateOf(new Date(value)) === value;
const niceDate = (dateString) =>
  startOfDay(dateString).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const capital = (text) => text[0].toUpperCase() + text.slice(1);

// ----- The user's items: personal to-dos + project tasks assigned to them -----
export const loadItems = async (userId, today) => {
  const projects = await Project.find({ 'members.user': userId }).select('projectName');
  const names = new Map(projects.map((p) => [String(p._id), p.projectName]));

  const [todos, tasks] = await Promise.all([
    Todo.find({ userId }).lean(),
    Task.find({ assignedTo: userId, projectId: { $in: projects.map((p) => p._id) } }).lean(),
  ]);

  const toItem = (record, kind) => {
    const dueDate = dateOf(record.dueDate);
    const completed = record.status === 'completed';
    return {
      id: String(record._id),
      kind, // 'todo' (personal) or 'task' (project)
      title: record.title,
      priority: record.priority,
      status: completed ? 'completed' : record.status === 'in_progress' ? 'in_progress' : 'pending',
      completed,
      dueDate,
      overdue: !completed && dueDate !== null && dueDate < today,
      completedAt: record.completedAt,
      projectName: kind === 'task' ? names.get(String(record.projectId)) : null,
    };
  };

  return [...todos.map((t) => toItem(t, 'todo')), ...tasks.map((t) => toItem(t, 'task'))];
};

// What the AI and the cards need to know about one item
const brief = (item, extra = {}) => ({
  id: item.id,
  kind: item.kind,
  title: item.title,
  priority: item.priority,
  status: item.status,
  dueDate: item.dueDate,
  overdue: item.overdue,
  projectName: item.projectName,
  ...extra,
});

// Overdue first, then the earliest deadline, then the highest priority
const byUrgency = (a, b) => {
  if (a.overdue !== b.overdue) return a.overdue ? -1 : 1;
  if (a.dueDate !== b.dueDate) {
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return a.dueDate.localeCompare(b.dueDate);
  }
  return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
};

const taskCard = (title, items, total) => ({ type: 'tasks', title, total, tasks: items });

// ----- Argument checking -----
const oneOf = (value, allowed, name, fallback) => {
  if (value === undefined || value === null || value === '') return fallback;
  if (!allowed.includes(value)) throw new ToolError(`${name} must be one of: ${allowed.join(', ')}`);
  return value;
};

// =====================================================================
// Read tools
// =====================================================================

const getTasks = async (args, { userId, today }) => {
  const status = oneOf(args.status, ['pending', 'overdue', 'completed', 'all'], 'status', 'pending');
  const source = oneOf(args.source, ['personal', 'project', 'all'], 'source', 'all');
  const priority = oneOf(args.priority, PRIORITIES, 'priority', null);
  const due = oneOf(args.due, ['today', 'tomorrow', 'this_week', 'all'], 'due', 'all');
  const limit = Math.min(Math.max(Number.parseInt(args.limit, 10) || 15, 1), MAX_LIST);

  const dueRange = {
    today: [today, today],
    tomorrow: [addDays(today, 1), addDays(today, 1)],
    this_week: [today, addDays(today, 6)],
  }[due];

  let items = await loadItems(userId, today);
  items = items.filter((item) => {
    if (status === 'pending' && item.completed) return false;
    if (status === 'completed' && !item.completed) return false;
    if (status === 'overdue' && !item.overdue) return false;
    if (source === 'personal' && item.kind !== 'todo') return false;
    if (source === 'project' && item.kind !== 'task') return false;
    if (priority && item.priority !== priority) return false;
    if (dueRange && (!item.dueDate || item.dueDate < dueRange[0] || item.dueDate > dueRange[1])) return false;
    return true;
  });
  items.sort(byUrgency);

  const shown = items.slice(0, limit).map((item) => brief(item));
  const titles = { pending: 'Pending tasks', overdue: 'Overdue tasks', completed: 'Completed tasks', all: 'Your tasks' };

  return {
    data: { total: items.length, showing: shown.length, tasks: shown },
    card: taskCard(titles[status], shown, items.length),
  };
};

const getTodayFocus = async (args, { userId, today }) => {
  const soon = addDays(today, 3);
  const pending = (await loadItems(userId, today)).filter((item) => !item.completed);

  const reasonOf = (item) => {
    if (item.overdue) return 'Overdue';
    if (item.dueDate === today) return 'Due today';
    if (item.status === 'in_progress') return 'In progress';
    if (item.priority === 'high' && item.dueDate && item.dueDate <= soon) return 'High priority, due soon';
    return null;
  };

  const focus = pending
    .map((item) => ({ item, reason: reasonOf(item) }))
    .filter((entry) => entry.reason)
    .sort((a, b) => byUrgency(a.item, b.item))
    .slice(0, 8)
    .map(({ item, reason }) => brief(item, { reason }));

  return {
    data: {
      overdue: pending.filter((i) => i.overdue).length,
      dueToday: pending.filter((i) => i.dueDate === today).length,
      inProgress: pending.filter((i) => i.status === 'in_progress').length,
      otherPending: pending.length - focus.length,
      focus,
    },
    card: taskCard("Today's focus", focus, focus.length),
  };
};

const suggestPriorities = async (args, { userId, today }) => {
  const pending = (await loadItems(userId, today)).filter((item) => !item.completed);
  const suggestions = [];

  pending.forEach((item) => {
    const daysLeft = item.dueDate ? Math.round((startOfDay(item.dueDate) - startOfDay(today)) / DAY) : null;
    let suggested = null;
    let reason = '';

    if (item.overdue && item.priority !== 'high') {
      suggested = 'high';
      reason = 'It is overdue.';
    } else if (daysLeft !== null && daysLeft >= 0 && daysLeft <= 2 && item.priority !== 'high') {
      suggested = 'high';
      reason = daysLeft === 0 ? 'It is due today.' : `It is due in ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}.`;
    } else if (daysLeft !== null && daysLeft >= 3 && daysLeft <= 7 && item.priority === 'low') {
      suggested = 'medium';
      reason = 'The deadline is within a week.';
    } else if (daysLeft !== null && daysLeft > 14 && item.priority === 'high') {
      suggested = 'medium';
      reason = 'The deadline is more than two weeks away.';
    }

    if (suggested) suggestions.push({ item, suggested, reason });
  });

  const top = suggestions
    .sort((a, b) => byUrgency(a.item, b.item))
    .slice(0, 10)
    .map(({ item, suggested, reason }) => ({
      id: item.id,
      kind: item.kind,
      title: item.title,
      projectName: item.projectName,
      dueDate: item.dueDate,
      current: item.priority,
      suggested,
      reason,
    }));

  return {
    data: { count: top.length, suggestions: top, note: top.length === 0 ? 'All priorities already look right.' : undefined },
    card: { type: 'priorities', suggestions: top },
  };
};

const getProductivitySummary = async (args, { userId, today, tzOffset }) => {
  const { summary, statusSplit } = await getAnalyticsData(userId, today, tzOffset);
  return { data: { summary, statusSplit }, card: { type: 'summary', summary, statusSplit } };
};

const getProjectProgress = async (args, { userId, today }) => {
  const projects = await Project.find({ 'members.user': userId });
  const tasks = await Task.find({ projectId: { $in: projects.map((p) => p._id) } }).select('projectId status').lean();

  const rows = projects
    .map((project) => {
      const own = tasks.filter((t) => String(t.projectId) === String(project._id));
      const completed = own.filter((t) => t.status === 'completed').length;
      const endDate = dateOf(project.endDate);
      return {
        id: String(project._id),
        name: project.projectName,
        myRole: project.members.find((m) => String(m.user) === String(userId)).role,
        total: own.length,
        completed,
        inProgress: own.filter((t) => t.status === 'in_progress').length,
        progress: own.length === 0 ? 0 : Math.round((completed / own.length) * 100),
        endDate,
        daysLeft: Math.round((startOfDay(endDate) - startOfDay(today)) / DAY),
      };
    })
    .sort((a, b) => a.endDate.localeCompare(b.endDate))
    .slice(0, MAX_LIST);

  return { data: { count: rows.length, projects: rows }, card: { type: 'projects', projects: rows } };
};

const getWeeklySummary = async (args, { userId, today, tzOffset }) => {
  const items = await loadItems(userId, today);
  const firstDay = addDays(today, -6);
  const firstStart = startOfDay(firstDay).getTime() + tzOffset * 60000; // the user's local midnight

  const days = Array.from({ length: 7 }, (_, i) => ({ date: addDays(firstDay, i), count: 0 }));
  const completedNow = [];
  let previousWeek = 0;

  items
    .filter((i) => i.completed && i.completedAt)
    .forEach((item) => {
      const index = Math.floor((new Date(item.completedAt).getTime() - firstStart) / DAY);
      if (index >= 0 && index < 7) {
        days[index].count += 1;
        completedNow.push(item);
      } else if (index >= -7 && index < 0) {
        previousWeek += 1;
      }
    });

  const total = days.reduce((sum, d) => sum + d.count, 0);
  const nextWeekEnd = addDays(today, 6);
  const pending = items.filter((i) => !i.completed);
  const best = days.reduce((top, d) => (d.count > top.count ? d : top), { date: null, count: 0 });

  const week = {
    days,
    total,
    previousWeek,
    bestDay: best.count > 0 ? best : null,
    completedTitles: completedNow
      .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt))
      .slice(0, 8)
      .map((i) => i.title),
    overdueNow: pending.filter((i) => i.overdue).length,
    dueNext7Days: pending.filter((i) => i.dueDate && i.dueDate >= today && i.dueDate <= nextWeekEnd).length,
  };

  return { data: week, card: { type: 'weekly', ...week } };
};

// =====================================================================
// Proposal tools: they only PREPARE a change. The user must confirm it.
// The same checks run again when the user confirms.
// =====================================================================

// Checks the details of a new personal to-do
export const prepareTodoCreate = (args) => {
  const title = typeof args.title === 'string' ? args.title.trim() : '';
  if (!title || title.length > 120) throw new ToolError('title is required and must be at most 120 characters');

  const description = args.description === undefined || args.description === null ? '' : args.description;
  if (typeof description !== 'string' || description.trim().length > 1000) {
    throw new ToolError('description must be text of at most 1000 characters');
  }

  const priority = oneOf(args.priority, PRIORITIES, 'priority', 'medium');

  let dueDate = null;
  if (args.dueDate !== undefined && args.dueDate !== null && args.dueDate !== '') {
    if (!isRealDate(args.dueDate)) throw new ToolError('dueDate must be a real date written as YYYY-MM-DD');
    dueDate = args.dueDate;
  }

  const payload = { title, description: description.trim(), priority, dueDate };
  const summary = `Create the to-do “${title}”${dueDate ? ` due ${niceDate(dueDate)}` : ''} (${capital(priority)} priority)`;
  return { payload, summary };
};

// Checks a change to an existing item, including whether THIS user may make it
export const prepareTaskUpdate = async (userId, args) => {
  const id = typeof args.taskId === 'string' ? args.taskId.trim() : '';
  if (!mongoose.isValidObjectId(id)) throw new ToolError('taskId must be an id returned by get_tasks');

  const changes = {};
  if (args.status !== undefined) {
    changes.status = oneOf(args.status, ['pending', 'todo', 'in_progress', 'completed'], 'status');
  }
  if (args.priority !== undefined) changes.priority = oneOf(args.priority, PRIORITIES, 'priority');
  if (args.dueDate !== undefined) {
    if (args.dueDate === '' || args.dueDate === null) changes.dueDate = null;
    else if (isRealDate(args.dueDate)) changes.dueDate = args.dueDate;
    else throw new ToolError('dueDate must be a real date written as YYYY-MM-DD (or empty to remove it)');
  }
  if (args.title !== undefined) {
    const title = typeof args.title === 'string' ? args.title.trim() : '';
    if (!title || title.length > 120) throw new ToolError('title must be 1 to 120 characters');
    changes.title = title;
  }
  if (Object.keys(changes).length === 0) {
    throw new ToolError('Say what to change: status, priority, dueDate or title');
  }

  // Find the record, but ONLY if it belongs to this user or to a project they are in
  let kind = 'todo';
  let doc = await Todo.findOne({ _id: id, userId });
  let projectName = null;
  let canEditDetails = true;

  if (!doc) {
    const task = await Task.findById(id);
    const found = task ? await findMembership(task.projectId, userId) : null;
    if (!task || !found) throw new ToolError('No task with that id. Use an id from get_tasks.');

    const canManage = ['owner', 'manager'].includes(found.membership.role);
    const isAssignee = Boolean(task.assignedTo) && String(task.assignedTo) === String(userId);
    if (!canManage && !isAssignee) throw new ToolError('The user is not allowed to change this task.');

    kind = 'task';
    doc = task;
    projectName = found.project.projectName;
    canEditDetails = canManage;
  }

  if (!canEditDetails && (changes.priority !== undefined || changes.dueDate !== undefined || changes.title !== undefined)) {
    throw new ToolError('For this project task the user can only change the status.');
  }

  // Personal to-dos use pending/completed, project tasks use todo/in_progress/completed
  if (changes.status !== undefined) {
    const done = changes.status === 'completed';
    if (kind === 'todo') changes.status = done ? 'completed' : 'pending';
    else changes.status = done ? 'completed' : changes.status === 'in_progress' ? 'in_progress' : 'todo';
  }

  // Leave out anything that would not actually change
  const current = { status: doc.status, priority: doc.priority, dueDate: dateOf(doc.dueDate), title: doc.title };
  Object.keys(changes).forEach((key) => {
    if (changes[key] === current[key]) delete changes[key];
  });
  if (Object.keys(changes).length === 0) throw new ToolError('Nothing would change: it already has those values.');

  const statusName = { completed: 'completed', pending: 'pending', todo: 'To Do', in_progress: 'In Progress' };
  const parts = [];
  if (changes.status !== undefined) {
    parts.push(changes.status === 'completed' ? 'mark as completed' : `set the status to ${statusName[changes.status]}`);
  }
  if (changes.priority !== undefined) parts.push(`priority ${capital(current.priority)} → ${capital(changes.priority)}`);
  if (changes.dueDate !== undefined) {
    parts.push(`due date ${current.dueDate ? niceDate(current.dueDate) : 'none'} → ${changes.dueDate ? niceDate(changes.dueDate) : 'none'}`);
  }
  if (changes.title !== undefined) parts.push(`rename to “${changes.title}”`);

  return {
    kind,
    doc,
    changes,
    payload: { kind, id, changes },
    summary: `Update “${doc.title}”${projectName ? ` (${projectName})` : ''}: ${parts.join(', ')}`,
  };
};

const proposeCreateTodo = async (args) => {
  const { payload, summary } = prepareTodoCreate(args);
  return {
    data: { status: 'waiting_for_user_confirmation', proposal: summary, note: 'Nothing has been created yet.' },
    action: { type: 'create_todo', payload, summary },
  };
};

const proposeUpdateTask = async (args, { userId }) => {
  const { payload, summary } = await prepareTaskUpdate(userId, args);
  return {
    data: { status: 'waiting_for_user_confirmation', proposal: summary, note: 'Nothing has been changed yet.' },
    action: { type: 'update_task', payload, summary },
  };
};

// =====================================================================
// The list of tools, described for Gemini
// =====================================================================

export const toolDeclarations = [
  {
    name: 'get_tasks',
    description:
      "Lists the user's tasks: personal to-dos and project tasks assigned to them. Use it for questions like 'show my pending tasks' or 'what is overdue'. The app shows the list as a card.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        status: { type: Type.STRING, enum: ['pending', 'overdue', 'completed', 'all'], description: 'Default is pending (not completed).' },
        source: { type: Type.STRING, enum: ['personal', 'project', 'all'], description: 'personal = own to-dos, project = tasks from projects.' },
        priority: { type: Type.STRING, enum: PRIORITIES },
        due: { type: Type.STRING, enum: ['today', 'tomorrow', 'this_week', 'all'], description: 'Only tasks due in this period.' },
        limit: { type: Type.INTEGER, description: 'How many to return (1 to 25, default 15).' },
      },
    },
  },
  {
    name: 'get_today_focus',
    description: "Returns what the user should work on today: overdue items, items due today, items in progress and urgent high priority items, in a sensible order. Use it for 'what should I do today' and for daily plans.",
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: 'suggest_priorities',
    description: 'Checks the priorities of pending tasks against their deadlines and returns suggested changes with reasons. It changes nothing.',
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: 'get_productivity_summary',
    description: "Returns the user's productivity numbers: completion rate, completed this week compared with last week, on-time rate, overdue count and best day.",
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: 'get_project_progress',
    description: "Returns the progress of every project the user belongs to: tasks done, percentage, end date and days left.",
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: 'get_weekly_summary',
    description: 'Returns the last 7 days: items completed per day, which items, the week before for comparison, and what is due in the next 7 days. Use it for weekly summaries.',
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: 'propose_create_todo',
    description:
      "Proposes a NEW personal to-do. It does not create anything: the user must press Confirm first. Resolve words like 'tomorrow' into a YYYY-MM-DD date using today's date.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Short title, at most 120 characters.' },
        description: { type: Type.STRING },
        priority: { type: Type.STRING, enum: PRIORITIES, description: 'Default is medium.' },
        dueDate: { type: Type.STRING, description: 'YYYY-MM-DD' },
      },
      required: ['title'],
    },
  },
  {
    name: 'propose_update_task',
    description:
      'Proposes a change to an existing task (use the id from get_tasks). It does not change anything: the user must press Confirm first. Project tasks: the assignee can only change the status; owners and managers can change everything.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        taskId: { type: Type.STRING, description: 'The id of the task, taken from get_tasks.' },
        status: { type: Type.STRING, enum: ['pending', 'todo', 'in_progress', 'completed'] },
        priority: { type: Type.STRING, enum: PRIORITIES },
        dueDate: { type: Type.STRING, description: 'YYYY-MM-DD, or an empty string to remove the due date.' },
        title: { type: Type.STRING },
      },
      required: ['taskId'],
    },
  },
];

const handlers = {
  get_tasks: getTasks,
  get_today_focus: getTodayFocus,
  suggest_priorities: suggestPriorities,
  get_productivity_summary: getProductivitySummary,
  get_project_progress: getProjectProgress,
  get_weekly_summary: getWeeklySummary,
  propose_create_todo: proposeCreateTodo,
  propose_update_task: proposeUpdateTask,
};

// Runs one tool. Returns { data (for the AI), card?, action? }.
// Unknown tools and bad arguments come back as an error the AI can read.
export const executeTool = async (name, args, context) => {
  const handler = Object.hasOwn(handlers, name) ? handlers[name] : null;
  if (!handler) return { data: { error: `There is no tool called ${name}.` } };

  try {
    const cleanArgs = args && typeof args === 'object' && !Array.isArray(args) ? args : {};
    return await handler(cleanArgs, context);
  } catch (error) {
    if (error instanceof ToolError) return { data: { error: error.message } };
    throw error;
  }
};
