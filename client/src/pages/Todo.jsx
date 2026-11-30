import { useCallback, useEffect, useRef, useState } from 'react';
import { FiPlus, FiSearch, FiCheckSquare, FiAlertCircle } from 'react-icons/fi';
import Button from '../components/common/Button.jsx';
import Select from '../components/common/Select.jsx';
import Modal from '../components/common/Modal.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import Spinner from '../components/common/Spinner.jsx';
import TodoForm from '../components/tasks/TodoForm.jsx';
import TodoItem from '../components/tasks/TodoItem.jsx';
import useDebounce from '../hooks/useDebounce.js';
import { useToast } from '../context/ToastContext.jsx';
import { getTodos, createTodo, updateTodo, toggleTodo, deleteTodo } from '../services/todoApi.js';
import { todayString } from '../utils/dates.js';
import { getErrorMessage } from '../utils/errors.js';

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'completed', label: 'Completed' },
  { key: 'overdue', label: 'Overdue' },
];

const DEFAULT_FILTERS = { status: 'all', priority: 'all', sort: 'newest' };

export default function Todo() {
  const toast = useToast();

  // ----- Data -----
  const [todos, setTodos] = useState([]);
  const [counts, setCounts] = useState({ all: 0, pending: 0, completed: 0, overdue: 0 });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // ----- Filters -----
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);

  // ----- Pop-ups -----
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null); // the task being edited, or null when adding
  const [deleting, setDeleting] = useState(null); // the task waiting for delete confirmation
  const [deleteLoading, setDeleteLoading] = useState(false);

  // If the user changes filters quickly, ignore answers that arrive late
  const latestRequest = useRef(0);

  const loadTodos = useCallback(async () => {
    const requestId = ++latestRequest.current;
    try {
      const { data } = await getTodos({
        status: filters.status,
        priority: filters.priority,
        sort: filters.sort,
        search: debouncedSearch,
        today: todayString(),
      });
      if (requestId !== latestRequest.current) return;
      setTodos(data.todos);
      setCounts(data.counts);
      setLoadError('');
    } catch (err) {
      if (requestId !== latestRequest.current) return;
      setLoadError(getErrorMessage(err));
    } finally {
      if (requestId === latestRequest.current) setLoading(false);
    }
  }, [filters, debouncedSearch]);

  useEffect(() => {
    loadTodos();
  }, [loadTodos]);

  // ----- Actions -----
  const openAdd = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (todo) => {
    setEditing(todo);
    setFormOpen(true);
  };

  const closeForm = useCallback(() => setFormOpen(false), []);

  // TodoForm calls this. If it throws, the form shows the error.
  const handleSave = async (values) => {
    if (editing) {
      await updateTodo(editing._id, values);
      toast.success('Task updated.');
    } else {
      await createTodo(values);
      toast.success('Task added.');
    }
    setFormOpen(false);
    loadTodos();
  };

  const handleToggle = async (todo) => {
    try {
      await toggleTodo(todo._id);
      toast.success(todo.status === 'completed' ? 'Task moved back to pending.' : 'Task completed.');
      loadTodos();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    setDeleteLoading(true);
    try {
      await deleteTodo(deleting._id);
      toast.success('Task deleted.');
      setDeleting(null);
      loadTodos();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleteLoading(false);
    }
  };

  const clearFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setSearch('');
  };

  const filtersActive =
    filters.status !== 'all' || filters.priority !== 'all' || search.trim() !== '';

  // ----- Screen -----
  const renderList = () => {
    if (loading) {
      return (
        <div className="flex justify-center py-16 text-primary">
          <Spinner size={32} />
        </div>
      );
    }

    if (loadError) {
      return (
        <EmptyState
          icon={FiAlertCircle}
          title="Could not load your tasks"
          description={loadError}
          action={<Button onClick={loadTodos}>Try again</Button>}
        />
      );
    }

    if (counts.all === 0) {
      return (
        <EmptyState
          icon={FiCheckSquare}
          title="No tasks yet"
          description="Add your first task to start planning your day."
          action={
            <Button onClick={openAdd}>
              <FiPlus size={18} />
              Add task
            </Button>
          }
        />
      );
    }

    if (todos.length === 0) {
      return (
        <EmptyState
          icon={FiSearch}
          title="No tasks match your filters"
          description="Try a different search or clear the filters."
          action={
            <Button variant="secondary" onClick={clearFilters}>
              Clear filters
            </Button>
          }
        />
      );
    }

    const today = todayString();
    return (
      <ul className="space-y-3">
        {todos.map((todo) => (
          <TodoItem
            key={todo._id}
            todo={todo}
            today={today}
            onToggle={handleToggle}
            onEdit={openEdit}
            onDelete={setDeleting}
          />
        ))}
      </ul>
    );
  };

  return (
    <div className="space-y-5">
      {/* Heading and Add button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted">
          {counts.pending} pending, {counts.completed} completed
        </p>
        <Button onClick={openAdd}>
          <FiPlus size={18} />
          Add task
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
        {TABS.map(({ key, label }) => {
          const active = filters.status === key;
          return (
            <button
              key={key}
              onClick={() => setFilters({ ...filters, status: key })}
              aria-pressed={active}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors ${
                active
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-line bg-card text-ink hover:border-primary'
              }`}
            >
              {label}
              <span
                className={`rounded-md px-1.5 text-xs ${
                  active ? 'bg-black/15' : 'bg-page text-muted'
                }`}
              >
                {counts[key]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search, priority and sort */}
      <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
        <div className="relative">
          <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" size={17} />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks"
            aria-label="Search tasks"
            className="w-full rounded-xl border border-line bg-card py-2.5 pl-10 pr-3.5 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
          />
        </div>
        <Select
          aria-label="Filter by priority"
          value={filters.priority}
          onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
        >
          <option value="all">All priorities</option>
          <option value="high">High priority</option>
          <option value="medium">Medium priority</option>
          <option value="low">Low priority</option>
        </Select>
        <Select
          aria-label="Sort tasks"
          value={filters.sort}
          onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
        >
          <option value="newest">Newest first</option>
          <option value="due">Due date</option>
          <option value="priority">Priority</option>
        </Select>
      </div>

      {filtersActive && counts.all > 0 && !loading && !loadError && todos.length > 0 && (
        <button onClick={clearFilters} className="text-sm font-semibold text-primary hover:underline">
          Clear filters
        </button>
      )}

      {renderList()}

      {/* Add / edit pop-up */}
      <Modal open={formOpen} title={editing ? 'Edit task' : 'Add task'} onClose={closeForm}>
        <TodoForm todo={editing} onSubmit={handleSave} onCancel={closeForm} />
      </Modal>

      {/* Delete confirmation */}
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this task?"
        message={deleting ? `"${deleting.title}" will be removed. This cannot be undone.` : ''}
        confirmLabel="Delete task"
        loading={deleteLoading}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
