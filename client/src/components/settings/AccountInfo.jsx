import { FiCopy, FiLogOut } from 'react-icons/fi';
import Button from '../common/Button.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDate } from '../../utils/formatDate.js';

export default function AccountInfo({ user, onLogout }) {
  const toast = useToast();

  const copyUid = async () => {
    try {
      await navigator.clipboard.writeText(user.uid);
      toast.success('User ID copied.');
    } catch {
      toast.error('Could not copy. Select the ID and copy it manually.');
    }
  };

  return (
    <div>
      <dl className="space-y-3 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <dt className="text-muted">Email</dt>
          <dd className="break-all font-semibold text-ink">{user.email}</dd>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <dt className="text-muted">User ID</dt>
          <dd className="flex items-center gap-2">
            <code className="rounded-lg border border-line bg-page px-2.5 py-1 font-bold tracking-wide text-ink">{user.uid}</code>
            <button
              onClick={copyUid}
              aria-label="Copy User ID"
              className="rounded-lg p-1.5 text-muted transition-colors hover:bg-page hover:text-ink"
            >
              <FiCopy size={16} />
            </button>
          </dd>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <dt className="text-muted">Member since</dt>
          <dd className="font-semibold text-ink">{formatDate(user.createdAt)}</dd>
        </div>
      </dl>
      <p className="mt-3 text-xs text-muted">Share your User ID so a project owner can add you to a project. Your email cannot be changed here.</p>

      <div className="mt-5 border-t border-line pt-5">
        <Button variant="secondary" onClick={onLogout}>
          <FiLogOut size={16} />
          Log out
        </Button>
      </div>
    </div>
  );
}
