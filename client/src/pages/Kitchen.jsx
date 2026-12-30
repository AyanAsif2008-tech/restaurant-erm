import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { api } from '../services/api.js';
import { socket } from '../services/socket.js';
import { useApi } from '../hooks/useApi.js';
import { useLive } from '../hooks/useLive.js';
import { useAction } from '../hooks/useAction.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Button, ErrorNote, Food, Loading } from '../components/ui.jsx';
import { label } from '../utils/format.js';

const COLUMNS = [
  { status: 'pending', next: 'preparing', action: 'Start cooking', dot: 'bg-bad' },
  { status: 'preparing', next: 'ready', action: 'Mark ready', dot: 'bg-amber-500' },
  { status: 'ready', next: 'completed', action: 'Served', dot: 'bg-good' },
  { status: 'completed', dot: 'bg-mute' },
];

export default function Kitchen() {
  const { can, time } = useAuth();
  const { data, error, reload } = useApi('/kitchen');
  const [run, busy] = useAction();
  const [connected, setConnected] = useState(socket.connected);
  const [now, setNow] = useState(Date.now());
  useLive(['kitchen'], reload);
  useEffect(() => {
    const on = () => setConnected(true);
    const off = () => setConnected(false);
    socket.on('connect', on).on('disconnect', off);
    const clock = setInterval(() => setNow(Date.now()), 15000);
    return () => { socket.off('connect', on).off('disconnect', off); clearInterval(clock); };
  }, []);

  if (!data) return error ? <ErrorNote error={error} retry={reload} /> : <Loading />;
  return (
    <>
      <p className="mb-3 flex items-center gap-2 text-sm text-mute"><span className={`size-2 rounded-full ${connected ? 'bg-good' : 'bg-amber-500'}`} />{connected ? 'Live' : 'Reconnecting, refreshing every 30 seconds'}</p>
      <ErrorNote error={error} retry={reload} />
      <div className="grid items-start gap-3 md:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((column) => {
          const tickets = data.filter((t) => t.status === column.status);
          if (column.status === 'completed') tickets.reverse();
          return (
            <section key={column.status} className="rounded-2xl bg-card p-3" aria-label={label(column.status)}>
              <h2 className="mb-3 flex items-center gap-2 font-medium"><span className={`size-2.5 rounded-full ${column.dot}`} />{label(column.status)}<span className="num ml-auto text-mute">{tickets.length}</span></h2>
              <ul className="space-y-3">
                {tickets.map((t) => {
                  const minutes = Math.max(0, Math.round(((t.completedAt ? new Date(t.completedAt) : now) - new Date(t.createdAt)) / 60000));
                  return (
                    <li key={t._id} className="rounded-xl bg-white p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div><p className="font-medium">{t.tableName ? `Table ${t.tableName}` : label(t.type)}</p><p className="text-xs text-mute">{t.orderNo}, {time(t.createdAt)}</p></div>
                        <span className={`num inline-flex items-center gap-1 text-sm ${column.next && minutes >= 20 ? 'font-medium text-bad' : 'text-mute'}`}><Clock size={14} />{minutes} min</span>
                      </div>
                      <ul className="my-2 space-y-2 border-t border-line pt-2">
                        {t.items.map((i, n) => (
                          <li key={n} className="flex items-center gap-2 text-sm">
                            <Food src={i.image} name={i.name} className="size-10" />
                            <span><span className="num font-medium">{i.qty}×</span> {i.name}{i.variation && `, ${i.variation}`}{(i.addons.length > 0 || i.notes) && <span className="block text-xs text-brand-dark">{[...i.addons, i.notes].filter(Boolean).join(', ')}</span>}</span>
                          </li>
                        ))}
                      </ul>
                      {t.notes && <p className="mb-2 text-xs text-brand-dark">{t.notes}</p>}
                      {column.next && can('kitchen:write') && <Button className="w-full" size="sm" variant={column.status === 'pending' ? 'primary' : 'secondary'} disabled={busy} onClick={async () => { await run(() => api.patch(`/kitchen/${t._id}`, { status: column.next })); reload(); }}>{column.action}</Button>}
                    </li>
                  );
                })}
                {tickets.length === 0 && <li className="py-6 text-center text-sm text-mute">No tickets</li>}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
