import { useEffect, useRef } from 'react';
import { LoaderCircle, X } from 'lucide-react';
import { label } from '../utils/format.js';

const buttonStyles = {
  primary: 'bg-brand-dark text-white hover:bg-[#a63608]',
  secondary: 'bg-white border border-line hover:bg-card',
  ghost: 'text-mute hover:bg-card hover:text-ink',
  danger: 'bg-white border border-line text-bad hover:bg-red-50',
};

export function Button({ variant = 'primary', size = 'md', icon: Icon, children, className = '', ...props }) {
  const sizes = { sm: 'min-h-8 px-3 text-[13px]', md: 'min-h-10 px-4 text-sm' };
  return (
    <button type="button" className={`inline-flex items-center justify-center gap-2 rounded-[10px] font-medium transition-colors ${sizes[size]} ${buttonStyles[variant]} ${className}`} {...props}>
      {Icon && <Icon size={16} strokeWidth={1.75} aria-hidden />}
      {children}
    </button>
  );
}

export const IconButton = ({ icon: Icon, label: text, className = '', ...props }) => (
  <button type="button" aria-label={text} title={text} className={`inline-grid size-9 shrink-0 place-items-center rounded-[10px] text-mute transition-colors hover:bg-white hover:text-ink ${className}`} {...props}>
    <Icon size={17} strokeWidth={1.75} />
  </button>
);

export function Card({ title, action, className = '', children }) {
  return (
    <section className={`rounded-2xl bg-card p-4 sm:p-5 ${className}`}>
      {(title || action) && (
        <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-medium">{title}</h2>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

const tones = {
  good: ['active', 'available', 'completed', 'paid', 'received', 'approved', 'on_duty', 'ready', 'in'],
  bad: ['inactive', 'sold_out', 'cancelled', 'unpaid', 'absent', 'rejected', 'wastage', 'no_show', 'expired', 'out'],
  warn: ['pending', 'preparing', 'partial', 'on_break', 'reserved', 'cleaning', 'ordered', 'booked', 'occupied', 'low'],
};
export function Badge({ value }) {
  const dot = tones.good.includes(value) ? 'bg-good' : tones.bad.includes(value) ? 'bg-bad' : tones.warn.includes(value) ? 'bg-amber-500' : 'bg-mute';
  return <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[13px]"><span className={`size-2 rounded-full ${dot}`} />{label(value)}</span>;
}

export const Field = ({ label: text, hint, children, className = '' }) => (
  <label className={`block ${className}`}>
    <span className="mb-1 block text-[13px] font-medium text-mute">{text}</span>
    {children}
    {hint && <span className="mt-1 block text-xs text-mute">{hint}</span>}
  </label>
);

export function Modal({ title, onClose, wide, children }) {
  const panel = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const before = document.activeElement;
    panel.current.focus();
    const key = (e) => e.key === 'Escape' && close.current();
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('keydown', key); before?.focus(); };
  }, []);
  return (
    <div className="overlay fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className={`max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-page p-5 outline-none sm:rounded-2xl ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`}>
        <header className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-medium">{title}</h2>
          <IconButton icon={X} label="Close" onClick={onClose} />
        </header>
        {children}
      </div>
    </div>
  );
}

/** columns: [{ key, label, render?, right? }] */
export function DataTable({ columns, rows, empty = 'Nothing here yet', onRow }) {
  if (!rows) return <Loading />;
  if (!rows.length) return <Empty>{empty}</Empty>;
  return (
    <div className="overflow-x-auto rounded-xl bg-white">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-line text-[13px] text-mute">
          <tr>{columns.map((c) => <th key={c.key} className={`whitespace-nowrap px-4 py-3 font-medium ${c.right ? 'text-right' : ''}`}>{c.label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={row._id ?? i} className={`border-b border-line last:border-0 ${onRow ? 'cursor-pointer hover:bg-brand-soft/50' : ''}`} onClick={onRow && (() => onRow(row))}>
              {columns.map((c) => <td key={c.key} className={`px-4 py-3 ${c.right ? 'num text-right' : ''}`}>{c.render ? c.render(row) : row[c.key]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const Loading = () => <div className="grid place-items-center py-12 text-mute" role="status" aria-label="Loading"><LoaderCircle className="animate-spin" /></div>;
export const Empty = ({ children }) => <p className="rounded-xl bg-white px-4 py-10 text-center text-sm text-mute">{children}</p>;
export const ErrorNote = ({ error, retry }) => error && (
  <p className="mb-4 flex items-center justify-between gap-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-bad" role="alert">
    {error}{retry && <Button size="sm" variant="secondary" onClick={retry}>Try again</Button>}
  </p>
);

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="mb-4 flex gap-1 overflow-x-auto rounded-xl bg-card p-1">
      {tabs.map((tab) => (
        <button key={tab} type="button" aria-pressed={value === tab} onClick={() => onChange(tab)} className={`min-h-9 whitespace-nowrap rounded-lg px-4 text-sm font-medium transition-colors ${value === tab ? 'bg-white text-brand-dark' : 'text-mute hover:text-ink'}`}>
          {label(tab)}
        </button>
      ))}
    </div>
  );
}

export const Toolbar = ({ children }) => <div className="mb-4 flex flex-wrap items-center justify-end gap-2">{children}</div>;

export const Food = ({ src, name, className = '' }) =>
  src ? <img src={src} alt={name} loading="lazy" className={`object-contain ${className}`} />
    : <span aria-label={name} className={`grid place-items-center rounded-xl bg-card text-lg font-medium text-mute ${className}`}>{name?.[0]}</span>;
