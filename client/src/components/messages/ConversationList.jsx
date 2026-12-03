import { Link } from 'react-router-dom';
import { FiUsers, FiMessageSquare } from 'react-icons/fi';
import { shortStamp } from '../../utils/messageTime.js';

// "project:123" or "direct:456"
export const conversationKey = (conversation) =>
  `${conversation.type === 'group' ? 'project' : 'direct'}:${conversation.id}`;

const previewText = (conversation, myId) => {
  const last = conversation.lastMessage;
  if (!last) return 'No messages yet';
  if (String(last.senderId) === String(myId)) return `You: ${last.text}`;
  return conversation.type === 'group' ? `${last.senderName}: ${last.text}` : last.text;
};

export default function ConversationList({ conversations, selectedKey, myId, onSelect }) {
  if (conversations.length === 0) {
    return (
      <div className="p-6 text-center">
        <span className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/15 text-primary">
          <FiMessageSquare size={22} />
        </span>
        <p className="font-bold text-ink">No conversations yet</p>
        <p className="mt-1 text-sm text-muted">Join or create a project to chat with your team.</p>
        <Link to="/projects" className="mt-3 inline-block text-sm font-semibold text-primary hover:underline">
          Go to projects
        </Link>
      </div>
    );
  }

  return (
    <ul>
      {conversations.map((conversation) => {
        const key = conversationKey(conversation);
        const selected = key === selectedKey;

        return (
          <li key={key}>
            <button
              onClick={() => onSelect(key)}
              aria-current={selected ? 'true' : undefined}
              className={`flex w-full items-center gap-3 border-b border-line px-4 py-3 text-left transition-colors hover:bg-page ${
                selected ? 'bg-page' : ''
              }`}
            >
              <span
                aria-hidden="true"
                className={`flex h-11 w-11 shrink-0 items-center justify-center text-base font-extrabold ${
                  conversation.type === 'group'
                    ? 'rounded-xl bg-info/15 text-blue-600 dark:text-blue-300'
                    : 'rounded-full bg-primary text-on-primary'
                }`}
              >
                {conversation.type === 'group' ? <FiUsers size={20} /> : conversation.title[0].toUpperCase()}
              </span>

              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate font-bold text-ink">{conversation.title}</span>
                  {conversation.lastMessage && (
                    <span className="shrink-0 text-xs text-muted">{shortStamp(conversation.lastMessage.timestamp)}</span>
                  )}
                </span>
                <span className="block truncate text-sm text-muted">{previewText(conversation, myId)}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
