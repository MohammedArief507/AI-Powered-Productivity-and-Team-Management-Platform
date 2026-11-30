import { useState } from 'react';
import { FiUserPlus } from 'react-icons/fi';
import Input from '../common/Input.jsx';
import Select from '../common/Select.jsx';
import Button from '../common/Button.jsx';
import { getErrorMessage } from '../../utils/errors.js';

// Owners and managers type a User ID (like UH-7K2M9Q) or an email to add someone.
// Only the owner can choose the "Manager" role.
export default function AddMemberForm({ canChooseRole, onAdd }) {
  const [identifier, setIdentifier] = useState('');
  const [role, setRole] = useState('member');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!identifier.trim()) {
      setError('Enter the User ID or email of a registered user');
      return;
    }

    setSaving(true);
    try {
      await onAdd({ identifier: identifier.trim(), role: canChooseRole ? role : 'member' });
      setIdentifier('');
      setRole('member');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-5 border-t border-line pt-5" noValidate>
      <h3 className="text-sm font-bold text-ink">Add a person</h3>
      <p className="mt-0.5 text-sm text-muted">
        They must already have an account. Ask them for the User ID shown on their dashboard.
      </p>
      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
        <Input
          id="member-identifier"
          label="User ID or email"
          placeholder="UH-7K2M9Q or name@example.com"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          className="flex-1"
        />
        {canChooseRole && (
          <Select
            id="member-role"
            label="Role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            <option value="member">Member</option>
            <option value="manager">Manager</option>
          </Select>
        )}
        <Button type="submit" loading={saving}>
          <FiUserPlus size={17} />
          Add person
        </Button>
      </div>
      {error && (
        <p role="alert" className="mt-3 rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
