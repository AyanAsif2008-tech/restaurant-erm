import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Minus, Plus, Search, ShoppingCart, Trash2 } from 'lucide-react';
import { api } from '../services/api.js';
import { useApi } from '../hooks/useApi.js';
import { useLive } from '../hooks/useLive.js';
import { useAction } from '../hooks/useAction.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Button, Empty, ErrorNote, Field, Food, IconButton, Loading, Modal, Tabs } from '../components/ui.jsx';
import OrderModal from '../components/OrderModal.jsx';
import { label } from '../utils/format.js';

const round = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

export function Options({ product, onAdd, onClose }) {
  const { money } = useAuth();
  const [variation, setVariation] = useState(product.variations[0]?.name);
  const [addons, setAddons] = useState([]);
  const [notes, setNotes] = useState('');
  const price = (product.variations.find((v) => v.name === variation)?.price ?? product.price) + product.addons.filter((a) => addons.includes(a.name)).reduce((n, a) => n + a.price, 0);
  return (
    <Modal title={product.name} onClose={onClose}>
      <Food src={product.image} name={product.name} className="mx-auto mb-3 h-36 w-full" />
      <p className="mb-3 text-sm text-mute">{product.description}</p>
      {product.variations.length > 0 && (
        <fieldset className="mb-3"><legend className="mb-1 text-[13px] font-medium text-mute">Size</legend>
          {product.variations.map((v) => <label key={v.name} className="flex justify-between py-1.5 text-sm"><span className="flex gap-2"><input type="radio" name="size" checked={variation === v.name} onChange={() => setVariation(v.name)} className="accent-[#ea5212]" />{v.name}</span><span className="num">{money(v.price)}</span></label>)}
        </fieldset>
      )}
      {product.addons.length > 0 && (
        <fieldset className="mb-3"><legend className="mb-1 text-[13px] font-medium text-mute">Add-ons</legend>
          {product.addons.map((a) => <label key={a.name} className="flex justify-between py-1.5 text-sm"><span className="flex gap-2"><input type="checkbox" className="accent-[#ea5212]" checked={addons.includes(a.name)} onChange={(e) => setAddons(e.target.checked ? [...addons, a.name] : addons.filter((n) => n !== a.name))} />{a.name}</span><span className="num">+ {money(a.price)}</span></label>)}
        </fieldset>
      )}
      <Field label="Kitchen note"><input className="input" maxLength={200} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
      <Button className="mt-4 w-full" onClick={() => onAdd({ variation, addons, notes, unitPrice: price })}>Add to cart, {money(price)}</Button>
    </Modal>
  );
}

export default function Pos() {
  const { user, money, can, settings } = useAuth();
  const dineInOnly = user.role.key === 'waiter'; // takeaway and delivery belong to the cashier
  const config = settings.config;
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const orderId = params.get('order');
  const products = useApi('/menu/products?limit=500');
  const categories = useApi('/menu/categories');
  const tables = useApi(can('tables:read') ? '/tables' : null);
  const customers = useApi(can('customers:read') ? '/customers?limit=500' : null);
  const existing = useApi(orderId ? `/orders/${orderId}` : null);
  useLive(['tables'], () => tables.reload());

  const [category, setCategory] = useState('');
  const [search, setSearch] = useState(params.get('q') || '');
  const [cart, setCart] = useState([]);
  const [choosing, setChoosing] = useState(null);
  const [form, setForm] = useState({ type: 'dine_in', table: params.get('table') || '', customer: '', phone: '', deliveryAddress: '', notes: '', discountPercent: '', redeemPoints: '' });
  const [method, setMethod] = useState('cash');
  const [done, setDone] = useState(null);
  const [run, busy] = useAction();
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  function add(product, choice) {
    const line = { product: product._id, name: product.name, image: product.image, addons: [], notes: '', unitPrice: product.price, ...choice };
    line.key = [line.product, line.variation, line.addons.join(), line.notes].join('|');
    setCart((c) => (c.some((x) => x.key === line.key) ? c.map((x) => (x.key === line.key ? { ...x, qty: x.qty + 1 } : x)) : [...c, { ...line, qty: 1 }]));
    setChoosing(null);
  }
  const step = (key, by) => setCart((c) => c.map((x) => (x.key === key ? { ...x, qty: Math.min(100, x.qty + by) } : x)).filter((x) => x.qty > 0));

  // A preview of the bill. The server calculates the real one.
  const customer = customers.data?.items.find((c) => c._id === form.customer);
  const subtotal = round(cart.reduce((n, l) => n + l.unitPrice * l.qty, 0));
  const discount = round(subtotal * (Number(form.discountPercent) || 0) / 100);
  const points = Math.min((Number(form.redeemPoints) || 0) * config.loyaltyPointValue, subtotal - discount);
  const taxable = round(subtotal - discount - points);
  const tax = round(taxable * config.taxRate / 100);
  const service = form.type === 'dine_in' ? round(taxable * config.serviceChargeRate / 100) : 0;
  const delivery = form.type === 'delivery' && cart.length ? config.deliveryFee : 0;
  const total = round(taxable + tax + service + delivery);

  const lines = () => cart.map(({ product, variation, addons, qty, notes }) => ({ product, variation, addons, qty, notes }));

  async function submit(payNow) {
    if (orderId) {
      if (await run(() => api.post(`/pos/orders/${orderId}/items`, { items: lines() }), 'Items sent to the kitchen')) { setCart([]); navigate(`/orders?open=${orderId}`); }
      return;
    }
    const body = {
      type: form.type, items: lines(), table: form.type === 'dine_in' ? form.table : null, customer: form.customer || null,
      phone: form.phone, deliveryAddress: form.deliveryAddress, notes: form.notes,
      discountPercent: Number(form.discountPercent) || 0, redeemPoints: Number(form.redeemPoints) || 0,
      ...(payNow && total > 0 && { payment: { method, amount: total } }),
    };
    const order = await run(() => api.post('/pos/orders', body), payNow ? 'Paid and sent to the kitchen' : 'Sent to the kitchen');
    if (order) {
      setCart([]);
      setForm((f) => ({ ...f, table: '', customer: '', phone: '', deliveryAddress: '', notes: '', discountPercent: '', redeemPoints: '' }));
      setParams({});
      tables.reload(); customers.reload();
      if (can('orders:read')) setDone(order._id);
    }
  }

  const shown = products.data?.items.filter((p) => (!category || p.category?._id === category) && p.name.toLowerCase().includes(search.toLowerCase()));
  const chip = (id, name, image) => (
    <button key={id} type="button" aria-pressed={category === id} onClick={() => setCategory(id)} className={`flex min-h-12 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-medium ${category === id ? 'bg-[#d8490b] text-white' : 'bg-card'}`}>
      {image && <img src={image} alt="" className="size-8 object-contain" />}{name}
    </button>
  );
  const incomplete = !orderId && ((form.type === 'dine_in' && !form.table) || (form.type === 'delivery' && (!form.phone && !customer?.phone || !form.deliveryAddress)));

  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div>
        <div className="mb-3 flex gap-2 overflow-x-auto pb-1">{chip('', 'All dishes')}{categories.data?.items.map((c) => chip(c._id, c.name, c.image))}</div>
        <label className="relative mb-3 block"><Search size={16} className="absolute left-3 top-3 text-mute" /><input className="input pl-9!" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find a dish" aria-label="Find a dish" /></label>
        <ErrorNote error={products.error} retry={products.reload} />
        {!shown ? <Loading /> : shown.length === 0 ? <Empty>No dishes found</Empty> : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-4">
            {shown.map((p) => (
              <li key={p._id}>
                <button type="button" disabled={!p.available} onClick={() => (p.variations.length || p.addons.length ? setChoosing(p) : add(p))} className="group flex h-full w-full flex-col rounded-2xl bg-card p-3 text-left">
                  <Food src={p.image} name={p.name} className="h-32 w-full drop-shadow-md transition-transform group-hover:-translate-y-0.5" />
                  <span className="mt-2 text-sm font-medium leading-snug">{p.name}</span>
                  <span className="num mt-auto flex items-center justify-between pt-2"><span className="font-medium">{p.available ? money(p.variations[0]?.price ?? p.price) : 'Sold out'}</span><span className="grid size-8 place-items-center rounded-full bg-white text-brand-dark"><Plus size={16} /></span></span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <aside id="cart" className="rounded-2xl bg-card p-4 xl:sticky xl:top-4">
        <h2 className="mb-3 font-medium">{orderId ? `Add to ${existing.data?.orderNo ?? 'order'}` : 'Current order'}</h2>
        {!orderId && (
          <>
            <Tabs tabs={dineInOnly ? ['dine_in'] : ['dine_in', 'takeaway', 'delivery']} value={form.type} onChange={(type) => setForm({ ...form, type })} />
            <div className="grid grid-cols-2 gap-2">
              {form.type === 'dine_in' && (
                <Field label="Table"><select className="input" value={form.table} onChange={set('table')}><option value="">Choose a table</option>{tables.data?.filter((t) => !t.currentOrder).map((t) => <option key={t._id} value={t._id}>{t.name}, {t.seats} seats{t.availability === 'reserved' ? ' (reserved soon)' : ''}</option>)}</select></Field>
              )}
              {can('customers:read') && <Field label="Customer" className={form.type === 'dine_in' ? '' : 'col-span-2'}><select className="input" value={form.customer} onChange={set('customer')}><option value="">Walk-in</option>{customers.data?.items.map((c) => <option key={c._id} value={c._id}>{c.name}, {c.phone}</option>)}</select></Field>}
              {form.type === 'delivery' && (
                <>
                  <Field label="Phone" className="col-span-2"><input className="input" value={form.phone} placeholder={customer?.phone} onChange={set('phone')} /></Field>
                  <Field label="Delivery address" className="col-span-2"><input className="input" value={form.deliveryAddress} onChange={set('deliveryAddress')} /></Field>
                </>
              )}
            </div>
          </>
        )}
        <ul className="my-3 max-h-80 space-y-2 overflow-y-auto">
          {cart.length === 0 && <li className="rounded-xl bg-white px-4 py-8 text-center text-sm text-mute">Tap a dish to add it</li>}
          {cart.map((l) => (
            <li key={l.key} className="flex items-center gap-2 rounded-xl bg-white p-2">
              <Food src={l.image} name={l.name} className="size-12" />
              <div className="min-w-0 flex-1 text-[13px]"><p className="truncate font-medium">{l.name}{l.variation && `, ${l.variation}`}</p><p className="truncate text-mute">{[...l.addons, l.notes].filter(Boolean).join(', ')}</p><p className="num">{money(l.unitPrice * l.qty)}</p></div>
              <IconButton icon={l.qty === 1 ? Trash2 : Minus} label={`One less ${l.name}`} className="bg-card" onClick={() => step(l.key, -1)} />
              <span className="num w-5 text-center text-sm">{l.qty}</span>
              <IconButton icon={Plus} label={`One more ${l.name}`} className="bg-card" onClick={() => step(l.key, 1)} />
            </li>
          ))}
        </ul>
        {!orderId && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Discount %"><input className="input num" type="number" min="0" max="100" value={form.discountPercent} onChange={set('discountPercent')} /></Field>
              {customer?.points > 0 && <Field label={`Redeem (${customer.points} points)`}><input className="input num" type="number" min="0" max={customer.points} value={form.redeemPoints} onChange={set('redeemPoints')} /></Field>}
            </div>
            <dl className="num mt-3 space-y-1 text-sm">
              {[['Subtotal', subtotal], discount && ['Discount', -discount], points && ['Loyalty points', -points], [`${config.taxName} ${config.taxRate}%`, tax], service && ['Service charge', service], delivery && ['Delivery', delivery]].filter(Boolean).map(([k, v]) => <div key={k} className="flex justify-between text-mute"><dt>{k}</dt><dd>{money(v)}</dd></div>)}
              <div className="flex justify-between border-t border-line pt-2 text-lg font-medium"><dt>Total</dt><dd>{money(total)}</dd></div>
            </dl>
            {can('payments:write') && (
              <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label="Payment method">
                {['cash', 'card', 'online'].map((m) => <button key={m} type="button" aria-pressed={method === m} onClick={() => setMethod(m)} className={`min-h-10 rounded-[10px] border text-sm ${method === m ? 'border-brand bg-brand-soft text-brand-dark' : 'border-line bg-white'}`}>{label(m)}</button>)}
              </div>
            )}
          </>
        )}
        <div className="mt-3 grid gap-2">
          {!orderId && can('payments:write') && <Button disabled={busy || !cart.length || incomplete} onClick={() => submit(true)}>Charge {money(total)}</Button>}
          <Button variant={can('payments:write') && !orderId ? 'secondary' : 'primary'} disabled={busy || !cart.length || incomplete} onClick={() => submit(false)}>{orderId ? 'Send items to kitchen' : 'Send to kitchen, pay later'}</Button>
          {incomplete && cart.length > 0 && <p className="text-center text-xs text-mute">{form.type === 'dine_in' ? 'Choose a table to continue' : 'Add a phone number and address'}</p>}
        </div>
      </aside>

      {cart.length > 0 && <a href="#cart" className="fixed bottom-20 right-4 z-20 flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm text-white shadow-lg xl:hidden"><ShoppingCart size={16} />{cart.reduce((n, l) => n + l.qty, 0)} in cart, {money(total)}</a>}
      {choosing && <Options product={choosing} onClose={() => setChoosing(null)} onAdd={(choice) => add(choosing, choice)} />}
      {done && <OrderModal id={done} onClose={() => setDone(null)} />}
    </div>
  );
}
