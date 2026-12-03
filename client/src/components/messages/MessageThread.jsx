import { Fragment, useLayoutEffect, useRef } from 'react';
import Button from '../common/Button.jsx';
import Spinner from '../common/Spinner.jsx';
import { dayKey, dayLabel, formatFull, formatTime } from '../../utils/messageTime.js';

const NEAR_BOTTOM = 120; // pixels

// The messages of one conversation. Give it a new `key` for each conversation.
export default function MessageThread({ messages, myId, hasMore, loadingOlder, onLoadOlder }) {
  const scroller = useRef(null);
  const nearBottom = useRef(true);
  const previous = useRef({ firstId: null, lastId: null, height: 0 });

  // Keep the view in the right place:
  //  - older messages loaded at the top: stay where you were
  //  - a new message: go to the bottom if it is yours or you were already at the bottom
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;

    const first = messages[0];
    const last = messages[messages.length - 1];
    const before = previous.current;

    if (before.lastId === null) {
      el.scrollTop = el.scrollHeight; // first time: show the newest messages
    } else if (first?._id !== before.firstId && last?._id === before.lastId) {
      el.scrollTop += el.scrollHeight - before.height; // older messages were added above
    } else if (last?._id !== before.lastId && (nearBottom.current || last.sender._id === myId)) {
      el.scrollTop = el.scrollHeight;
    }

    previous.current = { firstId: first?._id ?? null, lastId: last?._id ?? null, height: el.scrollHeight };
  }, [messages, myId]);

  const handleScroll = () => {
    const el = scroller.current;
    nearBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM;
  };

  return (
    <div ref={scroller} onScroll={handleScroll} className="flex-1 overflow-y-auto px-4 py-4">
      {hasMore && (
        <div className="mb-4 flex justify-center">
          <Button variant="secondary" onClick={onLoadOlder} loading={loadingOlder} className="!py-1.5">
            Load older messages
          </Button>
        </div>
      )}

      {messages.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted">No messages yet. Say hello!</p>
      ) : (
        <ul role="log" aria-label="Messages" aria-live="polite" className="space-y-3">
          {messages.map((message, index) => {
            const mine = message.sender._id === myId;
            const newDay = index === 0 || dayKey(messages[index - 1].timestamp) !== dayKey(message.timestamp);

            return (
              <Fragment key={message._id}>
                {newDay && (
                  <li className="flex justify-center py-1">
                    <span className="rounded-full bg-page px-3 py-1 text-xs font-semibold text-muted">
                      {dayLabel(message.timestamp)}
                    </span>
                  </li>
                )}
                <li className={`flex items-end gap-2 ${mine ? 'justify-end' : 'justify-start'}`}>
                  {!mine && (
                    <span
                      aria-hidden="true"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-extrabold text-on-primary"
                    >
                      {message.sender.username[0].toUpperCase()}
                    </span>
                  )}
                  <div className="max-w-[80%] sm:max-w-[65%]">
                    {!mine && <p className="mb-0.5 ml-1 text-xs font-semibold text-muted">{message.sender.username}</p>}
                    <p
                      className={`whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm ${
                        mine
                          ? 'rounded-br-md bg-primary text-on-primary'
                          : 'rounded-bl-md border border-line bg-page text-ink'
                      }`}
                    >
                      {message.text}
                    </p>
                    <time
                      dateTime={message.timestamp}
                      title={formatFull(message.timestamp)}
                      className={`mt-0.5 block px-1 text-[11px] text-muted ${mine ? 'text-right' : ''}`}
                    >
                      {formatTime(message.timestamp)}
                    </time>
                  </div>
                </li>
              </Fragment>
            );
          })}
        </ul>
      )}

      {loadingOlder && messages.length === 0 && (
        <div className="flex justify-center text-primary">
          <Spinner size={20} />
        </div>
      )}
    </div>
  );
}
