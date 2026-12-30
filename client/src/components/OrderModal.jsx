import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Ban, Plus, Printer } from 'lucide-react';
import { api } from '../services/api.js';
import { useApi } from '../hooks/useApi.js';
import { useAction } from '../hooks/useAction.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Badge, Button, ErrorNote, Field, Loading, Modal } from './ui.jsx';
import Receipt from './Receipt.jsx';
import FormModal from './FormModal.jsx';
import { label } from '../utils/format.js';

export function PaymentForm({ due, onPay }) {
  const [method, setMethod] = useState('cash');
  const [amount, setAmount] = useState(due);
  const [reference, setReference] = useState('');
  const [run, busy] = useAction();
  return (
    <form className="grid grid-cols-2 gap-2 rounded-xl bg-card p-3" onSubmit={(e) => { e.preventDefault(); run(() => onPay({ method, amount: Number(amount), reference }), 'Payment recorded'); }}>
      <Field label="Method"><select className="input" value={method} onChange={(e) => setMethod(e.target.value)}>{['cash', 'card', 'online'].map((m) => <option key={m} value={m}>{label(m)}</option>)}</select></Field>
      <Field label="Amount"><input className="input num" type="number" step="0.01" min="0.01" max={due} required value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
      {method !== 'cash' && <Field label="Reference" className="col-span-2"><input className="input" value={reference} onChange={(e) => setReference(e.target.value)} /></Field>}
      <Button type="submit" className="col-span-2" disabled={busy}>Record payment</Button>
    </form>
  );
}

export default function OrderModal({ id, onClose, onChanged }) {
  const { user, can, dateTime } = useAuth();
  const navigate = useNavigate();
  const { data: order, error, reload } = useApi(`/orders/${id}`);
  const [cancelling, setCancelling] = useState(false);
  const done = () => { reload(); onChanged?.(); };
  const open = order && order.status !== 'cancelled';
  const due = order ? Math.round((order.total - order.paid) * 100) / 100 : 0;
  const mayCancel = open && (order.paid > 0 ? can('orders:refund') : can('orders:write', 'orders:refund'));

  return (
    <Modal title={order ? order.orderNo : 'Order'} onClose={onClose} wide>
      <ErrorNote error={error} />
      {!order ? !error && <Loading /> : (
        <div className="grid gap-4 md:grid-cols-2">
          <Receipt order={order} />
          <div className="space-y-3">
            <p className="flex flex-wrap gap-4"><Badge value={order.status} /><Badge value={order.paymentStatus} /></p>
            {order.cancelReason && <p className="text-sm text-bad">Cancelled: {order.cancelReason}</p>}
            {open && due > 0 && can('payments:write') && <PaymentForm key={due} due={due} onPay={async (body) => { await api.post(`/orders/${id}/payments`, body); done(); }} />}
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" icon={Printer} onClick={() => window.print()}>Print</Button>
              {open && order.paymentStatus !== 'paid' && can('pos:write') && (user.role.key !== 'waiter' || order.type === 'dine_in') && <Button variant="secondary" icon={Plus} onClick={() => navigate(`/pos?order=${id}`)}>Add items</Button>}
              {mayCancel && <Button variant="danger" icon={Ban} onClick={() => setCancelling(true)}>{order.paid > 0 ? 'Cancel and refund' : 'Cancel order'}</Button>}
            </div>
            <ol className="space-y-1 text-[13px] text-mute">{order.history.map((h) => <li key={h._id}>{dateTime(h.createdAt)}: {label(h.status)}{h.note && `, ${h.note}`}{h.user && ` (${h.user.name})`}</li>)}</ol>
          </div>
        </div>
      )}
      {cancelling && <FormModal title="Cancel order" submitLabel="Cancel order" success="Order cancelled" onClose={() => setCancelling(false)} fields={[{ name: 'reason', label: 'Reason', required: true, full: true }]} onSubmit={async (body) => { await api.post(`/orders/${id}/cancel`, body); done(); }} />}
    </Modal>
  );
}
