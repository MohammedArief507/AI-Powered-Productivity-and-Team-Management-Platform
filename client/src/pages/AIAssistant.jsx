import { useCallback, useEffect, useRef, useState } from 'react';
import { FiCpu, FiTrash2, FiAlertCircle } from 'react-icons/fi';
import Button from '../components/common/Button.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import Spinner from '../components/common/Spinner.jsx';
import AIMessage from '../components/ai/AIMessage.jsx';
import AIComposer from '../components/ai/AIComposer.jsx';
import SuggestionChips from '../components/ai/SuggestionChips.jsx';
import { useToast } from '../context/ToastContext.jsx';
import {
  getAIStatus,
  getAIConversation,
  sendAIMessage,
  clearAIConversation,
  confirmAIAction,
  cancelAIAction,
} from '../services/aiApi.js';
import { getErrorMessage } from '../utils/errors.js';

export default function AIAssistant() {
  const toast = useToast();

  const [status, setStatus] = useState(null); // { configured, model }
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [thinking, setThinking] = useState(false);
  const [busyActionId, setBusyActionId] = useState(null);
  const [clearOpen, setClearOpen] = useState(false);
  const [clearing, setClearing] = useState(false);

  const scroller = useRef(null);
  const sendingRef = useRef(false);
  const streamAbortRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const [statusRes, conversationRes] = await Promise.all([getAIStatus(), getAIConversation()]);
      setStatus(statusRes.data);
      setMessages(conversationRes.data.messages);
      setLoadError('');
    } catch (err) {
      setLoadError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => () => streamAbortRef.current?.abort(), []);

  // Keep the newest message in view
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, thinking]);

  // ----- Sending -----
  // Throws if it fails, so the composer can keep the text and show the error.
  const send = async (text) => {
    if (sendingRef.current) return;
    sendingRef.current = true;
    const abortController = new AbortController();
    streamAbortRef.current = abortController;
    const temporaryId = `temp-user-${Date.now()}`;
    const assistantId = `temp-assistant-${Date.now()}`;
    const createdAt = new Date().toISOString();
    const temporary = { _id: temporaryId, role: 'user', content: text, cards: [], actions: [], createdAt };
    const temporaryAssistant = {
      _id: assistantId,
      role: 'assistant',
      content: '',
      cards: [],
      actions: [],
      createdAt,
      isStreaming: true,
    };
    setMessages((list) => [...list, temporary, temporaryAssistant]);
    setThinking(true);
    try {
      const { data } = await sendAIMessage(text, { signal: abortController.signal });
      setMessages((list) => [
        ...list.filter((item) => item._id !== temporaryId && item._id !== assistantId),
        data.userMessage,
        data.message,
      ]);
    } catch (err) {
      setMessages((list) => list.filter((item) => item._id !== temporaryId && item._id !== assistantId));
      throw err;
    } finally {
      if (streamAbortRef.current === abortController) streamAbortRef.current = null;
      sendingRef.current = false;
      setThinking(false);
    }
  };

  // Used by the suggestion buttons and card buttons, which have no text box to show an error in
  const ask = async (text) => {
    if (sendingRef.current) return;
    try {
      await send(text);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  // ----- Confirming or cancelling a proposed change -----
  const answerAction = async (action, request) => {
    setBusyActionId(action._id);
    try {
      const { data } = await request(action._id);
      setMessages((list) => [
        ...list.map((m) => ({ ...m, actions: m.actions.map((a) => (a._id === action._id ? data.action : a)) })),
        data.message,
      ]);
    } catch (err) {
      toast.error(getErrorMessage(err));
      load(); // show the real state of the request
    } finally {
      setBusyActionId(null);
    }
  };

  const handleClear = async () => {
    if (sendingRef.current) return;
    setClearing(true);
    try {
      await clearAIConversation();
      setMessages([]);
      setClearOpen(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setClearing(false);
    }
  };

  // ----- Screen -----
  if (loading) {
    return (
      <div className="flex justify-center py-20 text-ai">
        <Spinner size={36} />
      </div>
    );
  }

  if (loadError) {
    return (
      <EmptyState
        icon={FiAlertCircle}
        title="Could not open the assistant"
        description={loadError}
        action={<Button onClick={load}>Try again</Button>}
      />
    );
  }

  const configured = status?.configured;

  return (
    <div className="flex h-[calc(100dvh-8.5rem)] min-h-[32rem] flex-col overflow-hidden rounded-2xl border border-line bg-card">
      <header className="flex items-center gap-3 border-b border-line px-4 py-3">
        <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ai text-white">
          <FiCpu size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-bold text-ink">Your assistant</h3>
          <p className="truncate text-xs text-muted">Answers come from your own tasks and projects. It asks before it changes anything.</p>
        </div>
        {messages.length > 0 && (
          <Button variant="secondary" onClick={() => setClearOpen(true)} disabled={thinking || clearing} className="!px-3 !py-1.5">
            <FiTrash2 size={15} />
            Clear chat
          </Button>
        )}
      </header>

      {!configured && (
        <p role="alert" className="border-b border-warning/40 bg-warning/15 px-4 py-2.5 text-sm font-medium text-amber-800 dark:text-amber-300">
          The assistant is not set up yet. Add GEMINI_API_KEY to the server .env file and restart the server.
        </p>
      )}

      <div ref={scroller} className="flex-1 overflow-y-auto px-4 py-4">
        {messages.length === 0 ? (
          <div className="mx-auto max-w-xl py-6 text-center">
            <span aria-hidden="true" className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-ai/15 text-ai">
              <FiCpu size={28} />
            </span>
            <h3 className="text-xl font-extrabold text-ink">How can I help today?</h3>
            <p className="mt-1 text-sm text-muted">Try one of these, or type your own question.</p>
            <div className="mt-5">
              <SuggestionChips onPick={ask} disabled={!configured || thinking} />
            </div>
          </div>
        ) : (
          <ul aria-label="Conversation" className="space-y-4">
            {messages.map((message) => (
              <AIMessage
                key={message._id}
                message={message}
                busyActionId={busyActionId}
                onConfirm={(action) => answerAction(action, confirmAIAction)}
                onCancel={(action) => answerAction(action, cancelAIAction)}
                onAsk={ask}
              />
            ))}
          </ul>
        )}

      </div>

      {messages.length > 0 && <SuggestionChips onPick={ask} disabled={!configured || thinking} compact />}
      <AIComposer onSend={send} disabled={!configured || thinking} />

      <ConfirmDialog
        open={clearOpen}
        title="Clear this conversation?"
        message="The chat history will be deleted. Changes you already confirmed stay as they are."
        confirmLabel="Clear chat"
        loading={clearing}
        onConfirm={handleClear}
        onCancel={() => setClearOpen(false)}
      />
    </div>
  );
}
