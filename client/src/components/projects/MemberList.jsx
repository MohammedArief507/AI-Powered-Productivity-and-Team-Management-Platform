import { FiUserMinus, FiLogOut } from 'react-icons/fi';
import Badge from '../common/Badge.jsx';
import { roleLabel, roleTone } from './ProjectCard.jsx';

// Who can do what (the server checks these rules again):
//   owner    can change roles and remove anyone except themselves
//   manager  can remove regular members
//   anyone   can leave, except the owner
export default function MemberList({ members, myRole, currentUserId, onChangeRole, onRemove }) {
  return (
    <ul className="divide-y divide-line">
      {members.map((member) => {
        const { user } = member;
        const isSelf = user._id === currentUserId;
        const canRemove =
          member.role !== 'owner' &&
          (isSelf || myRole === 'owner' || (myRole === 'manager' && member.role === 'member'));

        return (
          <li key={user._id} className="flex flex-wrap items-center gap-3 py-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-extrabold text-on-primary">
              {user.username[0].toUpperCase()}
            </span>

            <div className="min-w-0 flex-1">
              <p className="truncate font-bold text-ink">
                {user.username}
                {isSelf && <span className="ml-1.5 text-sm font-medium text-muted">(you)</span>}
              </p>
              <p className="truncate text-sm text-muted">
                {user.uid} · {user.email}
              </p>
            </div>

            {myRole === 'owner' && member.role !== 'owner' ? (
              <select
                aria-label={`Role for ${user.username}`}
                value={member.role}
                onChange={(e) => onChangeRole(member, e.target.value)}
                className="rounded-xl border border-line bg-card px-3 py-1.5 text-sm font-semibold text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
              >
                <option value="member">Member</option>
                <option value="manager">Manager</option>
              </select>
            ) : (
              <Badge tone={roleTone[member.role]}>{roleLabel[member.role]}</Badge>
            )}

            {canRemove && (
              <button
                onClick={() => onRemove(member)}
                aria-label={isSelf ? 'Leave project' : `Remove ${user.username}`}
                title={isSelf ? 'Leave project' : `Remove ${user.username}`}
                className="rounded-lg p-2 text-muted transition-colors hover:bg-danger/10 hover:text-danger"
              >
                {isSelf ? <FiLogOut size={17} /> : <FiUserMinus size={17} />}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
