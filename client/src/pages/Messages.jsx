import { useCallback, useEffect, useRef, useState } from 'react';
import { FiArrowLeft, FiUsers, FiAlertCircle } from 'react-icons/fi';
import Button from '../components/common/Button.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import Spinner from '../components/common/Spinner.jsx';
import ConversationList, { conversationKey } from '../components/messages/ConversationList.jsx';
import MessageThread from '../components/messages/MessageThread.jsx';
import MessageComposer from '../components/messages/MessageComposer.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import {
  getConversations,
  getDirectMessages,
  getProjectMessages,
  sendDirectMessage,
  sendProjectMessage,
} from '../services/messageApi.js';
import { getErrorMessage } from '../utils/errors.js';

// Newest conversation first; chats without messages last
const sortConversations = (list) =>
  [...list].sort((a, b) => {
    if (a.lastMessage && b.lastMessage) return new Date(b.lastMessage.timestamp) - new Date(a.lastMessage.timestamp);
    if (a.lastMessage) return -1;
    if (b.lastMessage) return 1;
    return a.title.localeCompare(b.title);
  });

const splitKey = (key) => key.split(':'); // "direct:123" -> ["direct", "123"]

const loadHistory = (key, params) => {
  const [type, id] = splitKey(key);
  return type === 'direct' ? getDirectMessages(id, params) : getProjectMessages(id, params);
};

const emptyThread = { messages: [], hasMore: false, loading: false, error: '' };

export default function Messages() {
  const { user } = useAuth();
  const { socket, connected } = useSocket();
  const toast = useToast();

  const [conversations, setConversations] = useState([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState('');

  const [selectedKey, setSelectedKey] = useState(null);
  const [thread, setThread] = useState(emptyThread);
  const [loadingOlder, setLoadingOlder] = useState(false);

  // Refs let the live-message handler always see the current chat
  const selectedRef = useRef(null);
  selectedRef.current = selectedKey;
  const threadRequest = useRef(0);

  // ----- Loading -----
  const loadConversations = useCallback(async () => {
    try {
      const { data } = await getConversations();
      setConversations(data.conversations);
      setListError('');
    } catch (err) {
      setListError(getErrorMessage(err));
    } finally {
      setListLoading(false);
    }
  }, []);

  const loadThread = useCallback(async (key) => {
    const requestId = ++threadRequest.current;
    setThread({ ...emptyThread, loading: true });
    try {
      const { data } = await loadHistory(key);
      if (requestId !== threadRequest.current) return;
      setThread({ messages: data.messages, hasMore: data.hasMore, loading: false, error: '' });
    } catch (err) {
      if (requestId !== threadRequest.current) return;
      setThread({ ...emptyThread, error: getErrorMessage(err) });
    }
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (selectedKey) loadThread(selectedKey);
    else setThread(emptyThread);
  }, [selectedKey, loadThread]);

  // ----- A message arrived (live) or was just sent by me -----
  const applyMessage = useCallback(
    (key, message) => {
      let known = true;
      setConversations((list) => {
        if (!list.some((c) => conversationKey(c) === key)) {
          known = false;
          return list;
        }
        return sortConversations(
          list.map((c) =>
            conversationKey(c) === key
              ? {
                  ...c,
                  lastMessage: {
                    text: message.text,
                    timestamp: message.timestamp,
                    senderId: message.sender._id,
                    senderName: message.sender.username,
                  },
                }
              : c
          )
        );
      });
      if (!known) loadConversations(); // a chat we have not seen yet

      if (key === selectedRef.current) {
        setThread((t) => (t.messages.some((m) => m._id === message._id) ? t : { ...t, messages: [...t.messages, message] }));
      }
    },
    [loadConversations]
  );

  useEffect(() => {
    if (!socket) return undefined;

    const onNew = ({ conversation, message }) => applyMessage(conversation, message);

    // After a lost connection, fetch what we missed
    let wasConnected = socket.connected;
    const onConnect = () => {
      if (wasConnected) {
        loadConversations();
        if (selectedRef.current) loadThread(selectedRef.current);
      }
      wasConnected = true;
    };

    socket.on('message:new', onNew);
    socket.on('connect', onConnect);
    return () => {
      socket.off('message:new', onNew);
      socket.off('connect', onConnect);
    };
  }, [socket, applyMessage, loadConversations, loadThread]);

  // ----- Actions -----
  // MessageComposer calls this. If it throws, the composer shows the error.
  const handleSend = async (text) => {
    const [type, id] = splitKey(selectedKey);
    const { data } = type === 'direct' ? await sendDirectMessage(id, text) : await sendProjectMessage(id, text);
    applyMessage(selectedKey, data.message); // the live copy of this message is ignored (same id)
  };

  const handleLoadOlder = async () => {
    const key = selectedKey;
    setLoadingOlder(true);
    try {
      const { data } = await loadHistory(key, { before: thread.messages[0]._id });
      if (key !== selectedRef.current) return;
      setThread((t) => ({ ...t, messages: [...data.messages, ...t.messages], hasMore: data.hasMore }));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoadingOlder(false);
    }
  };

  const selected = conversations.find((c) => conversationKey(c) === selectedKey);

  // ----- Screen -----
  const renderChat = () => {
    if (!selected) {
      return (
        <div className="hidden flex-1 items-center justify-center p-6 lg:flex">
          <p className="text-muted">Choose a conversation to start chatting.</p>
        </div>
      );
    }

    return (
      <section aria-label={`Chat with ${selected.title}`} className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-line px-4 py-3">
          <button
            onClick={() => setSelectedKey(null)}
            aria-label="Back to conversations"
            className="rounded-lg p-1.5 text-ink hover:bg-page lg:hidden"
          >
            <FiArrowLeft size={20} />
          </button>
          <span
            aria-hidden="true"
            className={`flex h-10 w-10 shrink-0 items-center justify-center font-extrabold ${
              selected.type === 'group'
                ? 'rounded-xl bg-info/15 text-blue-600 dark:text-blue-300'
                : 'rounded-full bg-primary text-on-primary'
            }`}
          >
            {selected.type === 'group' ? <FiUsers size={19} /> : selected.title[0].toUpperCase()}
          </span>
          <div className="min-w-0">
            <h3 className="truncate font-bold text-ink">{selected.title}</h3>
            <p className="truncate text-xs text-muted">
              {selected.type === 'group' ? `Project chat · ${selected.memberCount} members` : selected.uid}
            </p>
          </div>
        </header>

        {thread.loading ? (
          <div className="flex flex-1 items-center justify-center text-primary">
            <Spinner size={30} />
          </div>
        ) : thread.error ? (
          <div className="flex-1 p-4">
            <EmptyState
              icon={FiAlertCircle}
              title="Could not load this chat"
              description={thread.error}
              action={<Button onClick={() => loadThread(selectedKey)}>Try again</Button>}
            />
          </div>
        ) : (
          <MessageThread
            key={selectedKey}
            messages={thread.messages}
            myId={user._id}
            hasMore={thread.hasMore}
            loadingOlder={loadingOlder}
            onLoadOlder={handleLoadOlder}
          />
        )}

        <MessageComposer key={`composer-${selectedKey}`} onSend={handleSend} />
      </section>
    );
  };

  return (
    <div className="space-y-3">
      <p className="flex items-center gap-2 text-sm text-muted">
        <span className={`h-2 w-2 rounded-full ${connected ? 'bg-success' : 'bg-warning'}`} aria-hidden="true" />
        {connected ? 'Live: new messages appear instantly.' : 'Connecting. You can still send messages.'}
      </p>

      <div className="flex h-[calc(100dvh-10rem)] min-h-[30rem] overflow-hidden rounded-2xl border border-line bg-card">
        <aside
          aria-label="Conversations"
          className={`w-full flex-col border-line lg:flex lg:w-80 lg:shrink-0 lg:border-r ${selectedKey ? 'hidden' : 'flex'}`}
        >
          <div className="overflow-y-auto">
            {listLoading ? (
              <div className="flex justify-center py-10 text-primary">
                <Spinner size={28} />
              </div>
            ) : listError ? (
              <div className="p-4 text-center">
                <p className="text-sm text-danger">{listError}</p>
                <Button variant="secondary" onClick={loadConversations} className="mt-3">
                  Try again
                </Button>
              </div>
            ) : (
              <ConversationList
                conversations={conversations}
                selectedKey={selectedKey}
                myId={user._id}
                onSelect={setSelectedKey}
              />
            )}
          </div>
        </aside>

        <div className={`min-w-0 flex-1 ${selectedKey ? 'flex' : 'hidden lg:flex'}`}>{renderChat()}</div>
      </div>
    </div>
  );
}
