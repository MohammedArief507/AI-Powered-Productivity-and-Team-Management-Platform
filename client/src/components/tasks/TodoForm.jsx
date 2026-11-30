import { useState } from 'react';
import Input from '../common/Input.jsx';
import Textarea from '../common/Textarea.jsx';
import Select from '../common/Select.jsx';
import Button from '../common/Button.jsx';
import { toInputDate } from '../../utils/dates.js';
import { getErrorMessage } from '../../utils/errors.js';

// Used for both "Add task" (todo is empty) and "Edit task" (todo is filled in)
export default function TodoForm({ todo, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    title: todo?.title || '',
    description: todo?.description || '',
    priority: todo?.priority || 'medium',
    dueDate: toInputDate(todo?.dueDate),
  });
  const [titleError, setTitleError] = useState('');
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    if (!form.title.trim()) {
      setTitleError('Enter a title for the task');
      return;
    }
    setTitleError('');

    setSaving(true);
    try {
      await onSubmit({ ...form, title: form.title.trim() });
    } catch (err) {
      setServerError(getErrorMessage(err));
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <Input
        id="todo-title"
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
        id="todo-description"
        name="description"
        label="Description (optional)"
        placeholder="Add any details"
        rows={3}
        maxLength={1000}
        value={form.description}
        onChange={handleChange}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select id="todo-priority" name="priority" label="Priority" value={form.priority} onChange={handleChange}>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </Select>
        <Input
          id="todo-due"
          name="dueDate"
          type="date"
          label="Due date (optional)"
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
          {todo ? 'Save changes' : 'Add task'}
        </Button>
      </div>
    </form>
  );
}
