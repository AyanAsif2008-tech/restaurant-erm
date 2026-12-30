import { useState } from 'react';
import { ArrowDownUp } from 'lucide-react';
import { api } from '../services/api.js';
import { useApi } from '../hooks/useApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import Crud from '../components/Crud.jsx';
import FormModal from '../components/FormModal.jsx';
import { Badge, Card, DataTable, Empty, IconButton, Tabs } from '../components/ui.jsx';

export default function Inventory() {
  const { can, money, date, dateTime } = useAuth();
  const write = can('inventory:write');
  const [tab, setTab] = useState('ingredients');
  const [moving, setMoving] = useState(null);
  const movements = useApi(tab === 'movements' ? '/inventory/movements' : null);
  const alerts = useApi(tab === 'alerts' ? '/inventory/alerts' : null);
  const [version, setVersion] = useState(0);
  const nextExpiry = (i) => i.batches.map((b) => b.expiry).filter(Boolean).sort()[0];

  return (
    <>
      <Tabs tabs={['ingredients', 'movements', 'alerts']} value={tab} onChange={setTab} />
      {tab === 'ingredients' && (
        <Crud
          key={version} path="/inventory/ingredients" noun="ingredient" canWrite={write} searchable
          columns={[
            { key: 'name', label: 'Ingredient' },
            { key: 'stock', label: 'In stock', right: true, render: (i) => `${i.stock} ${i.unit}` },
            { key: 'minStock', label: 'Minimum', right: true, render: (i) => `${i.minStock} ${i.unit}` },
            { key: 'costPerUnit', label: 'Cost per unit', right: true, render: (i) => money(i.costPerUnit) },
            { key: 'expiry', label: 'Next expiry', render: (i) => date(nextExpiry(i)) },
            { key: 'state', label: 'Level', render: (i) => <Badge value={i.stock <= i.minStock ? 'low' : 'available'} /> },
          ]}
          rowActions={(item) => write && <IconButton icon={ArrowDownUp} label={`Change stock of ${item.name}`} onClick={() => setMoving(item)} />}
          toBody={({ name, unit, minStock, costPerUnit }) => ({ name, unit, minStock: minStock || 0, costPerUnit: costPerUnit || 0 })}
          fields={[{ name: 'name', label: 'Name', required: true }, { name: 'unit', label: 'Unit', type: 'select', options: ['kg', 'g', 'l', 'ml', 'pcs'].map((u) => ({ value: u, label: u })), required: true }, { name: 'minStock', label: 'Alert at or below', type: 'number', required: true }, { name: 'costPerUnit', label: 'Cost per unit', type: 'number' }]}
        />
      )}
      {tab === 'movements' && (
        <DataTable rows={movements.data} empty="No stock movements yet" columns={[
          { key: 'createdAt', label: 'When', render: (m) => dateTime(m.createdAt) },
          { key: 'ingredient', label: 'Ingredient', render: (m) => m.ingredient?.name },
          { key: 'type', label: 'Type', render: (m) => <Badge value={m.type} /> },
          { key: 'qty', label: 'Change', right: true, render: (m) => `${m.qty > 0 ? '+' : ''}${m.qty} ${m.ingredient?.unit ?? ''}` },
          { key: 'balanceAfter', label: 'Balance', right: true },
          { key: 'reason', label: 'Reason' },
          { key: 'user', label: 'By', render: (m) => m.user?.name },
        ]} />
      )}
      {tab === 'alerts' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card title="Low stock">{alerts.data?.lowStock.length ? <DataTable rows={alerts.data.lowStock} columns={[{ key: 'name', label: 'Ingredient' }, { key: 'stock', label: 'In stock', right: true, render: (i) => `${i.stock} ${i.unit}` }, { key: 'minStock', label: 'Minimum', right: true }]} /> : <Empty>Nothing is low</Empty>}</Card>
          <Card title="Expired or expiring soon">{alerts.data?.expiring.length ? <DataTable rows={alerts.data.expiring} columns={[{ key: 'ingredient', label: 'Ingredient' }, { key: 'qty', label: 'Quantity', right: true, render: (b) => `${b.qty} ${b.unit}` }, { key: 'expiry', label: 'Expiry', render: (b) => <>{date(b.expiry)} {b.expired && <Badge value="expired" />}</> }]} /> : <Empty>Nothing is close to expiry</Empty>}</Card>
        </div>
      )}
      {moving && (
        <FormModal
          title={`${moving.name}: ${moving.stock} ${moving.unit} in stock`} success="Stock updated" onClose={() => setMoving(null)}
          fields={[
            { name: 'type', label: 'Movement', type: 'select', required: true, default: 'in', options: [{ value: 'in', label: 'Stock in' }, { value: 'out', label: 'Stock out' }, { value: 'wastage', label: 'Wastage' }, { value: 'adjustment', label: 'Adjustment (counted stock)' }] },
            { name: 'qty', label: `Quantity (${moving.unit})`, type: 'number', required: true },
            { name: 'unitCost', label: 'Unit cost (stock in only)', type: 'number' },
            { name: 'expiry', label: 'Expiry date (stock in only)', type: 'date' },
            { name: 'reason', label: 'Reason', full: true },
          ]}
          onSubmit={async (body) => { await api.post(`/inventory/ingredients/${moving._id}/movements`, body); setVersion((v) => v + 1); }}
        />
      )}
    </>
  );
}
