import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { api, qs } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function GlobalSearch() {
  const [term, setTerm] = useState('');
  const [results, setResults] = useState(null);
  const input = useRef(null);
  const navigate = useNavigate();
  const { can, money } = useAuth();

  useEffect(() => {
    const key = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); input.current.focus(); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  useEffect(() => {
    if (term.trim().length < 2) { setResults(null); return undefined; }
    let current = true;
    const timer = setTimeout(async () => {
      const search = term.trim();
      const get = (allowed, path, map) => (allowed ? api.get(path + qs({ search, limit: 5 })).then((r) => r.items.map(map)).catch(() => []) : []);
      const lists = await Promise.all([
        get(can('orders:read'), '/orders', (o) => ({ id: o._id, type: 'Order', text: `${o.orderNo}  ${o.customerName || o.tableName || ''}`, meta: money(o.total), to: `/orders?open=${o._id}` })),
        get(can('menu:read'), '/menu/products', (p) => ({ id: p._id, type: 'Dish', text: p.name, meta: money(p.price), to: can('pos:write') ? `/pos?q=${encodeURIComponent(p.name)}` : '/menu' })),
        get(can('customers:read'), '/customers', (c) => ({ id: c._id, type: 'Customer', text: c.name, meta: c.phone, to: `/customers?open=${c._id}` })),
      ]);
      if (current) setResults(lists.flat());
    }, 250);
    return () => { current = false; clearTimeout(timer); };
  }, [term]); // eslint-disable-line

  const go = (result) => { setTerm(''); input.current.blur(); navigate(result.to); };

  return (
    <div className="relative w-full" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setResults(null)}>
      <Search size={18} className="pointer-events-none absolute left-4 top-3.5 text-mute" />
      <input ref={input} value={term} onChange={(e) => setTerm(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && results?.[0]) go(results[0]); if (e.key === 'Escape') setTerm(''); }} placeholder="Search orders, dishes, customers" aria-label="Search" className="h-12 w-full rounded-xl bg-card pl-11 pr-16 text-sm" />
      <kbd className="pointer-events-none hidden sm:block absolute right-3 top-3 rounded-md bg-white px-2 py-0.5 text-xs text-mute">{navigator.platform.startsWith('Mac') ? '⌘F' : 'Ctrl F'}</kbd>
      {results && (
        <ul className="absolute inset-x-0 top-14 z-40 max-h-80 overflow-y-auto rounded-xl border border-line bg-white p-1 shadow-lg">
          {results.length === 0 && <li className="px-3 py-3 text-sm text-mute">No matches</li>}
          {results.map((r) => (
            <li key={r.id}>
              <button type="button" onClick={() => go(r)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-card">
                <span className="w-20 shrink-0 text-mute">{r.type}</span><span className="flex-1 truncate">{r.text}</span><span className="num text-mute">{r.meta}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
