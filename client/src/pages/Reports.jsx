import { useState } from 'react';
import { FileSpreadsheet, FileText } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { download, qs } from '../services/api.js';
import { useApi } from '../hooks/useApi.js';
import { useAction } from '../hooks/useAction.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Button, Card, DataTable, ErrorNote, Field, Tabs } from '../components/ui.jsx';

const CHARTS = { sales: ['period', 'total'], products: ['product', 'revenue'], inventory: ['ingredient', 'value'] };

export default function Reports() {
  const { money, todayKey } = useAuth();
  const [type, setType] = useState('sales');
  const [from, setFrom] = useState(() => { const d = new Date(); d.setDate(d.getDate() - 29); return new Intl.DateTimeFormat('en-CA').format(d); });
  const [to, setTo] = useState(todayKey());
  const [groupBy, setGroupBy] = useState('day');
  const filters = { from, to, groupBy };
  const { data, error } = useApi(`/reports/${type}${qs(filters)}`);
  const [run, busy] = useAction();
  const chart = CHARTS[type];
  const save = (format) => run(() => download(`/reports/${type}${qs({ ...filters, format })}`, `${type}-${from}-to-${to}.${format}`), 'Report downloaded');

  return (
    <>
      <Tabs tabs={['sales', 'products', 'inventory', 'expenses', 'financial']} value={type} onChange={setType} />
      <div className="mb-4 flex flex-wrap items-end gap-2">
        <Field label="From"><input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
        <Field label="To"><input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
        {type === 'sales' && <Field label="Group by"><select className="input" value={groupBy} onChange={(e) => setGroupBy(e.target.value)}><option value="day">Day</option><option value="week">Week</option><option value="month">Month</option></select></Field>}
        <span className="ml-auto flex gap-2">
          <Button variant="secondary" icon={FileText} disabled={busy} onClick={() => save('pdf')}>PDF</Button>
          <Button variant="secondary" icon={FileSpreadsheet} disabled={busy} onClick={() => save('xlsx')}>Excel</Button>
        </span>
      </div>
      <ErrorNote error={error} />
      {data && (
        <dl className="mb-4 flex flex-wrap gap-3">
          {Object.entries(data.summary).map(([k, v]) => <div key={k} className="min-w-40 rounded-2xl bg-card px-5 py-3"><dt className="text-xs text-mute">{k}</dt><dd className="num text-xl font-medium">{/sales|revenue|value|total|profit|tax/i.test(k) ? money(v) : v}</dd></div>)}
        </dl>
      )}
      {chart && data?.rows.length > 0 && (
        <Card className="mb-4">
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={data.rows.slice(0, 31)} margin={{ left: 8, right: 8 }}>
                <CartesianGrid vertical={false} stroke="#e0dbd8" />
                <XAxis dataKey={chart[0]} tick={{ fontSize: 11, fill: '#6f6865' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={(v) => new Intl.NumberFormat('en', { notation: 'compact' }).format(v)} tick={{ fontSize: 11, fill: '#6f6865' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => money(v)} cursor={{ fill: '#fff' }} />
                <Bar dataKey={chart[1]} name={data.columns.find((c) => c.key === chart[1])?.label} fill="#ea5212" radius={[8, 8, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}
      <DataTable rows={data?.rows} empty="No data for these dates" columns={data?.columns.map((c) => ({ key: c.key, label: c.label, right: c.kind !== 'text', render: c.kind === 'money' ? (r) => money(r[c.key]) : undefined })) ?? []} />
    </>
  );
}
