import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { api, qs } from '../services/api.js';
import { useApi } from '../hooks/useApi.js';
import { useAction } from '../hooks/useAction.js';
import { useAuth } from '../context/AuthContext.jsx';
import FormModal from '../components/FormModal.jsx';
import { Badge, Button, DataTable, Field, IconButton, Tabs } from '../components/ui.jsx';
import { label } from '../utils/format.js';

export default function Finance() {
  const { can, money, date, dateTime, todayKey } = useAuth();
  const write = can('finance:write');
  const [tab, setTab] = useState('expenses');
  const [from, setFrom] = useState(`${todayKey().slice(0, 7)}-01`);
  const [to, setTo] = useState(todayKey());
  const [editing, setEditing] = useState(null);
  const expenses = useApi(`/expenses${qs({ from, to })}`);
  const cash = useApi(tab === 'cash_book' ? `/expenses/cashbook${qs({ from, to })}` : null);
  const pnl = useApi(tab === 'profit_and_loss' && can('reports:read') ? `/reports/financial${qs({ from, to })}` : null);
  const [run] = useAction();

  return (
    <>
      <Tabs tabs={['expenses', 'cash_book', 'profit_and_loss']} value={tab} onChange={setTab} />
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div className="flex gap-2">
          <Field label="From"><input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
          <Field label="To"><input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
        </div>
        {tab === 'expenses' && write && <Button icon={Plus} onClick={() => setEditing({})}>Add expense</Button>}
      </div>
      {tab === 'expenses' && (
        <>
          <p className="mb-3 text-sm text-mute">Total <span className="num text-lg font-medium text-ink">{money(expenses.data?.total)}</span></p>
          <DataTable rows={expenses.data?.items} empty="No expenses in this period" columns={[
            { key: 'date', label: 'Date', render: (e) => date(e.date) }, { key: 'category', label: 'Category' }, { key: 'description', label: 'Description' },
            { key: 'method', label: 'Method', render: (e) => label(e.method) },
            { key: 'amount', label: 'Amount', right: true, render: (e) => money(e.amount) },
            ...(write ? [{ key: 'actions', label: '', right: true, render: (e) => <span className="flex justify-end"><IconButton icon={Pencil} label="Edit expense" onClick={() => setEditing(e)} /><IconButton icon={Trash2} label="Delete expense" onClick={async () => { if (window.confirm('Delete this expense?')) { await run(() => api.delete(`/expenses/${e._id}`), 'Deleted'); expenses.reload(); } }} /></span> }] : []),
          ]} />
        </>
      )}
      {tab === 'cash_book' && (
        <DataTable rows={cash.data} empty="No money movement in this period" columns={[
          { key: 'date', label: 'When', render: (t) => dateTime(t.date) },
          { key: 'direction', label: 'Direction', render: (t) => <Badge value={t.direction} /> },
          { key: 'category', label: 'Category', render: (t) => label(t.category) },
          { key: 'description', label: 'Reference' }, { key: 'method', label: 'Method', render: (t) => label(t.method) },
          { key: 'amount', label: 'Amount', right: true, render: (t) => money(t.direction === 'out' ? -t.amount : t.amount) },
        ]} />
      )}
      {tab === 'profit_and_loss' && <DataTable rows={pnl.data?.rows} columns={[{ key: 'line', label: 'Line' }, { key: 'amount', label: 'Amount', right: true, render: (r) => money(r.amount) }]} />}
      {editing && (
        <FormModal title={editing._id ? 'Edit expense' : 'Add expense'} onClose={() => setEditing(null)}
          initial={editing._id ? { ...editing, date: new Intl.DateTimeFormat('en-CA').format(new Date(editing.date)) } : {}}
          fields={[
            { name: 'category', label: 'Category', type: 'select', required: true, options: (expenses.data?.categories ?? []).map((c) => ({ value: c, label: c })) },
            { name: 'amount', label: 'Amount', type: 'number', required: true },
            { name: 'date', label: 'Date', type: 'date', required: true, default: todayKey() },
            { name: 'method', label: 'Paid by', type: 'select', options: ['cash', 'card', 'online'], required: true, default: 'cash' },
            { name: 'description', label: 'Description', required: true, full: true },
          ]}
          onSubmit={async (body) => { await (editing._id ? api.put(`/expenses/${editing._id}`, body) : api.post('/expenses', body)); expenses.reload(); }}
        />
      )}
    </>
  );
}
