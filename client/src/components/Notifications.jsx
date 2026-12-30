import { useEffect, useRef, useState } from 'react';
import { Bell } from 'lucide-react';
import { api } from '../services/api.js';
import { useApi } from '../hooks/useApi.js';
import { useLive } from '../hooks/useLive.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Button, Modal, Empty } from './ui.jsx';

/** Loads the alerts once for the whole layout and pops an alert mark when a new one arrives. */
export function useAlerts() {
  const { data, reload } = useApi('/settings/notifications');
  const toast = useToast();
  const seen = useRef(null);
  useLive(['notifications'], reload);
  useEffect(() => {
    if (!data) return;
    const fresh = seen.current ? data.filter((n) => !seen.current.has(n._id)) : [];
    if (fresh.length) toast(fresh.length === 1 ? fresh[0].message : `${fresh.length} new alerts`, 'alert');
    seen.current = new Set([...(seen.current ?? []), ...data.map((n) => n._id)]);
  }, [data, toast]);
  return { data, reload };
}

export default function Notifications({ alerts: { data, reload }, wide }) {
  const { dateTime } = useAuth();
  const [open, setOpen] = useState(false);
  const count = data?.length ?? 0;
  return (
    <>
      <button type="button" aria-label={`Notifications, ${count} unread`} onClick={() => setOpen(true)} className={`relative shrink-0 rounded-xl bg-card ${wide ? 'mx-3 flex min-h-11 items-center gap-3 px-3 text-sm font-medium' : 'grid size-11 place-items-center'}`}>
        <Bell size={19} strokeWidth={1.75} />
        {wide && 'Notifications'}
        {count > 0 && <span className="num alert-mark absolute -right-1 -top-1 min-w-5 rounded-full bg-bad px-1 text-center text-[11px] leading-5 text-white">{count}</span>}
      </button>
      {open && (
        <Modal title="Notifications" onClose={() => setOpen(false)}>
          {count === 0 ? <Empty>No unread notifications</Empty> : (
            <>
              <ul className="space-y-2">{data.map((n) => <li key={n._id} className="rounded-xl bg-card px-4 py-3 text-sm">{n.message}<span className="block text-xs text-mute">{dateTime(n.createdAt)}</span></li>)}</ul>
              <Button className="mt-4 w-full" variant="secondary" onClick={async () => { await api.post('/settings/notifications/read'); reload(); }}>Mark all as read</Button>
            </>
          )}
        </Modal>
      )}
    </>
  );
}
