import { useState } from 'react';
import { api } from '../services/api.js';
import { useApi } from '../hooks/useApi.js';
import { useAction } from '../hooks/useAction.js';
import { useAuth } from '../context/AuthContext.jsx';
import Crud from '../components/Crud.jsx';
import ImageInput from '../components/ImageInput.jsx';
import { Badge, Button, Card, DataTable, Field, Loading, Tabs } from '../components/ui.jsx';

const PROFILE = [['name', 'Restaurant name'], ['phone', 'Phone'], ['email', 'Email'], ['address', 'Address']];
const BILLING = [['currency', 'Currency code'], ['timezone', 'Timezone'], ['taxName', 'Tax name'], ['taxRate', 'Tax %', 'number'], ['serviceChargeRate', 'Dine-in service charge %', 'number'], ['deliveryFee', 'Delivery fee', 'number'], ['maxDiscountPercent', 'Largest discount staff can give %', 'number'], ['invoicePrefix', 'Invoice number prefix'], ['invoiceFooter', 'Invoice footer']];
const SYSTEM = [['loyaltySpendPerPoint', 'Spend needed to earn 1 point', 'number'], ['loyaltyPointValue', 'Value of 1 point', 'number'], ['expiryAlertDays', 'Warn this many days before expiry', 'number'], ['allowNegativeStock', 'Allow orders when stock runs out', 'checkbox']];

function SettingsForm({ fields, initial, url, withLogo }) {
  const { reloadSettings } = useAuth();
  const [values, setValues] = useState(() => Object.fromEntries([...fields.map(([k, , t]) => [k, initial[k] ?? (t === 'checkbox' ? false : '')]), ...(withLogo ? [['logo', initial.logo ?? '']] : [])]));
  const [run, busy] = useAction();
  return (
    <Card className="max-w-3xl">
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); run(async () => { await api.put(url, values); await reloadSettings(); }, 'Settings saved'); }}>
        {fields.map(([key, text, type = 'text']) => (
          <Field key={key} label={text}>
            {type === 'checkbox'
              ? <input type="checkbox" className="size-5 accent-[#ea5212]" checked={values[key]} onChange={(e) => setValues({ ...values, [key]: e.target.checked })} />
              : <input className="input" type={type} step="any" value={values[key]} onChange={(e) => setValues({ ...values, [key]: e.target.value })} />}
          </Field>
        ))}
        {withLogo && <fieldset className="sm:col-span-2"><legend className="mb-1 text-[13px] font-medium text-mute">Logo</legend><ImageInput value={values.logo} onChange={(logo) => setValues({ ...values, logo })} /></fieldset>}
        <div className="sm:col-span-2"><Button type="submit" disabled={busy}>Save changes</Button></div>
      </form>
    </Card>
  );
}

function Roles() {
  const { data, reload } = useApi('/users/roles');
  const [edits, setEdits] = useState({});
  const [run, busy] = useAction();
  if (!data) return <Loading />;
  const roles = data.roles.filter((r) => r.key !== 'super_admin');
  const granted = (role) => edits[role._id] ?? role.permissions;
  const toggle = (role, key) => setEdits({ ...edits, [role._id]: granted(role).includes(key) ? granted(role).filter((p) => p !== key) : [...granted(role), key] });
  async function save() {
    const ok = await run(() => Promise.all(Object.entries(edits).map(([id, permissions]) => api.put(`/users/roles/${id}`, { permissions }))), 'Permissions saved');
    if (ok) { setEdits({}); reload(); }
  }
  return (
    <>
      <p className="mb-3 text-sm text-mute">Super Admin always has every permission. Changes apply to the next action each user takes.</p>
      <div className="max-h-[65vh] overflow-auto rounded-xl bg-white">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-white"><tr className="border-b border-line"><th className="px-4 py-3 text-left font-medium">Permission</th>{roles.map((r) => <th key={r._id} className="px-2 py-3 text-xs font-medium">{r.name}</th>)}</tr></thead>
          <tbody>
            {Object.entries(data.permissions).map(([key, text]) => (
              <tr key={key} className="border-b border-line last:border-0">
                <td className="whitespace-nowrap px-4 py-2">{text}</td>
                {roles.map((r) => <td key={r._id} className="text-center"><input type="checkbox" aria-label={`${r.name}: ${text}`} className="size-4 accent-[#ea5212]" checked={granted(r).includes(key)} onChange={() => toggle(r, key)} /></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Button className="mt-3" disabled={busy || !Object.keys(edits).length} onClick={save}>Save permissions</Button>
    </>
  );
}

function Users() {
  const { data } = useApi('/users/roles');
  const roleOptions = data?.roles.map((r) => ({ value: r._id, label: r.name })) ?? [];
  return (
    <Crud path="/users/accounts" noun="user" canWrite searchable
      columns={[{ key: 'name', label: 'Name' }, { key: 'email', label: 'Email' }, { key: 'role', label: 'Role', render: (u) => u.role?.name }, { key: 'active', label: 'Status', render: (u) => <Badge value={u.pending ? 'pending' : u.active ? 'active' : 'inactive'} /> }]}
      toForm={(u) => ({ ...u, role: u.role?._id, password: '' })}
      toBody={({ name, email, password, role, active }) => ({ name, email, role, active, ...(password && { password }) })}
      fields={(editing) => [{ name: 'name', label: 'Name', required: true }, { name: 'email', label: 'Email', type: 'email', required: true }, { name: 'password', label: editing._id ? 'New password (optional)' : 'Password', type: 'password', minLength: 8, required: !editing._id }, { name: 'role', label: 'Role', type: 'select', options: roleOptions, required: true }, { name: 'active', label: 'Active', type: 'checkbox', default: true }]}
    />
  );
}

export default function Settings() {
  const { can, settings, dateTime } = useAuth();
  const tabs = [...(can('settings:write') ? ['restaurant', 'billing', 'system', 'branches', 'activity'] : []), ...(can('users:manage') ? ['users', 'permissions'] : [])];
  const [tab, setTab] = useState(tabs[0]);
  const activity = useApi(tab === 'activity' ? '/settings/activity' : null);
  return (
    <>
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === 'restaurant' && <SettingsForm key="r" fields={PROFILE} initial={settings.restaurant} url="/settings/restaurant" withLogo />}
      {tab === 'billing' && <SettingsForm key="b" fields={BILLING} initial={settings.config} url="/settings/config" />}
      {tab === 'system' && <SettingsForm key="s" fields={SYSTEM} initial={settings.config} url="/settings/config" />}
      {tab === 'branches' && (
        <Crud path="/settings/branches" noun="branch" plural="branches" canWrite
          columns={[{ key: 'name', label: 'Name' }, { key: 'address', label: 'Address' }, { key: 'phone', label: 'Phone' }]}
          toBody={({ name, address, phone }) => ({ name, address, phone })}
          fields={[{ name: 'name', label: 'Name', required: true }, { name: 'phone', label: 'Phone' }, { name: 'address', label: 'Address', full: true }]}
        />
      )}
      {tab === 'activity' && <DataTable rows={activity.data} columns={[{ key: 'createdAt', label: 'When', render: (a) => dateTime(a.createdAt) }, { key: 'userName', label: 'User' }, { key: 'action', label: 'Action' }, { key: 'entity', label: 'On' }]} />}
      {tab === 'users' && <Users />}
      {tab === 'permissions' && <Roles />}
    </>
  );
}
