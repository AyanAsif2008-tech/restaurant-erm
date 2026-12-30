import { createContext, useCallback, useContext, useState } from 'react';
import { BellRing, CircleAlert, CircleCheck } from 'lucide-react';

const ToastContext = createContext(null);
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const show = useCallback((message, type = 'success') => {
    const key = Math.random();
    setToasts((list) => [...list.slice(-2), { key, message, type }]);
    setTimeout(() => setToasts((list) => list.filter((t) => t.key !== key)), 4500);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="fixed inset-x-4 bottom-20 z-[60] flex flex-col items-center gap-2 sm:left-auto sm:bottom-4 sm:items-end" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.key} className="flex max-w-sm items-center gap-2 rounded-xl bg-ink px-4 py-3 text-sm text-white shadow-lg">
            {t.type === 'alert' ? <BellRing size={18} className="shrink-0 text-amber-300" /> : t.type === 'error' ? <CircleAlert size={18} className="shrink-0 text-red-300" /> : <CircleCheck size={18} className="shrink-0 text-green-300" />}
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
