import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { FiCheckCircle, FiAlertCircle, FiInfo, FiX } from 'react-icons/fi';

const ToastContext = createContext(null);

const TYPES = {
  success: { icon: FiCheckCircle, color: 'text-success' },
  error: { icon: FiAlertCircle, color: 'text-danger' },
  info: { icon: FiInfo, color: 'text-info' },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const remove = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const add = useCallback(
    (type, message) => {
      const id = Date.now() + Math.random();
      setToasts((list) => [...list, { id, type, message }]);
      setTimeout(() => remove(id), 4000);
    },
    [remove]
  );

  // Usage anywhere: const toast = useToast(); toast.success('Saved')
  const toast = useMemo(
    () => ({
      success: (message) => add('success', message),
      error: (message) => add('error', message),
      info: (message) => add('info', message),
    }),
    [add]
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:bottom-auto sm:right-4 sm:top-4 sm:items-end"
      >
        {toasts.map(({ id, type, message }) => {
          const { icon: Icon, color } = TYPES[type];
          return (
            <div
              key={id}
              className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-line bg-card p-3.5 shadow-lg"
            >
              <Icon size={20} className={`mt-0.5 shrink-0 ${color}`} />
              <p className="flex-1 text-sm font-medium text-ink">{message}</p>
              <button
                onClick={() => remove(id)}
                aria-label="Dismiss message"
                className="text-muted hover:text-ink"
              >
                <FiX size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
