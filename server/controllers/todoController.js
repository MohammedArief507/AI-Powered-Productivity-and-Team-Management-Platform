import Todo from '../models/Todo.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 };

// Lets users search for text like "(draft)" without breaking the search
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// "2026-11-29" -> the start of that day (UTC)
const startOfDay = (dateString) => new Date(`${dateString}T00:00:00.000Z`);

// The browser sends its own "today" so overdue matches the user's local date
const getToday = (query) => {
  const sent = typeof query.today === 'string' ? query.today : '';
  return /^\d{4}-\d{2}-\d{2}$/.test(sent) ? sent : new Date().toISOString().slice(0, 10);
};

// Finds a todo ONLY if it belongs to the logged-in user
const findOwnTodo = async (id, userId) => {
  const todo = await Todo.findOne({ _id: id, userId });
  if (!todo) throw new ApiError(404, 'Task not found');
  return todo;
};

// ----- Sorting helpers -----
const byNewest = (a, b) => b.createdAt - a.createdAt;
const byDueDate = (a, b) => {
  if (!a.dueDate && !b.dueDate) return byNewest(a, b);
  if (!a.dueDate) return 1; // tasks without a date go last
  if (!b.dueDate) return -1;
  return a.dueDate - b.dueDate || byNewest(a, b);
};
const byPriority = (a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || byDueDate(a, b);
const SORTERS = { newest: byNewest, due: byDueDate, priority: byPriority };

// GET /api/todos?status=&priority=&search=&sort=&today=
export const getTodos = asyncHandler(async (req, res) => {
  const { status, priority, search, sort } = req.query;
  const userId = req.user._id;
  const today = startOfDay(getToday(req.query));

  // 1. Build the filter for the list
  const filter = { userId };
  if (status === 'pending') filter.status = 'pending';
  if (status === 'completed') filter.status = 'completed';
  if (status === 'overdue') {
    filter.status = 'pending';
    filter.dueDate = { $lt: today };
  }
  if (['high', 'medium', 'low'].includes(priority)) filter.priority = priority;

  const text = typeof search === 'string' ? search.trim().slice(0, 100) : '';
  if (text) {
    const pattern = new RegExp(escapeRegex(text), 'i');
    filter.$or = [{ title: pattern }, { description: pattern }];
  }

  // 2. Get the todos and the numbers for the tabs
  const [todos, all, pending, completed, overdue] = await Promise.all([
    Todo.find(filter),
    Todo.countDocuments({ userId }),
    Todo.countDocuments({ userId, status: 'pending' }),
    Todo.countDocuments({ userId, status: 'completed' }),
    Todo.countDocuments({ userId, status: 'pending', dueDate: { $lt: today } }),
  ]);

  // 3. Sort
  todos.sort(SORTERS[sort] || byNewest);

  res.json({ success: true, todos, counts: { all, pending, completed, overdue } });
});

// POST /api/todos
export const createTodo = asyncHandler(async (req, res) => {
  const { title, description, priority, dueDate } = req.body;

  const todo = await Todo.create({
    userId: req.user._id, // always from the verified token, never from the request body
    title,
    description,
    priority,
    dueDate: dueDate || null,
  });

  res.status(201).json({ success: true, todo });
});

// PUT /api/todos/:id
export const updateTodo = asyncHandler(async (req, res) => {
  const todo = await findOwnTodo(req.params.id, req.user._id);
  const { title, description, priority, dueDate, status } = req.body ?? {};

  // Only these fields can be changed
  if (title !== undefined) todo.title = title;
  if (description !== undefined) todo.description = description;
  if (priority !== undefined) todo.priority = priority;
  if (dueDate !== undefined) todo.dueDate = dueDate || null;
  if (status !== undefined) todo.status = status;

  await todo.save();
  res.json({ success: true, todo });
});

// PATCH /api/todos/:id/toggle   (pending <-> completed)
export const toggleTodo = asyncHandler(async (req, res) => {
  const todo = await findOwnTodo(req.params.id, req.user._id);
  todo.status = todo.status === 'completed' ? 'pending' : 'completed';
  await todo.save();
  res.json({ success: true, todo });
});

// DELETE /api/todos/:id
export const deleteTodo = asyncHandler(async (req, res) => {
  const todo = await findOwnTodo(req.params.id, req.user._id);
  await todo.deleteOne();
  res.json({ success: true, message: 'Task deleted' });
});
