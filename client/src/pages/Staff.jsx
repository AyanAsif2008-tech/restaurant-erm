import { useState } from 'react';
import { Plus, Wallet } from 'lucide-react';
import { api } from '../services/api.js';
import { useApi } from '../hooks/useApi.js';
import { useAction } from '../hooks/useAction.js';
import { useAuth } from '../context/AuthContext.jsx';
import Crud from '../components/Crud.jsx';
import FormModal from '../components/FormModal.jsx';
import { Badge, Button, DataTable, IconButton, Tabs, Toolbar } from '../components/ui.jsx';
import { label } from '../utils/format.js';

export default function Staff() {
  const { can, money, date, time, dateTime, todayKey } = useAuth();
  const write = can('staff:write');
  const salary = can('staff:salary');
  const [tab, setTab] = useState('employees');
  const [form, setForm] = useState(null);
  const employees = useApi('/employees/profiles?limit=500');
  const shifts = useApi('/employees/shifts');
  const attendance = useApi(tab === 'attendance' ? '/employees/attendance' : null);
  const leaves = useApi(tab === 'leave' ? '/employees/leaves' : null);
  const salaries = useApi(tab === 'salaries' ? '/employees/salaries' : null);
  const accounts = useApi(can('users:manage') ? '/users/accounts?limit=500' : null);
  const [run] = useAction();
  const active = employees.data?.items.filter((e) => e.active) ?? null;
  const employeeOptions = active?.map((e) => ({ value: e._id, label: e.name })) ?? [];

  const mark = async (employee, status) => { await run(() => api.post('/employees/attendance', { employee, status }), 'Attendance saved'); attendance.reload(); };
  const decide = async (id, status) => { await run(() => api.patch(`/employees/leaves/${id}`, { status }), `Leave ${status}`); leaves.reload(); };

  return (
    <>
      <Tabs tabs={['employees', 'attendance', 'leave', 'shifts', ...(salary ? ['salaries'] : [])]} value={tab} onChange={setTab} />
      {tab === 'employees' && (
        <Crud path="/employees/profiles" noun="employee" canWrite={write} searchable onChanged={employees.reload}
          columns={[
            { key: 'name', label: 'Name' }, { key: 'position', label: 'Role' }, { key: 'phone', label: 'Phone' },
            { key: 'shift', label: 'Shift', render: (e) => e.shift?.name },
            { key: 'joinDate', label: 'Joined', render: (e) => date(e.joinDate) },
            ...(salary || write ? [{ key: 'salary', label: 'Monthly salary', right: true, render: (e) => money(e.salary) }] : []),
            { key: 'active', label: 'Status', render: (e) => <Badge value={e.active ? 'active' : 'inactive'} /> },
          ]}
          rowActions={salary ? (e) => <IconButton icon={Wallet} label={`Pay ${e.name}`} onClick={() => setForm({ kind: 'pay', employee: e })} /> : undefined}
          toForm={(e) => ({ ...e, shift: e.shift?._id ?? '', user: e.user ?? '', joinDate: e.joinDate?.slice(0, 10) })}
          toBody={({ name, position, phone, email, salary: pay, joinDate, shift, user, active: isActive }) => ({ name, position, phone, email, salary: pay, joinDate, shift, active: isActive, ...(can('users:manage') && { user }) })}
          fields={[
            { name: 'name', label: 'Name', required: true }, { name: 'position', label: 'Role or job title', required: true },
            { name: 'phone', label: 'Phone', required: true }, { name: 'email', label: 'Email', type: 'email' },
            { name: 'salary', label: 'Monthly salary', type: 'number', required: true }, { name: 'joinDate', label: 'Joining date', type: 'date', required: true },
            { name: 'shift', label: 'Shift', type: 'select', options: shifts.data?.items.map((s) => ({ value: s._id, label: s.name })) ?? [] },
            ...(can('users:manage') ? [{ name: 'user', label: 'Login account', type: 'select', options: accounts.data?.items.map((u) => ({ value: u._id, label: u.email })) ?? [] }] : []),
            { name: 'active', label: 'Active', type: 'checkbox', default: true },
          ]}
        />
      )}
      {tab === 'attendance' && (
        <DataTable rows={attendance.data && active} empty="Add employees first" columns={[
          { key: 'name', label: 'Name' },
          { key: 'status', label: `Today (${date(todayKey())})`, render: (e) => <Badge value={attendance.data.find((a) => a.employee === e._id)?.status ?? 'not_marked'} /> },
          { key: 'in', label: 'In', render: (e) => time(attendance.data.find((a) => a.employee === e._id)?.checkIn) },
          { key: 'out', label: 'Out', render: (e) => time(attendance.data.find((a) => a.employee === e._id)?.checkOut) },
          ...(write ? [{ key: 'mark', label: 'Mark', right: true, render: (e) => <span className="flex justify-end gap-1">{[['on_duty', 'On duty'], ['on_break', 'Break'], ['off_duty', 'Check out'], ['absent', 'Absent']].map(([s, text]) => <Button key={s} size="sm" variant="secondary" onClick={() => mark(e._id, s)}>{text}</Button>)}</span> }] : []),
        ]} />
      )}
      {tab === 'leave' && (
        <>
          {write && <Toolbar><Button icon={Plus} onClick={() => setForm({ kind: 'leave' })}>Add leave request</Button></Toolbar>}
          <DataTable rows={leaves.data} empty="No leave requests" columns={[
            { key: 'employee', label: 'Name', render: (l) => l.employee?.name },
            { key: 'type', label: 'Type', render: (l) => label(l.type) },
            { key: 'from', label: 'From', render: (l) => date(l.from) }, { key: 'to', label: 'To', render: (l) => date(l.to) },
            { key: 'reason', label: 'Reason' },
            { key: 'status', label: 'Status', render: (l) => <Badge value={l.status} /> },
            { key: 'actions', label: '', right: true, render: (l) => write && l.status === 'pending' && <span className="flex justify-end gap-1"><Button size="sm" variant="secondary" onClick={() => decide(l._id, 'approved')}>Approve</Button><Button size="sm" variant="danger" onClick={() => decide(l._id, 'rejected')}>Reject</Button></span> },
          ]} />
        </>
      )}
      {tab === 'shifts' && (
        <Crud path="/employees/shifts" noun="shift" canWrite={write} onChanged={shifts.reload}
          columns={[{ key: 'name', label: 'Shift' }, { key: 'start', label: 'Starts' }, { key: 'end', label: 'Ends' }]}
          toBody={({ name, start, end }) => ({ name, start, end })}
          fields={[{ name: 'name', label: 'Name', required: true, full: true }, { name: 'start', label: 'Starts', type: 'time', required: true }, { name: 'end', label: 'Ends', type: 'time', required: true }]}
        />
      )}
      {tab === 'salaries' && (
        <DataTable rows={salaries.data} empty="No salaries paid yet. Use the wallet button on an employee." columns={[
          { key: 'period', label: 'Month' }, { key: 'employee', label: 'Name', render: (p) => p.employee?.name },
          { key: 'method', label: 'Method', render: (p) => label(p.method) },
          { key: 'createdAt', label: 'Paid on', render: (p) => dateTime(p.createdAt) },
          { key: 'amount', label: 'Amount', right: true, render: (p) => money(p.amount) },
        ]} />
      )}
      {form?.kind === 'leave' && <FormModal title="Leave request" onClose={() => setForm(null)} fields={[{ name: 'employee', label: 'Employee', type: 'select', options: employeeOptions, required: true }, { name: 'type', label: 'Type', type: 'select', options: ['annual', 'sick', 'casual', 'unpaid'], required: true }, { name: 'from', label: 'From', type: 'date', required: true }, { name: 'to', label: 'To', type: 'date', required: true }, { name: 'reason', label: 'Reason', full: true }]} onSubmit={async (body) => { await api.post('/employees/leaves', body); leaves.reload(); }} />}
      {form?.kind === 'pay' && <FormModal title={`Salary: ${form.employee.name}`} success="Salary paid" submitLabel="Pay salary" onClose={() => setForm(null)} fields={[{ name: 'period', label: 'Month', type: 'month', required: true, default: todayKey().slice(0, 7) }, { name: 'amount', label: 'Amount', type: 'number', required: true, default: form.employee.salary }, { name: 'method', label: 'Method', type: 'select', options: ['cash', 'card', 'online'], required: true, default: 'online' }]} onSubmit={async (body) => { await api.post(`/employees/profiles/${form.employee._id}/salary`, body); salaries.reload(); }} />}
    </>
  );
}
