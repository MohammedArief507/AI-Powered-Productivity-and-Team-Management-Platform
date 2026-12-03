import { useState } from 'react';
import { FiSend } from 'react-icons/fi';
import Button from '../common/Button.jsx';
import { getErrorMessage } from '../../utils/errors.js';

const MAX = 2000;

// The box at the bottom. Enter sends, Shift + Enter starts a new line.
export default function MessageComposer({ onSend }) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const canSend = text.trim().length > 0 && !sending;

  const send = async () => {
    if (!canSend) return;
    setSending(true);
    setError('');
    try {
      await onSend(text.trim());
      setText(''); // clear only after it was really sent
    } catch (err) {
      setError(getErrorMessage(err)); // the text stays so nothing is lost
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div className="border-t border-line p-3">
      {error && (
        <p role="alert" className="mb-2 rounded-xl border border-danger/40 bg-danger/10 px-3 py-2 text-sm font-medium text-danger">
          {error}
        </p>
      )}
      <div className="flex items-end gap-2">
        <label htmlFor="message-text" className="sr-only">
          Message
        </label>
        <textarea
          id="message-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          maxLength={MAX}
          placeholder="Type a message"
          className="max-h-32 min-h-[2.75rem] flex-1 resize-none rounded-xl border border-line bg-card px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
        />
        <Button onClick={send} disabled={!canSend} loading={sending} aria-label="Send message" className="!h-11 !px-3.5">
          <FiSend size={18} />
        </Button>
      </div>
      {text.length > MAX - 200 && (
        <p className="mt-1 text-right text-xs text-muted">
          {text.length} / {MAX}
        </p>
      )}
    </div>
  );
}
