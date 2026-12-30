import { useState } from 'react';
import { Ban, PackageCheck, Plus, Wallet } from 'lucide-react';
import { api } from '../services/api.js';
import { useApi } from '../hooks/useApi.js';
import { useAction } from '../hooks/useAction.js';
import { useAuth } from '../context/AuthContext.jsx';
import Crud from '../components/Crud.jsx';
import FormModal from '../components/FormModal.jsx';
import { Badge, Button, DataTable, IconButton, Tabs, Toolbar } from '../components/ui.jsx';
import { label } from '../utils/format.js';

export default function Suppliers() {
  const { can, money, dateTime } = useAuth();
  const write = can('suppliers:write');
  const [tab, setTab] = useState('purchase_orders');
  const [form, setForm] = useState(null);
  const purchases = useApi('/suppliers/purchases');
  const suppliers = useApi('/suppliers/profiles?limit=500');
  const ingredients = useApi(write ? '/inventory/ingredients?limit=500' : null);
  const payments = useApi(tab === 'payments' ? '/suppliers/payments' : null);
  const [run] = useAction();
  const due = (p) => Math.round((p.receivedValue - p.paid) * 100) / 100;

  const receiveFields = (p) => p.items.filter((i) => i.received < i.qty).flatMap((i) => [
    { name: `q_${i.ingredient}`, label: `${i.name} received (${i.unit}, ${Math.round((i.qty - i.received) * 1000) / 1000} left)`, type: 'number', default: Math.round((i.qty - i.received) * 1000) / 1000 },
    { name: `e_${i.ingredient}`, label: 'Expiry date', type: 'date' },
  ]);

  return (
    <>
      <Tabs tabs={['purchase_orders', 'suppliers', 'payments']} value={tab} onChange={setTab} />
      {tab === 'suppliers' && (
        <Crud path="/suppliers/profiles" noun="supplier" canWrite={write} searchable onChanged={suppliers.reload}
          columns={[{ key: 'name', label: 'Name' }, { key: 'contact', label: 'Contact' }, { key: 'phone', label: 'Phone' }, { key: 'email', label: 'Email' }, { key: 'address', label: 'Address' }]}
          toBody={({ name, contact, phone, email, address }) => ({ name, contact, phone, email, address })}
          fields={[{ name: 'name', label: 'Name', required: true }, { name: 'contact', label: 'Contact person' }, { name: 'phone', label: 'Phone', required: true }, { name: 'email', label: 'Email', type: 'email' }, { name: 'address', label: 'Address', full: true }]}
        />
      )}
      {tab === 'purchase_orders' && (
        <>
          {write && <Toolbar><Button icon={Plus} onClick={() => setForm({ kind: 'new' })}>New purchase order</Button></Toolbar>}
          <DataTable rows={purchases.data} empty="No purchase orders yet" columns={[
            { key: 'poNo', label: 'Order', render: (p) => <><p className="font-medium">{p.poNo}</p><p className="text-xs text-mute">{dateTime(p.createdAt)}</p></> },
            { key: 'supplier', label: 'Supplier', render: (p) => p.supplier?.name },
            { key: 'items', label: 'Items (received of ordered)', render: (p) => p.items.map((i) => <p key={i._id} className="whitespace-nowrap">{i.name} {i.received}/{i.qty} {i.unit}</p>) },
            { key: 'status', label: 'Status', render: (p) => <Badge value={p.status} /> },
            { key: 'total', label: 'Order value', right: true, render: (p) => money(p.total) },
            { key: 'paid', label: 'Paid', right: true, render: (p) => money(p.paid) },
            { key: 'due', label: 'Owed now', right: true, render: (p) => money(due(p)) },
            { key: 'actions', label: '', right: true, render: (p) => (
              <span className="flex justify-end">
                {write && ['ordered', 'partial'].includes(p.status) && <IconButton icon={PackageCheck} label="Receive stock" onClick={() => setForm({ kind: 'receive', purchase: p })} />}
                {can('suppliers:pay') && due(p) > 0 && <IconButton icon={Wallet} label="Pay supplier" onClick={() => setForm({ kind: 'pay', purchase: p })} />}
                {write && p.status === 'ordered' && !p.paid && <IconButton icon={Ban} label="Cancel order" onClick={async () => { if (window.confirm(`Cancel ${p.poNo}?`)) { await run(() => api.post(`/suppliers/purchases/${p._id}/cancel`), 'Cancelled'); purchases.reload(); } }} />}
              </span>
            ) },
          ]} />
        </>
      )}
      {tab === 'payments' && (
        <DataTable rows={payments.data} empty="No supplier payments yet" columns={[
          { key: 'createdAt', label: 'When', render: (p) => dateTime(p.createdAt) },
          { key: 'supplier', label: 'Supplier', render: (p) => p.purchase?.supplier?.name },
          { key: 'po', label: 'Order', render: (p) => p.purchase?.poNo },
          { key: 'method', label: 'Method', render: (p) => label(p.method) },
          { key: 'reference', label: 'Reference' },
          { key: 'amount', label: 'Amount', right: true, render: (p) => money(p.amount) },
        ]} />
      )}
      {form?.kind === 'new' && (
        <FormModal title="New purchase order" wide onClose={() => setForm(null)}
          fields={[
            { name: 'supplier', label: 'Supplier', type: 'select', required: true, options: suppliers.data?.items.map((s) => ({ value: s._id, label: s.name })) ?? [] },
            { name: 'notes', label: 'Notes' },
            { name: 'items', label: 'Items', type: 'rows', addLabel: 'Add item', default: [{}], fields: [{ name: 'ingredient', label: 'Ingredient', type: 'select', required: true, options: ingredients.data?.items.map((i) => ({ value: i._id, label: `${i.name} (${i.unit})` })) ?? [] }, { name: 'qty', label: 'Quantity', type: 'number', required: true }, { name: 'unitCost', label: 'Unit cost', type: 'number', required: true }] },
          ]}
          onSubmit={async (body) => { await api.post('/suppliers/purchases', body); purchases.reload(); }}
        />
      )}
      {form?.kind === 'receive' && (
        <FormModal title={`Receive ${form.purchase.poNo}`} success="Stock received" submitLabel="Receive" onClose={() => setForm(null)} fields={receiveFields(form.purchase)}
          onSubmit={async (values) => {
            const items = form.purchase.items.filter((i) => i.received < i.qty).map((i) => ({ ingredient: i.ingredient, qty: values[`q_${i.ingredient}`] || 0, expiry: values[`e_${i.ingredient}`] || '' }));
            await api.post(`/suppliers/purchases/${form.purchase._id}/receive`, { items });
            purchases.reload();
          }}
        />
      )}
      {form?.kind === 'pay' && (
        <FormModal title={`Pay ${form.purchase.supplier?.name}`} success="Payment recorded" submitLabel="Pay" onClose={() => setForm(null)}
          fields={[{ name: 'amount', label: 'Amount', type: 'number', required: true, default: due(form.purchase) }, { name: 'method', label: 'Method', type: 'select', options: ['cash', 'card', 'online'], required: true, default: 'cash' }, { name: 'reference', label: 'Reference', full: true }]}
          onSubmit={async (body) => { await api.post(`/suppliers/purchases/${form.purchase._id}/pay`, body); purchases.reload(); }}
        />
      )}
    </>
  );
}
