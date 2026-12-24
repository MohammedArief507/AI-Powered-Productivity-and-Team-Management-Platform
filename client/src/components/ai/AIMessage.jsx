import { FiCpu } from 'react-icons/fi';
import FormattedText from './FormattedText.jsx';
import ResultCard from './ResultCards.jsx';
import ActionCard from './ActionCard.jsx';
import Spinner from '../common/Spinner.jsx';
import { formatFull, formatTime } from '../../utils/messageTime.js';

export default function AIMessage({ message, busyActionId, onConfirm, onCancel, onAsk }) {
  const mine = message.role === 'user';

  return (
    <li className={`flex gap-2 ${mine ? 'justify-end' : 'justify-start'}`}>
      {!mine && (
        <span aria-hidden="true" className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ai text-white">
          <FiCpu size={16} />
        </span>
      )}

      <div className={`min-w-0 ${mine ? 'max-w-[85%] sm:max-w-[70%]' : 'w-full max-w-[44rem]'}`}>
        <div
          className={`rounded-2xl px-3.5 py-2.5 text-sm ${
            mine ? 'whitespace-pre-wrap break-words rounded-br-md bg-primary text-on-primary' : 'rounded-bl-md border border-line bg-page text-ink'
          }`}
        >
          {mine ? (
            message.content
          ) : message.content ? (
            <FormattedText text={message.content} />
          ) : message.isStreaming ? (
            <span role="status" className="flex items-center gap-2 text-muted">
              <Spinner size={14} className="text-ai" />
              Thinking…
            </span>
          ) : null}
        </div>

        {message.cards?.length > 0 && (
          <div className="mt-2 space-y-2">
            {message.cards.map((card, index) => (
              <ResultCard key={index} card={card} onAsk={onAsk} />
            ))}
          </div>
        )}

        {message.actions?.length > 0 && (
          <div className="mt-2 space-y-2">
            {message.actions.map((action) => (
              <ActionCard
                key={action._id}
                action={action}
                busy={busyActionId === action._id}
                onConfirm={onConfirm}
                onCancel={onCancel}
              />
            ))}
          </div>
        )}

        <time
          dateTime={message.createdAt}
          title={formatFull(message.createdAt)}
          className={`mt-0.5 block px-1 text-[11px] text-muted ${mine ? 'text-right' : ''}`}
        >
          {formatTime(message.createdAt)}
        </time>
      </div>
    </li>
  );
}
