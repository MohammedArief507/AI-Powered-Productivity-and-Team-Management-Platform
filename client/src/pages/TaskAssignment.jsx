import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiPlus, FiSearch, FiClipboard, FiAlertCircle } from 'react-icons/fi';
import Button from '../components/common/Button.jsx';
import Select from '../components/common/Select.jsx';
import Modal from '../components/common/Modal.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import Spinner from '../components/common/Spinner.jsx';
import TaskCard from '../components/tasks/TaskCard.jsx';
import TaskForm from '../components/tasks/TaskForm.jsx';
import useDebounce from '../hooks/useDebounce.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getTasks, createTask, updateTask, updateTaskStatus, deleteTask } from '../services/taskApi.js';
import { getProjects } from '../services/projectApi.js';
import { getTeam } from '../services/teamApi.js';
import { statusOptions, statusLabel } from '../utils/taskLabels.js';
import { todayString } from '../utils/dates.js';
import { getErrorMessage } from '../utils/errors.js';

const DEFAULT_FILTERS = {
  view: 'all',
  projectId: 'all',
  assignedTo: 'all',
  status: 'all',
  priority: 'all',
  sort: 'newest',
};

export default function TaskAssignment() {
  const { user } = useAuth();
  const toast = useToast();

  // ----- Data -----
  const [tasks, setTasks] = useState([]);
  const [counts, setCounts] = useState({ all: 0, received: 0, assigned: 0 });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [projects, setProjects] = useState([]);
  const [teammates, setTeammates] = useState([]);

  // ----- Filters -----
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);

  // ----- Pop-ups -----
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // If filters change quickly, ignore answers that arrive late
  const latestRequest = useRef(0);

  const loadTasks = useCallback(async () => {
    const requestId = ++latestRequest.current;

    const params = { view: filters.view, sort: filters.sort };
    if (filters.projectId !== 'all') params.projectId = filters.projectId;
    if (filters.assignedTo !== 'all' && filters.view !== 'received') params.assignedTo = filters.assignedTo;
    if (filters.status !== 'all') params.status = filters.status;
    if (filters.priority !== 'all') params.priority = filters.priority;
    if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

    try {
      const { data } = await getTasks(params);
      if (requestId !== latestRequest.current) return;
      setTasks(data.tasks);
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
    loadTasks();
  }, [loadTasks]);

  // Projects and teammates fill the filter drop-downs
  useEffect(() => {
    getProjects()
      .then(({ data }) => setProjects(data.projects))
      .catch(() => {});
    getTeam({})
      .then(({ data }) => setTeammates(data.team.map((person) => person.user)))
      .catch(() => {});
  }, []);

  // Only owners and managers can create tasks
  const manageable = projects.filter((p) => p.myRole === 'owner' || p.myRole === 'manager');

  // ----- Actions -----
  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (task) => {
    setEditing(task);
    setFormOpen(true);
  };

  const closeForm = useCallback(() => setFormOpen(false), []);

  // TaskForm calls this. If it throws, the form shows the error.
  const handleSave = async (values) => {
    if (editing) {
      await updateTask(editing._id, values);
      toast.success('Task updated.');
    } else {
      await createTask(values);
      toast.success('Task created.');
    }
    setFormOpen(false);
    loadTasks();
  };

  const handleStatusChange = async (task, status) => {
    try {
      await updateTaskStatus(task._id, status);
      toast.success(`Status changed to ${statusLabel[status]}.`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
    loadTasks(); // reload so the drop-down always shows the real status
  };

  const handleDelete = async () => {
    setDeleteLoading(true);
    try {
      await deleteTask(deleting._id);
      toast.success('Task deleted.');
      setDeleting(null);
      loadTasks();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleteLoading(false);
    }
  };

  const setFilter = (name) => (e) => setFilters({ ...filters, [name]: e.target.value });

  const clearFilters = () => {
    setFilters({ ...DEFAULT_FILTERS, view: filters.view });
    setSearch('');
  };

  const filtersActive =
    filters.projectId !== 'all' ||
    filters.assignedTo !== 'all' ||
    filters.status !== 'all' ||
    filters.priority !== 'all' ||
    search.trim() !== '';

  const tabs = [
    { key: 'all', label: 'All tasks', count: counts.all },
    { key: 'received', label: 'Assigned to me', count: counts.received },
    { key: 'assigned', label: 'Assigned by me', count: counts.assigned },
  ];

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
          title="Could not load tasks"
          description={loadError}
          action={<Button onClick={loadTasks}>Try again</Button>}
        />
      );
    }

    if (counts.all === 0 && !filtersActive) {
      return (
        <EmptyState
          icon={FiClipboard}
          title="No tasks yet"
          description={
            manageable.length > 0
              ? 'Create a task and assign it to someone in your project.'
              : 'Tasks appear here when a project owner or manager creates them. You can also start by creating or joining a project.'
          }
          action={
            manageable.length > 0 ? (
              <Button onClick={openCreate}>
                <FiPlus size={18} />
                New task
              </Button>
            ) : (
              <Link to="/projects">
                <Button variant="secondary">Go to projects</Button>
              </Link>
            )
          }
        />
      );
    }

    if (tasks.length === 0) {
      return (
        <EmptyState
          icon={FiSearch}
          title="No tasks match your filters"
          description="Try a different search, or clear the filters."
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
        {tasks.map((task) => (
          <TaskCard
            key={task._id}
            task={task}
            today={today}
            onStatusChange={handleStatusChange}
            onEdit={openEdit}
            onDelete={setDeleting}
          />
        ))}
      </ul>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted">
          {manageable.length > 0
            ? 'Create tasks, assign them and follow their progress.'
            : 'Only project owners and managers can create tasks.'}
        </p>
        {manageable.length > 0 && (
          <Button onClick={openCreate}>
            <FiPlus size={18} />
            New task
          </Button>
        )}
      </div>

      {/* Views */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Which tasks to show">
        {tabs.map(({ key, label, count }) => {
          const active = filters.view === key;
          return (
            <button
              key={key}
              onClick={() => setFilters({ ...filters, view: key })}
              aria-pressed={active}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors ${
                active
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-line bg-card text-ink hover:border-primary'
              }`}
            >
              {label}{' '}
              <span className={`rounded-md px-1.5 text-xs ${active ? 'bg-black/15' : 'bg-page text-muted'}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search and filters */}
      <div className="space-y-3">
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

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Select aria-label="Filter by project" value={filters.projectId} onChange={setFilter('projectId')}>
            <option value="all">All projects</option>
            {projects.map((project) => (
              <option key={project._id} value={project._id}>
                {project.projectName}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filter by person"
            value={filters.view === 'received' ? user._id : filters.assignedTo}
            onChange={setFilter('assignedTo')}
            disabled={filters.view === 'received'}
          >
            <option value="all">Anyone</option>
            <option value="unassigned">Not assigned</option>
            <option value={user._id}>Me</option>
            {teammates.map((person) => (
              <option key={person._id} value={person._id}>
                {person.username}
              </option>
            ))}
          </Select>
          <Select aria-label="Filter by status" value={filters.status} onChange={setFilter('status')}>
            <option value="all">All statuses</option>
            {statusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <Select aria-label="Filter by priority" value={filters.priority} onChange={setFilter('priority')}>
            <option value="all">All priorities</option>
            <option value="high">High priority</option>
            <option value="medium">Medium priority</option>
            <option value="low">Low priority</option>
          </Select>
          <Select aria-label="Sort tasks" value={filters.sort} onChange={setFilter('sort')}>
            <option value="newest">Newest first</option>
            <option value="due">Deadline</option>
            <option value="priority">Priority</option>
          </Select>
        </div>

        {filtersActive && !loading && !loadError && tasks.length > 0 && (
          <button onClick={clearFilters} className="text-sm font-semibold text-primary hover:underline">
            Clear filters
          </button>
        )}
      </div>

      {renderList()}

      {/* New / edit pop-up */}
      <Modal open={formOpen} title={editing ? 'Edit task' : 'New task'} onClose={closeForm}>
        <TaskForm
          task={editing}
          projects={manageable}
          defaultProjectId={filters.projectId !== 'all' ? filters.projectId : ''}
          onSubmit={handleSave}
          onCancel={closeForm}
        />
      </Modal>

      {/* Delete confirmation */}
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this task?"
        message={deleting ? `"${deleting.title}" will be removed from the project. This cannot be undone.` : ''}
        confirmLabel="Delete task"
        loading={deleteLoading}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
