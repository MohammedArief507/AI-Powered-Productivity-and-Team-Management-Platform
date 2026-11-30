import { useEffect, useState } from 'react';
import Input from '../common/Input.jsx';
import Textarea from '../common/Textarea.jsx';
import Select from '../common/Select.jsx';
import Button from '../common/Button.jsx';
import { roleLabel } from '../projects/ProjectCard.jsx';
import { getProject } from '../../services/projectApi.js';
import { toInputDate } from '../../utils/dates.js';
import { getErrorMessage } from '../../utils/errors.js';

// Used for both "New task" (task is empty) and "Edit task".
// `projects` are the projects where the user is an owner or manager.
export default function TaskForm({ task, projects, defaultProjectId, onSubmit, onCancel }) {
  const editing = Boolean(task);

  const [form, setForm] = useState({
    projectId:
      task?.projectId._id ||
      (projects.some((p) => p._id === defaultProjectId) ? defaultProjectId : projects[0]?._id) ||
      '',
    title: task?.title || '',
    description: task?.description || '',
    priority: task?.priority || 'medium',
    dueDate: toInputDate(task?.dueDate),
    assignedTo: task?.assignedTo?._id || '',
  });
  const [members, setMembers] = useState([]);
  const [membersLoading, setMembersLoading] = useState(true);
  const [titleError, setTitleError] = useState('');
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  // Whenever the project changes, load the people who can be given the task
  useEffect(() => {
    let cancelled = false;
    setMembersLoading(true);
    getProject(form.projectId)
      .then(({ data }) => {
        if (!cancelled) setMembers(data.project.members);
      })
      .catch(() => {
        if (!cancelled) setMembers([]);
      })
      .finally(() => {
        if (!cancelled) setMembersLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [form.projectId]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleProjectChange = (e) => setForm({ ...form, projectId: e.target.value, assignedTo: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    if (!form.title.trim()) {
      setTitleError('Enter a title for the task');
      return;
    }
    setTitleError('');

    const values = {
      title: form.title.trim(),
      description: form.description,
      priority: form.priority,
      dueDate: form.dueDate,
      assignedTo: form.assignedTo || null,
    };
    if (!editing) values.projectId = form.projectId;

    setSaving(true);
    try {
      await onSubmit(values);
    } catch (err) {
      setServerError(getErrorMessage(err));
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <Select
        id="task-project"
        label="Project"
        value={form.projectId}
        onChange={handleProjectChange}
        disabled={editing}
      >
        {projects.map((project) => (
          <option key={project._id} value={project._id}>
            {project.projectName}
          </option>
        ))}
        {editing && !projects.some((p) => p._id === form.projectId) && (
          <option value={form.projectId}>{task.projectId.projectName}</option>
        )}
      </Select>

      <Input
        id="task-title"
        name="title"
        label="Title"
        placeholder="What needs to be done?"
        value={form.title}
        onChange={handleChange}
        error={titleError}
        maxLength={120}
        autoFocus
      />
      <Textarea
        id="task-description"
        name="description"
        label="Description (optional)"
        placeholder="Add any details"
        rows={3}
        maxLength={1000}
        value={form.description}
        onChange={handleChange}
      />

      <Select
        id="task-assignee"
        name="assignedTo"
        label="Assign to"
        value={form.assignedTo}
        onChange={handleChange}
        disabled={membersLoading}
      >
        <option value="">{membersLoading ? 'Loading people...' : 'Not assigned'}</option>
        {members.map(({ user, role }) => (
          <option key={user._id} value={user._id}>
            {user.username} ({roleLabel[role]})
          </option>
        ))}
      </Select>

      <div className="grid gap-4 sm:grid-cols-2">
        <Select id="task-priority" name="priority" label="Priority" value={form.priority} onChange={handleChange}>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </Select>
        <Input
          id="task-due"
          name="dueDate"
          type="date"
          label="Deadline (optional)"
          value={form.dueDate}
          onChange={handleChange}
        />
      </div>

      {serverError && (
        <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-sm font-medium text-danger">
          {serverError}
        </p>
      )}

      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={saving}>
          {editing ? 'Save changes' : 'Create task'}
        </Button>
      </div>
    </form>
  );
}
