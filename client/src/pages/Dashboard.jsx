import { FiCopy } from 'react-icons/fi';
import Button from '../components/common/Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate } from '../utils/formatDate.js';

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

// Temporary dashboard. Real statistics and charts are added in Step 8.
export default function Dashboard() {
  const { user } = useAuth();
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
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-ink sm:text-3xl">
          {greeting()}, {user.username}
        </h2>
        <p className="mt-1 text-muted">This is your workspace.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-2xl border border-line bg-card p-5">
          <h3 className="text-base font-bold text-ink">Your user ID</h3>
          <p className="mt-1 text-sm text-muted">
            Give this ID to a project owner so they can add you to their project.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <code className="rounded-xl border border-line bg-page px-3.5 py-2 text-lg font-bold tracking-wide text-ink">
              {user.uid}
            </code>
            <Button variant="secondary" onClick={copyUid}>
              <FiCopy size={16} />
              Copy ID
            </Button>
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-card p-5">
          <h3 className="text-base font-bold text-ink">Account</h3>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Email</dt>
              <dd className="truncate font-semibold text-ink">{user.email}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Member since</dt>
              <dd className="font-semibold text-ink">{formatDate(user.createdAt)}</dd>
            </div>
          </dl>
        </section>
      </div>

      <section className="rounded-2xl border border-dashed border-line bg-card p-5 text-sm text-muted">
        Task statistics, deadlines and charts are added to this page in Step 8.
      </section>
    </div>
  );
}
