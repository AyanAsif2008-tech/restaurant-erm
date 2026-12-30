import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { History, Star } from 'lucide-react';
import { api } from '../services/api.js';
import { useApi } from '../hooks/useApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import Crud from '../components/Crud.jsx';
import FormModal from '../components/FormModal.jsx';
import { Badge, Button, DataTable, IconButton, Loading, Modal } from '../components/ui.jsx';
import { label } from '../utils/format.js';

function Profile({ id, onClose, onChanged }) {
  const { can, money, dateTime } = useAuth();
  const { data, reload } = useApi(`/customers/${id}/history`);
  const [form, setForm] = useState(null);
  const done = () => { reload(); onChanged(); };
  return (
    <Modal title={data?.customer.name ?? 'Customer'} onClose={onClose} wide>
      {!data ? <Loading /> : (
        <div className="space-y-4">
          <p className="text-sm text-mute">{data.customer.phone}{data.customer.address && `, ${data.customer.address}`}. <span className="font-medium text-ink">{data.customer.points} loyalty points</span></p>
          <div className="flex flex-wrap gap-2">
            {can('customers:write') && <Button variant="secondary" icon={Star} onClick={() => setForm('feedback')}>Add feedback</Button>}
            {can('settings:write') && <Button variant="secondary" onClick={() => setForm('points')}>Adjust points</Button>}
          </div>
          <h3 className="font-medium">Order history</h3>
          <DataTable rows={data.orders} empty="No orders yet" columns={[{ key: 'orderNo', label: 'Order' }, { key: 'createdAt', label: 'Date', render: (o) => dateTime(o.createdAt) }, { key: 'status', label: 'Status', render: (o) => <Badge value={o.status} /> }, { key: 'total', label: 'Total', right: true, render: (o) => money(o.total) }]} />
          <h3 className="font-medium">Points</h3>
          <DataTable rows={data.loyalty} empty="No points activity" columns={[{ key: 'createdAt', label: 'Date', render: (l) => dateTime(l.createdAt) }, { key: 'type', label: 'Type', render: (l) => label(l.type) }, { key: 'note', label: 'Note' }, { key: 'points', label: 'Points', right: true }]} />
          <h3 className="font-medium">Feedback</h3>
          <ul className="space-y-2 text-sm">{data.customer.feedback.length === 0 && <li className="text-mute">No feedback yet</li>}{data.customer.feedback.map((f) => <li key={f._id} className="rounded-xl bg-card px-4 py-2">{f.rating} of 5{f.comment && `: ${f.comment}`}<span className="block text-xs text-mute">{dateTime(f.createdAt)}</span></li>)}</ul>
        </div>
      )}
      {form === 'feedback' && <FormModal title="Add feedback" onClose={() => setForm(null)} fields={[{ name: 'rating', label: 'Rating', type: 'select', required: true, options: ['5', '4', '3', '2', '1'].map((v) => ({ value: v, label: `${v} of 5` })) }, { name: 'comment', label: 'Comment', type: 'textarea' }]} onSubmit={async (body) => { await api.post(`/customers/${id}/feedback`, body); done(); }} />}
      {form === 'points' && <FormModal title="Adjust points" onClose={() => setForm(null)} fields={[{ name: 'points', label: 'Points (negative removes)', type: 'text', required: true }, { name: 'note', label: 'Reason', required: true }]} onSubmit={async (body) => { await api.post(`/customers/${id}/points`, body); done(); }} />}
    </Modal>
  );
}

export default function Customers() {
  const { can } = useAuth();
  const [params, setParams] = useSearchParams();
  const [version, setVersion] = useState(0);
  return (
    <>
      <Crud key={version} path="/customers" noun="customer" canWrite={can('customers:write')} searchable
        columns={[{ key: 'name', label: 'Name' }, { key: 'phone', label: 'Phone' }, { key: 'email', label: 'Email' }, { key: 'points', label: 'Points', right: true }, { key: 'feedback', label: 'Rating', render: (c) => (c.feedback.length ? `${(c.feedback.reduce((n, f) => n + f.rating, 0) / c.feedback.length).toFixed(1)} of 5` : '') }]}
        rowActions={(c) => <IconButton icon={History} label={`History of ${c.name}`} onClick={() => setParams({ open: c._id })} />}
        toBody={({ name, phone, email, address }) => ({ name, phone, email, address })}
        fields={[{ name: 'name', label: 'Name', required: true }, { name: 'phone', label: 'Phone', required: true }, { name: 'email', label: 'Email', type: 'email' }, { name: 'address', label: 'Address' }]}
      />
      {params.get('open') && <Profile id={params.get('open')} onClose={() => setParams({})} onChanged={() => setVersion((v) => v + 1)} />}
    </>
  );
}
