import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApi } from '../hooks/useApi.js';
import { useLive } from '../hooks/useLive.js';
import { useAuth } from '../context/AuthContext.jsx';
import { qs } from '../services/api.js';
import { Badge, Button, DataTable, ErrorNote, Field } from '../components/ui.jsx';
import OrderModal from '../components/OrderModal.jsx';
import { label } from '../utils/format.js';

export default function Orders() {
  const { money, dateTime } = useAuth();
  const [params, setParams] = useSearchParams();
  const [filters, setFilters] = useState({ search: '', status: '', type: '', paymentStatus: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const { data, error, reload } = useApi(`/orders${qs({ ...filters, page, limit: 20 })}`);
  useLive(['orders'], reload);
  const set = (key) => (e) => { setFilters({ ...filters, [key]: e.target.value }); setPage(1); };
  const select = (key, text, options) => (
    <Field label={text}><select className="input" value={filters[key]} onChange={set(key)}><option value="">All</option>{options.map((o) => <option key={o} value={o}>{label(o)}</option>)}</select></Field>
  );
  const pages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;

  return (
    <>
      <div className="mb-4 grid grid-cols-2 gap-2 md:grid-cols-6">
        <Field label="Search" className="col-span-2 md:col-span-1"><input className="input" value={filters.search} onChange={set('search')} placeholder="Number, name, dish" /></Field>
        {select('status', 'Status', ['pending', 'preparing', 'ready', 'completed', 'cancelled'])}
        {select('type', 'Type', ['dine_in', 'takeaway', 'delivery'])}
        {select('paymentStatus', 'Payment', ['unpaid', 'partial', 'paid', 'refunded'])}
        <Field label="From"><input className="input" type="date" value={filters.from} onChange={set('from')} /></Field>
        <Field label="To"><input className="input" type="date" value={filters.to} onChange={set('to')} /></Field>
      </div>
      <ErrorNote error={error} retry={reload} />
      <DataTable
        rows={data?.items} empty="No orders match these filters" onRow={(o) => setParams({ open: o._id })}
        columns={[
          { key: 'orderNo', label: 'Order', render: (o) => <button type="button" className="font-medium underline-offset-2 hover:underline">{o.orderNo}</button> },
          { key: 'createdAt', label: 'Placed', render: (o) => dateTime(o.createdAt) },
          { key: 'type', label: 'Type', render: (o) => `${label(o.type)}${o.tableName ? `, ${o.tableName}` : ''}` },
          { key: 'items', label: 'Items', render: (o) => <span className="line-clamp-1 max-w-64">{o.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}</span> },
          { key: 'status', label: 'Status', render: (o) => <Badge value={o.status} /> },
          { key: 'paymentStatus', label: 'Payment', render: (o) => <Badge value={o.paymentStatus} /> },
          { key: 'total', label: 'Total', right: true, render: (o) => money(o.total) },
        ]}
      />
      {pages > 1 && (
        <div className="mt-3 flex items-center justify-end gap-3 text-sm">
          <Button size="sm" variant="secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
          <span className="num">Page {page} of {pages}</span>
          <Button size="sm" variant="secondary" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      )}
      {params.get('open') && <OrderModal key={params.get('open')} id={params.get('open')} onClose={() => setParams({})} onChanged={reload} />}
    </>
  );
}
