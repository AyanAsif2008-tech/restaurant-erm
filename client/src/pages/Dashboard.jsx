import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Box, PackageCheck, PackageX, Banknote, CircleCheck, CircleAlert, Search, ShoppingBag } from 'lucide-react';
import { useApi } from '../hooks/useApi.js';
import { useLive } from '../hooks/useLive.js';
import { useAuth } from '../context/AuthContext.jsx';
import { qs } from '../services/api.js';
import { Card, Empty, ErrorNote, Food, Loading } from '../components/ui.jsx';
import { RevenueChart, StaffGauge, TickGauge } from '../components/charts.jsx';
import { label } from '../utils/format.js';

function Change({ value, against = 'previous 30 days', inverted, onBrand }) {
  if (value == null) return <p className={`text-xs ${onBrand ? 'text-white' : 'text-mute'}`}>No earlier data to compare</p>;
  const good = inverted ? value <= 0 : value >= 0;
  const Icon = good ? CircleCheck : CircleAlert;
  return (
    <p className={`flex flex-wrap items-center gap-1 text-xs ${onBrand ? 'text-white' : 'text-mute'}`}>
      <span className={`num inline-flex items-center gap-1 font-medium ${onBrand ? '' : good ? 'text-good' : 'text-bad'}`}><Icon size={13} />{value > 0 ? '+' : ''}{value}%</span>
      vs {against}
    </p>
  );
}

function Stat({ icon: Icon, title, value, change, brand, inverted }) {
  return (
    <div className={`flex min-h-36 flex-col justify-between rounded-2xl p-4 ${brand ? 'bg-[#d8490b] text-white' : 'bg-card'}`}>
      <p className="flex items-center gap-2 text-sm"><Icon size={18} strokeWidth={1.6} />{title}</p>
      <div>
        <p className="num mb-1 text-[26px] font-medium leading-tight">{value}</p>
        <Change value={change} onBrand={brand} inverted={inverted} />
      </div>
    </div>
  );
}

const Arrow = ({ to, text }) => <Link to={to} aria-label={text} className="grid size-8 place-items-center rounded-full bg-white"><ArrowUpRight size={16} /></Link>;

function RecentOrders() {
  const { money, todayKey, can } = useAuth();
  const [search, setSearch] = useState('');
  const [period, setPeriod] = useState('today');
  const today = todayKey();
  const { data, reload } = useApi(can('orders:read') ? `/orders${qs({ search, limit: 6, from: period === 'today' ? today : '', to: period === 'today' ? today : '' })}` : null);
  useLive(['orders'], reload);
  return (
    <Card title="Recent orders" action={
      <div className="flex gap-2">
        <label className="relative"><Search size={14} className="absolute left-3 top-2.5 text-mute" /><input value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search recent orders" placeholder="Search" className="h-9 w-36 rounded-lg bg-white pl-8 pr-2 text-[13px] sm:w-48" /></label>
        <select value={period} onChange={(e) => setPeriod(e.target.value)} aria-label="Period" className="h-9 rounded-lg bg-white px-2 text-[13px]"><option value="today">Today</option><option value="all">All time</option></select>
      </div>
    }>
      {!data ? <Loading /> : data.items.length === 0 ? <Empty>No orders found</Empty> : (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {data.items.map((order) => {
            const [first] = order.items;
            return (
              <li key={order._id}>
                <Link to={`/orders?open=${order._id}`} className="block h-full rounded-xl bg-white p-2">
                  <Food src={first?.image} name={first?.name} className="h-28 w-full rounded-lg bg-card p-2" />
                  <p className="mt-2 flex justify-between gap-2 text-[13px] font-medium"><span className="truncate">{first?.name}{order.items.length > 1 && ` +${order.items.length - 1}`}</span><span className="num text-mute">×{first?.qty}</span></p>
                  <p className="num flex justify-between gap-2 text-xs text-mute"><span>#{order.orderNo}</span><span>{money(order.total)}</span></p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

export default function Dashboard() {
  const { money, can } = useAuth();
  const [chart, setChart] = useState('week');
  const { data, error, reload } = useApi(`/dashboard?chart=${chart}`);
  const [last, setLast] = useState(null);
  if (data && data !== last) setLast(data); // keep the screen while the chart period changes
  const d = data ?? last;
  useLive(['orders', 'kitchen', 'tables'], reload);
  if (!d) return error ? <ErrorNote error={error} retry={reload} /> : <Loading />;

  const [hero, ...others] = d.trending;
  const methodColors = { cash: '#16a34a', card: '#ea9a12', online: '#b9b2ae' };
  const methodTotal = d.pos.methods.reduce((n, m) => n + m.amount, 0);
  const top = [...d.pos.methods].sort((a, b) => b.amount - a.amount)[0];
  const share = (amount) => (methodTotal ? Math.round((amount / methodTotal) * 100) : 0);
  const staffRings = [{ label: 'On duty', value: d.staff.onDuty, color: '#16a34a' }, { label: 'On break', value: d.staff.onBreak, color: '#f0b323' }, { label: 'Absent', value: d.staff.absent, color: '#e5383b' }];
  const typeMax = Math.max(1, ...d.orderTypes.map((t) => t.count));
  const typeTotal = d.orderTypes.reduce((n, t) => n + t.count, 0);

  return (
    <>
      <ErrorNote error={error} retry={reload} />
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2 xl:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:col-span-2">
          <Stat brand icon={Box} title="Total orders" value={d.stats.total.value} change={d.stats.total.change} />
          <Stat icon={PackageCheck} title="Completed" value={d.stats.completed.value} change={d.stats.completed.change} />
          <Stat icon={PackageX} title="Cancelled" value={d.stats.cancelled.value} change={d.stats.cancelled.change} inverted />
          <Stat icon={Banknote} title="Revenue" value={money(d.stats.revenue.value)} change={d.stats.revenue.change} />
        </div>

        <div className="space-y-4 xl:col-start-3 xl:row-span-3 xl:row-start-1">
          <Card title="Trending menu item">
            {!hero ? <Empty>No sales in the last 30 days</Empty> : (
              <>
                <div className="grid h-44 place-items-center rounded-xl bg-white p-3"><Food src={hero.image} name={hero.name} className="h-38 w-full drop-shadow-lg" /></div>
                <p className="mt-3 text-sm font-medium">{hero.name}</p>
                <p className="num mt-1 flex items-center justify-between text-sm text-mute"><span className="inline-flex items-center gap-1"><ShoppingBag size={14} />{hero.sold} sold</span><span className="text-lg font-medium text-ink">{money(hero.price)}</span></p>
                <ul className="mt-3 space-y-1">
                  {others.slice(0, 3).map((t) => <li key={t.name} className="flex items-center gap-2 text-[13px]"><Food src={t.image} name={t.name} className="size-8" /><span className="flex-1 truncate">{t.name}</span><span className="num text-mute">{t.sold}</span></li>)}
                </ul>
              </>
            )}
          </Card>
          <Card title="POS activity" action={<span className="text-xs text-mute">Today</span>}>
            <div className="rounded-xl bg-white p-3">
              <p className="text-xs text-mute">Total sales</p>
              <p className="num text-2xl font-medium">{money(d.pos.sales)}</p>
              <Change value={d.pos.change} against="yesterday" />
              <dl className="mt-3 grid grid-cols-3 divide-x divide-line border-t border-line pt-2 text-center">
                {[['Bills', d.pos.bills], ['Average', money(d.pos.average)], ['Peak hour', d.pos.peakHour ? `${d.pos.peakHour}:00` : 'None']].map(([k, v]) => <div key={k} className="px-1"><dt className="text-[11px] text-mute">{k}</dt><dd className="num text-sm font-medium">{v}</dd></div>)}
              </dl>
            </div>
            <h3 className="mb-2 mt-4 text-sm font-medium">Payment method</h3>
            <div className="flex justify-center"><TickGauge parts={d.pos.methods.map((m) => ({ value: m.amount, color: methodColors[m.method] }))} center={`${share(top.amount)}%`} caption={methodTotal ? `${label(top.method)} payment` : 'No payments yet'} /></div>
            <ul className="mt-2 flex justify-center gap-4 text-xs">{d.pos.methods.map((m) => <li key={m.method} className="flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ background: methodColors[m.method] }} />{label(m.method)} <span className="num">{share(m.amount)}%</span></li>)}</ul>
          </Card>
        </div>

        <Card title="Operating cost vs revenue" className="xl:col-start-1" action={
          <select value={chart} onChange={(e) => setChart(e.target.value)} aria-label="Chart period" className="h-9 rounded-lg bg-white px-2 text-[13px]"><option value="week">Weekly</option><option value="month">30 days</option></select>
        }>
          <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
            <p><span className="num text-3xl font-medium sm:text-4xl">{money(d.series.reduce((n, s) => n + s.revenue, 0))}</span> <span className="text-mute">Revenue</span></p>
            <ul className="flex gap-4 text-xs"><li className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-slate" />Sales</li><li className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-brand" />Operating cost</li></ul>
          </div>
          <RevenueChart data={d.series} money={money} />
        </Card>

        <div className="space-y-4 xl:col-start-2 xl:row-span-2 xl:row-start-2">
          <Card title="Top categories">
            {d.categories.length === 0 ? <Empty>No sales yet</Empty> : (
              <ul className="grid grid-cols-3 gap-2 text-center">
                {d.categories.map((c) => (
                  <li key={c.name}>
                    <div className="flex h-24 flex-col items-center justify-end rounded-xl bg-[#2a201c] p-1.5">
                      <Food src={c.image} name={c.name} className="min-h-0 w-full flex-1" />
                      <span className="mt-1 w-full truncate text-[11px] text-white">{c.name}</span>
                    </div>
                    <p className="num mt-1 text-lg">{c.share}%</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Employee status" action={can('staff:read') && <Arrow to="/staff" text="Open staff" />}>
            <p className="num mb-3 text-xs text-mute">Total employees: {d.staff.total}{d.staff.onLeave > 0 && `, ${d.staff.onLeave} on leave`}</p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <StaffGauge rings={staffRings} total={d.staff.total} />
              <ul className="flex gap-3 text-xs">{staffRings.map((r) => <li key={r.label} className="flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ background: r.color }} />{r.label} <span className="num font-medium">{r.value}</span></li>)}</ul>
            </div>
          </Card>
          <Card title="Sales by order type" action={can('orders:read') && <Arrow to="/orders" text="Open orders" />}>
            <div className="flex h-36 items-end gap-2">
              {d.orderTypes.map((t) => (
                <div key={t.type} className="flex-1 border-l border-dashed border-mute/60 pl-2" style={{ height: `${40 + (t.count / typeMax) * 60}%` }}>
                  <p className="text-xs">{label(t.type)}</p>
                  <p className="num text-xl font-medium">{t.count}</p>
                  <p className="num text-xs text-mute">{typeTotal ? Math.round((t.count / typeTotal) * 100) : 0}%</p>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="xl:col-start-1"><RecentOrders /></div>

        <Card title="Profit and alerts" className="lg:col-span-2 xl:col-span-3">
          <div className="grid gap-3 lg:grid-cols-[1.2fr_1fr]">
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[['Net profit', d.profit.net], ['Ingredient cost', d.profit.cogs], ['Expenses', d.profit.expenses], ['Salaries paid', d.profit.salaries]].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-white p-3"><dt className="text-xs text-mute">{k}, 30 days</dt><dd className={`num text-lg font-medium ${v < 0 ? 'text-bad' : ''}`}>{money(v)}</dd></div>
              ))}
            </dl>
            <ul className="max-h-40 space-y-1 overflow-y-auto rounded-xl bg-white p-3 text-sm">
              {d.lowStock.length + d.expiring.length === 0 && <li className="text-mute">Stock levels and expiry dates are fine</li>}
              {d.lowStock.map((i) => <li key={i.name} className="flex justify-between gap-3"><span className="flex items-center gap-2"><CircleAlert size={14} className="text-bad" />{i.name} is low</span><span className="num text-mute">{i.stock} of {i.minStock} {i.unit} minimum</span></li>)}
              {d.expiring.map((i, n) => <li key={n} className="flex justify-between gap-3"><span className="flex items-center gap-2"><CircleAlert size={14} className="text-warn" />{i.ingredient} {i.expired ? 'expired' : 'expires soon'}</span><span className="num text-mute">{i.qty} {i.unit}</span></li>)}
            </ul>
          </div>
        </Card>
      </div>
    </>
  );
}
