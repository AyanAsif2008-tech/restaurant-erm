// What a customer sees after signing in: ordering, points, past orders and feedback.
import { useEffect, useRef, useState } from 'react';
import { LogOut, Minus, Plus, Trash2 } from 'lucide-react';
import { api } from '../services/api.js';
import { useApi } from '../hooks/useApi.js';
import { useAction } from '../hooks/useAction.js';
import { useLive } from '../hooks/useLive.js';
import { useToast } from '../context/ToastContext.jsx';
import { Options } from './Pos.jsx';
import ProfileModal, { Avatar } from '../components/Profile.jsx';
import { label } from '../utils/format.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Badge, Button, Card, Empty, ErrorNote, Field, Food, IconButton, Loading, Tabs } from '../components/ui.jsx';
import Logo from '../components/Logo.jsx';

export default function CustomerHome() {
  const { user, settings, logout, money, date } = useAuth();
  const config = settings.config;
  const toast = useToast();
  const [profile, setProfile] = useState(false);
  const [cart, setCart] = useState([]);
  const [choosing, setChoosing] = useState(null);
  const [details, setDetails] = useState({ type: 'takeaway', deliveryAddress: user.address ?? '', notes: '' });
  const { data, error, reload } = useApi('/account');
  const [rating, setRating] = useState('5');
  const [comment, setComment] = useState('');
  const [run, busy] = useAction();

  // Check for status changes and alert the customer.
  useLive([], reload);
  const statuses = useRef(null);
  useEffect(() => {
    if (!data) return;
    data.orders.forEach((o) => {
      const before = statuses.current?.[o._id];
      if (before && before !== o.status) toast(`${o.orderNo} is now ${label(o.status).toLowerCase()}`, 'alert');
    });
    statuses.current = Object.fromEntries(data.orders.map((o) => [o._id, o.status]));
  }, [data, toast]);
  const active = data?.orders.filter((o) => ['pending', 'preparing', 'ready'].includes(o.status)).length ?? 0;

  function add(product, choice) {
    const line = { product: product._id, name: product.name, image: product.image, addons: [], notes: '', unitPrice: product.price, ...choice };
    line.key = [line.product, line.variation, line.addons.join(), line.notes].join('|');
    setCart((c) => (c.some((x) => x.key === line.key) ? c.map((x) => (x.key === line.key ? { ...x, qty: x.qty + 1 } : x)) : [...c, { ...line, qty: 1 }]));
    setChoosing(null);
    toast(`${product.name} added to your order`);
  }
  const step = (key, by) => setCart((c) => c.map((x) => (x.key === key ? { ...x, qty: Math.min(100, x.qty + by) } : x)).filter((x) => x.qty > 0));

  // A preview of the bill. The server calculates the real one.
  const subtotal = cart.reduce((n, l) => n + l.unitPrice * l.qty, 0);
  const tax = Math.round(subtotal * config.taxRate) / 100;
  const delivery = details.type === 'delivery' && cart.length ? config.deliveryFee : 0;
  const total = Math.round((subtotal + tax + delivery) * 100) / 100;

  async function placeOrder(event) {
    event.preventDefault();
    const items = cart.map(({ product, variation, addons, qty, notes }) => ({ product, variation, addons, qty, notes }));
    const placed = await run(() => api.post('/account/orders', { ...details, items }), 'Order placed. The kitchen has it now');
    if (placed) {
      setCart([]);
      setDetails((d) => ({ ...d, notes: '' }));
      reload();
    }
  }

  async function send(event) {
    event.preventDefault();
    if (await run(() => api.post('/account/feedback', { rating: Number(rating), comment }), 'Thank you for your feedback')) {
      setComment('');
      reload();
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6">
      <header className="mb-5 flex items-center gap-3">
        <Logo src={settings.restaurant.logo} className="size-10" />
        <p className="flex-1 truncate text-lg font-medium">{settings.restaurant.name}</p>
        {active > 0 && <a href="#orders" aria-label={`${active} orders in progress`} className="num alert-mark grid size-6 place-items-center rounded-full bg-bad text-xs text-white">{active}</a>}
        <button type="button" aria-label="Profile settings" onClick={() => setProfile(true)} className="rounded-lg"><Avatar user={user} /></button>
        <Button variant="secondary" icon={LogOut} onClick={logout}>Sign out</Button>
      </header>
      <ErrorNote error={error} retry={reload} />
      {!data ? !error && <Loading /> : (
        <main className="space-y-4">
          <section className="rounded-2xl bg-[#d8490b] p-6 text-white">
            <h1 className="text-lg">{data.name}</h1>
            <p className="num mt-4 text-4xl font-medium">{data.points}</p>
            <p className="text-sm">loyalty points, worth {money(data.points * settings.config.loyaltyPointValue)}. You earn 1 for every {money(settings.config.loyaltySpendPerPoint)}</p>
          </section>
          <div id="orders">
          <Card title="Your orders">
            {data.orders.length === 0 ? <Empty>No orders yet. Give your phone number at the counter so they are added here</Empty> : (
              <ul className="space-y-2">
                {data.orders.map((o) => (
                  <li key={o._id} className="flex items-center gap-3 rounded-xl bg-white p-3 text-sm">
                    <Food src={o.items[0]?.image} name={o.items[0]?.name} className="size-12" />
                    <div className="min-w-0 flex-1"><p className="truncate font-medium">{o.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}</p><p className="text-xs text-mute">{o.orderNo}, {date(o.createdAt)}</p></div>
                    <div className="text-right"><p className="num font-medium">{money(o.total)}</p><Badge value={o.status} /><p className="text-xs text-mute">{label(o.type)}{o.paymentStatus === 'unpaid' && o.status !== 'cancelled' ? ', pay on ' + (o.type === 'delivery' ? 'delivery' : 'pickup') : ''}</p></div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          </div>
          <Card title="Order food">
            {data.menu.length === 0 ? <Empty>The menu is being prepared</Empty> : (
              <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {data.menu.map((p) => (
                  <li key={p._id} className="rounded-xl bg-white p-3">
                    <Food src={p.image} name={p.name} className="h-28 w-full" />
                    <p className="mt-2 text-sm font-medium">{p.name}</p>
                    <p className="line-clamp-2 text-xs text-mute">{p.description}</p>
                    <p className="num mt-1 text-sm">{money(p.variations[0]?.price ?? p.price)}</p>
                    <Button size="sm" variant="secondary" icon={Plus} className="mt-2 w-full" onClick={() => (p.variations.length || p.addons.length ? setChoosing(p) : add(p))}>Add</Button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <div id="cart">
          <Card title="Your basket">
            {cart.length === 0 ? <Empty>Add dishes from the menu to order for takeaway or delivery</Empty> : (
              <form onSubmit={placeOrder}>
                <Tabs tabs={['takeaway', 'delivery']} value={details.type} onChange={(type) => setDetails({ ...details, type })} />
                <ul className="mb-3 space-y-2">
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
                <div className="grid gap-3 sm:grid-cols-2">
                  {details.type === 'delivery' && <Field label="Delivery address" className="sm:col-span-2"><input className="input" required maxLength={300} value={details.deliveryAddress} onChange={(e) => setDetails({ ...details, deliveryAddress: e.target.value })} /></Field>}
                  <Field label="Note for the restaurant (optional)" className="sm:col-span-2"><input className="input" maxLength={300} value={details.notes} onChange={(e) => setDetails({ ...details, notes: e.target.value })} /></Field>
                </div>
                <dl className="num mt-3 space-y-1 text-sm">
                  {[['Subtotal', subtotal], [`${config.taxName} ${config.taxRate}%`, tax], delivery && ['Delivery', delivery]].filter(Boolean).map(([k, v]) => <div key={k} className="flex justify-between text-mute"><dt>{k}</dt><dd>{money(v)}</dd></div>)}
                  <div className="flex justify-between border-t border-line pt-2 text-lg font-medium"><dt>Total</dt><dd>{money(total)}</dd></div>
                </dl>
                <p className="my-2 text-xs text-mute">Pay when you {details.type === 'delivery' ? 'receive your order' : 'pick up your order'}.</p>
                <Button type="submit" className="w-full" disabled={busy}>Place order</Button>
              </form>
            )}
          </Card>
          </div>
          <Card title="Feedback">
            <form onSubmit={send} className="grid gap-3 sm:grid-cols-[120px_1fr_auto] sm:items-end">
              <Field label="Rating"><select className="input" value={rating} onChange={(e) => setRating(e.target.value)}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} of 5</option>)}</select></Field>
              <Field label="Comment"><input className="input" maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} /></Field>
              <Button type="submit" disabled={busy}>Send</Button>
            </form>
            {data.feedback.length > 0 && <ul className="mt-3 space-y-1 text-sm text-mute">{data.feedback.map((f) => <li key={f._id}>{f.rating} of 5{f.comment && `: ${f.comment}`}</li>)}</ul>}
          </Card>
        </main>
      )}
      {cart.length > 0 && <a href="#cart" className="fixed bottom-4 left-4 z-20 rounded-full bg-ink px-5 py-3 text-sm text-white shadow-lg">{cart.reduce((n, l) => n + l.qty, 0)} in basket, {money(total)}</a>}
      {choosing && <Options product={choosing} onClose={() => setChoosing(null)} onAdd={(choice) => add(choosing, choice)} />}
      {profile && <ProfileModal onClose={() => setProfile(false)} />}
    </div>
  );
}
