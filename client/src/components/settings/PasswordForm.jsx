import { useState } from 'react';
import Input from '../common/Input.jsx';
import Button from '../common/Button.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { changePassword } from '../../services/userApi.js';
import { getErrorMessage } from '../../utils/errors.js';

const empty = { currentPassword: '', newPassword: '', confirm: '' };

export default function PasswordForm({ onChanged }) {
  const toast = useToast();
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const validate = () => {
    const found = {};
    if (!form.currentPassword) found.currentPassword = 'Enter your current password';
    if (form.newPassword.length < 6) found.newPassword = 'New password must be at least 6 characters';
    else if (form.newPassword.length > 72) found.newPassword = 'New password must be at most 72 characters';
    else if (form.newPassword === form.currentPassword) found.newPassword = 'Choose a password that is different from the current one';
    if (form.confirm !== form.newPassword) found.confirm = 'Passwords do not match';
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
      const { data } = await changePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      // Other devices are logged out. This device gets a fresh token so it stays logged in.
      localStorage.setItem('token', data.token);
      onChanged(data.user);
      setForm(empty);
      toast.success('Password changed. Your other devices were logged out.');
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <Input
        id="current-password"
        name="currentPassword"
        type="password"
        label="Current password"
        autoComplete="current-password"
        value={form.currentPassword}
        onChange={handleChange}
        error={errors.currentPassword}
      />
      <Input
        id="new-password"
        name="newPassword"
        type="password"
        label="New password"
        autoComplete="new-password"
        placeholder="At least 6 characters"
        value={form.newPassword}
        onChange={handleChange}
        error={errors.newPassword}
      />
      <Input
        id="confirm-password"
        name="confirm"
        type="password"
        label="Confirm new password"
        autoComplete="new-password"
        value={form.confirm}
        onChange={handleChange}
        error={errors.confirm}
      />

      {serverError && (
        <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-sm font-medium text-danger">
          {serverError}
        </p>
      )}

      <div className="flex justify-end">
        <Button type="submit" loading={saving}>
          Change password
        </Button>
      </div>
    </form>
  );
}
