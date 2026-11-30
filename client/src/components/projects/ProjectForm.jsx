import { useState } from 'react';
import Input from '../common/Input.jsx';
import Textarea from '../common/Textarea.jsx';
import Button from '../common/Button.jsx';
import { todayString, toInputDate } from '../../utils/dates.js';
import { getErrorMessage } from '../../utils/errors.js';

// Used for both "New project" (project is empty) and "Edit project"
export default function ProjectForm({ project, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    projectName: project?.projectName || '',
    description: project?.description || '',
    startDate: project ? toInputDate(project.startDate) : todayString(),
    endDate: project ? toInputDate(project.endDate) : '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const validate = () => {
    const found = {};
    if (form.projectName.trim().length < 2) found.projectName = 'Enter a project name (at least 2 characters)';
    if (!form.startDate) found.startDate = 'Choose a start date';
    if (!form.endDate) found.endDate = 'Choose an end date';
    if (form.startDate && form.endDate && form.endDate < form.startDate) {
      found.endDate = 'The end date cannot be before the start date';
    }
    return found;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      await onSubmit({ ...form, projectName: form.projectName.trim() });
    } catch (err) {
      setServerError(getErrorMessage(err));
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <Input
        id="project-name"
        name="projectName"
        label="Project name"
        placeholder="For example, Website redesign"
        value={form.projectName}
        onChange={handleChange}
        error={errors.projectName}
        maxLength={100}
        autoFocus
      />
      <Textarea
        id="project-description"
        name="description"
        label="Description (optional)"
        placeholder="What is this project about?"
        rows={3}
        maxLength={1000}
        value={form.description}
        onChange={handleChange}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          id="project-start"
          name="startDate"
          type="date"
          label="Start date"
          value={form.startDate}
          onChange={handleChange}
          error={errors.startDate}
        />
        <Input
          id="project-end"
          name="endDate"
          type="date"
          label="End date"
          value={form.endDate}
          onChange={handleChange}
          error={errors.endDate}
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
          {project ? 'Save changes' : 'Create project'}
        </Button>
      </div>
    </form>
  );
}
