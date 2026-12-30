import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRightLeft, CalendarPlus, Pencil, Plus, Receipt as ReceiptIcon, ShoppingCart, Trash2, Users } from 'lucide-react';
import { api } from '../services/api.js';
import { useApi } from '../hooks/useApi.js';
import { useLive } from '../hooks/useLive.js';
import { useAction } from '../hooks/useAction.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Badge, Button, DataTable, ErrorNote, Field, Loading, Modal, Tabs, Toolbar } from '../components/ui.jsx';
import FormModal from '../components/FormModal.jsx';
import OrderModal from '../components/OrderModal.jsx';

const tableFields = [{ name: 'name', label: 'Name', required: true }, { name: 'seats', label: 'Seats', type: 'number', required: true }, { name: 'area', label: 'Area', required: true, default: 'Main hall' }];

export default function Tables() {
  const { can, money, dateTime } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('floor');
  const tables = useApi('/tables');
  const waiters = useApi('/tables/waiters');
  const reservations = useApi('/tables/reservations');
  const reload = () => { tables.reload(); reservations.reload(); };
  useLive(['tables', 'orders'], reload);
  const [run] = useAction();
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(null);
  const [order, setOrder] = useState(null);
  const table = tables.data?.find((t) => t._id === selected);
  const act = async (work, message) => { await run(work, message); reload(); };

  if (!tables.data) return tables.error ? <ErrorNote error={tables.error} retry={reload} /> : <Loading />;
  const areas = [...new Set(tables.data.map((t) => t.area))];
  const tableOptions = tables.data.map((t) => ({ value: t._id, label: `${t.name}, ${t.seats} seats` }));
  const reserveFields = [
    { name: 'table', label: 'Table', type: 'select', options: tableOptions, required: true },
    { name: 'guests', label: 'Guests', type: 'number', required: true },
    { name: 'customerName', label: 'Name', required: true }, { name: 'phone', label: 'Phone', required: true },
    { name: 'from', label: 'Date and time', type: 'datetime-local', required: true }, { name: 'minutes', label: 'Minutes', type: 'number', default: 90, required: true },
  ];

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <Tabs tabs={['floor', 'reservations']} value={tab} onChange={setTab} />
        <Toolbar>
          {can('reservations:write') && <Button variant="secondary" icon={CalendarPlus} onClick={() => setForm({ kind: 'reserve' })}>New reservation</Button>}
          {can('tables:write') && <Button icon={Plus} onClick={() => setForm({ kind: 'table' })}>Add table</Button>}
        </Toolbar>
      </div>

      {tab === 'floor' && areas.map((area) => (
        <section key={area} className="mb-5">
          <h2 className="mb-2 font-medium">{area}</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
            {tables.data.filter((t) => t.area === area).map((t) => (
              <li key={t._id}>
                <button type="button" onClick={() => setSelected(t._id)} className={`flex h-32 w-full flex-col justify-between rounded-2xl p-4 text-left ${t.availability === 'occupied' ? 'bg-brand-soft' : 'bg-card'}`}>
                  <span className="flex justify-between"><span className="text-xl font-medium">{t.name}</span><span className="num inline-flex items-center gap-1 text-sm text-mute"><Users size={14} />{t.seats}</span></span>
                  <span className="truncate text-xs text-mute">{t.currentOrder ? `${t.currentOrder.orderNo}, ${money(t.currentOrder.total)}` : t.nextReservation ? `Booked ${dateTime(t.nextReservation.from)}` : t.waiter?.name}</span>
                  <Badge value={t.availability} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {tab === 'floor' && !tables.data.length && <p className="py-10 text-center text-mute">No tables yet</p>}

      {tab === 'reservations' && (
        <DataTable rows={reservations.data} empty="No reservations" columns={[
          { key: 'from', label: 'When', render: (r) => dateTime(r.from) },
          { key: 'table', label: 'Table', render: (r) => r.table?.name },
          { key: 'customerName', label: 'Name' }, { key: 'phone', label: 'Phone' }, { key: 'guests', label: 'Guests' },
          { key: 'status', label: 'Status', render: (r) => <Badge value={r.status} /> },
          { key: 'actions', label: '', right: true, render: (r) => can('reservations:write') && (
            <span className="flex justify-end gap-1">
              {(r.status === 'booked' ? ['seated', 'no_show', 'cancelled'] : r.status === 'seated' ? ['completed'] : []).map((status) => (
                <Button key={status} size="sm" variant="secondary" onClick={() => act(() => api.patch(`/tables/reservations/${r._id}`, { status }), 'Reservation updated')}>{{ seated: 'Seat', no_show: 'No show', cancelled: 'Cancel', completed: 'Finish' }[status]}</Button>
              ))}
            </span>
          ) },
        ]} />
      )}

      {table && (
        <Modal title={`Table ${table.name}`} onClose={() => setSelected(null)}>
          <p className="mb-3 flex gap-4 text-sm"><Badge value={table.availability} /><span className="text-mute">{table.seats} seats, {table.area}</span></p>
          {can('reservations:write') && (
            <Field label="Waiter" className="mb-3">
              <select className="input" value={table.waiter?._id ?? ''} onChange={(e) => act(() => api.patch(`/tables/${table._id}`, { waiter: e.target.value }), 'Waiter assigned')}>
                <option value="">Not assigned</option>{waiters.data?.map((w) => <option key={w._id} value={w._id}>{w.name}</option>)}
              </select>
            </Field>
          )}
          <div className="flex flex-wrap gap-2">
            {!table.currentOrder && can('pos:write') && <Button icon={ShoppingCart} onClick={() => navigate(`/pos?table=${table._id}`)}>Take order</Button>}
            {table.currentOrder && can('orders:read') && <Button icon={ReceiptIcon} onClick={() => { setOrder(table.currentOrder._id); setSelected(null); }}>Open bill</Button>}
            {table.currentOrder && can('reservations:write') && <Button variant="secondary" icon={ArrowRightLeft} onClick={() => { setForm({ kind: 'transfer', table }); setSelected(null); }}>Move to another table</Button>}
            {!table.currentOrder && can('reservations:write') && <Button variant="secondary" onClick={() => act(() => api.patch(`/tables/${table._id}`, { status: table.status === 'cleaning' ? 'available' : 'cleaning' }))}>{table.status === 'cleaning' ? 'Mark available' : 'Mark for cleaning'}</Button>}
            {can('tables:write') && <Button variant="secondary" icon={Pencil} onClick={() => { setForm({ kind: 'table', table }); setSelected(null); }}>Edit</Button>}
            {can('tables:write') && <Button variant="danger" icon={Trash2} onClick={() => window.confirm(`Delete table ${table.name}?`) && act(() => api.delete(`/tables/${table._id}`), 'Table deleted')}>Delete</Button>}
          </div>
        </Modal>
      )}
      {form?.kind === 'table' && <FormModal title={form.table ? 'Edit table' : 'Add table'} fields={tableFields} initial={form.table} onClose={() => setForm(null)} onSubmit={async (body) => { await (form.table ? api.put(`/tables/${form.table._id}`, body) : api.post('/tables', body)); reload(); }} />}
      {form?.kind === 'reserve' && <FormModal title="New reservation" fields={reserveFields} success="Table reserved" onClose={() => setForm(null)} onSubmit={async (body) => { await api.post('/tables/reservations', { ...body, from: new Date(body.from).toISOString() }); reload(); }} />}
      {form?.kind === 'transfer' && <FormModal title={`Move ${form.table.name}`} success="Order moved" submitLabel="Move" onClose={() => setForm(null)} fields={[{ name: 'to', label: 'New table', type: 'select', required: true, full: true, options: tables.data.filter((t) => !t.currentOrder).map((t) => ({ value: t._id, label: t.name })) }]} onSubmit={async (body) => { await api.post(`/tables/${form.table._id}/transfer`, body); reload(); }} />}
      {order && <OrderModal id={order} onClose={() => setOrder(null)} onChanged={reload} />}
    </>
  );
}
