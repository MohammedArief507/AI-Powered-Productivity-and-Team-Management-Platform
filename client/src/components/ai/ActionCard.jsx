import { FiCheckCircle, FiXCircle, FiAlertTriangle, FiClock } from 'react-icons/fi';
import Button from '../common/Button.jsx';

// A change the assistant proposes. Nothing happens until the user presses Confirm.
// The text comes from the server, which wrote it from the checked details.
export default function ActionCard({ action, busy, onConfirm, onCancel }) {
  const done = {
    confirmed: { icon: FiCheckCircle, color: 'text-success', label: 'Done' },
    cancelled: { icon: FiXCircle, color: 'text-muted', label: 'Cancelled' },
    failed: { icon: FiAlertTriangle, color: 'text-danger', label: 'Not done' },
    expired: { icon: FiClock, color: 'text-muted', label: 'Expired' },
  }[action.status];

  return (
    <section aria-label="Proposed change" className="rounded-xl border-2 border-ai/50 bg-card p-3.5">
      <h4 className="text-xs font-bold text-ai">Needs your confirmation</h4>
      <p className="mt-1 break-words text-sm font-semibold text-ink">{action.summary}</p>

      {action.status === 'pending' ? (
        <div className="mt-3 flex gap-2">
          <Button onClick={() => onConfirm(action)} loading={busy} className="!py-1.5">
            Confirm
          </Button>
          <Button variant="secondary" onClick={() => onCancel(action)} disabled={busy} className="!py-1.5">
            Cancel
          </Button>
        </div>
      ) : (
        <p className={`mt-2 flex items-center gap-1.5 text-sm font-semibold ${done.color}`}>
          <done.icon size={16} />
          {done.label}
          {action.result && <span className="font-normal text-muted">: {action.result}</span>}
        </p>
      )}
    </section>
  );
}
