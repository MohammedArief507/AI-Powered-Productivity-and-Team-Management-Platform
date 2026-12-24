import { useState } from 'react';
import Input from '../common/Input.jsx';
import Textarea from '../common/Textarea.jsx';
import Button from '../common/Button.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { updateProfile } from '../../services/userApi.js';
import { getErrorMessage } from '../../utils/errors.js';

const PHONE = /^$|^\+?[0-9][0-9\s\-()]{5,18}$/;

export default function ProfileForm({ user, onSaved }) {
  const toast = useToast();

  // What is saved right now (the form is "unchanged" when it matches this)
  const saved = {
    username: user.username,
    fullName: user.profile?.fullName || '',
    bio: user.profile?.bio || '',
    phone: user.profile?.phone || '',
  };

  const [form, setForm] = useState(saved);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  const changed = Object.keys(saved).some((key) => form[key].trim() !== saved[key]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const validate = () => {
    const found = {};
    const username = form.username.trim();
    if (username.length < 3 || username.length > 30) found.username = 'Username must be 3 to 30 characters';
    if (form.fullName.trim().length > 60) found.fullName = 'Full name must be at most 60 characters';
    if (form.bio.trim().length > 200) found.bio = 'Bio must be at most 200 characters';
    if (!PHONE.test(form.phone.trim())) found.phone = 'Enter a valid phone number, for example +91 98765 43210';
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
      const { data } = await updateProfile({
        username: form.username.trim(),
        fullName: form.fullName.trim(),
        bio: form.bio.trim(),
        phone: form.phone.trim(),
      });
      onSaved(data.user);
      setForm({
        username: data.user.username,
        fullName: data.user.profile.fullName,
        bio: data.user.profile.bio,
        phone: data.user.profile.phone,
      });
      toast.success('Profile saved.');
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <Input
        id="profile-username"
        name="username"
        label="Username"
        autoComplete="username"
        value={form.username}
        onChange={handleChange}
        error={errors.username}
        maxLength={30}
      />
      <Input
        id="profile-fullname"
        name="fullName"
        label="Full name (optional)"
        autoComplete="name"
        value={form.fullName}
        onChange={handleChange}
        error={errors.fullName}
        maxLength={60}
      />
      <div>
        <Textarea
          id="profile-bio"
          name="bio"
          label="Bio (optional)"
          rows={3}
          placeholder="A line about you or your role"
          value={form.bio}
          onChange={handleChange}
          error={errors.bio}
          maxLength={200}
        />
        <p className="mt-1 text-right text-xs text-muted">{form.bio.length} / 200</p>
      </div>
      <Input
        id="profile-phone"
        name="phone"
        type="tel"
        label="Phone (optional)"
        autoComplete="tel"
        placeholder="+91 98765 43210"
        value={form.phone}
        onChange={handleChange}
        error={errors.phone}
      />

      <p className="rounded-xl bg-page px-3.5 py-2.5 text-sm text-muted">
        People who share a project with you can see your username, full name and bio. Your phone number is never shown to anyone.
      </p>

      {serverError && (
        <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-sm font-medium text-danger">
          {serverError}
        </p>
      )}

      <div className="flex items-center justify-end gap-3">
        {!changed && <span className="text-sm text-muted">No changes to save</span>}
        <Button type="submit" loading={saving} disabled={!changed}>
          Save profile
        </Button>
      </div>
    </form>
  );
}
