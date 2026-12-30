import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api.js';
import { useAction } from '../hooks/useAction.js';
import { Button, Field } from '../components/ui.jsx';
import Logo from '../components/Logo.jsx';

const ROLES = [['waiter', 'Waiter'], ['cashier', 'Cashier'], ['chef', 'Chef or kitchen'], ['inventory_manager', 'Inventory'], ['accountant', 'Accountant'], ['manager', 'Manager']];
const STEPS = [['Request', 'Fill in the form'], ['Approval', 'An administrator switches your account on'], ['Sign in', 'Use your email and password']];

/** Staff: photo on the left with the approval steps, form on the right with a role picker. */
export default function StaffSignup() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'waiter' });
  const [run, busy] = useAction();
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(event) {
    event.preventDefault();
    if (await run(() => api.post('/auth/signup/staff', form))) {
      navigate('/login', { state: { email: form.email, message: 'Request sent. You can sign in once an administrator approves your account.' } });
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="flex flex-col bg-[#2a201c] text-white lg:m-3 lg:overflow-hidden lg:rounded-3xl">
        <img src="/photos/staff-signup.webp" alt="A cook turning flatbreads on a griddle" className="h-44 w-full object-cover sm:h-56 lg:h-auto lg:min-h-0 lg:flex-1" />
        <ol className="hidden gap-4 p-8 lg:grid lg:grid-cols-3">
          {STEPS.map(([title, text], i) => (
            <li key={title}>
              <span className="num grid size-8 place-items-center rounded-full bg-[#d8490b] text-sm font-medium">{i + 1}</span>
              <p className="mt-3 font-medium">{title}</p>
              <p className="text-sm text-white/75">{text}</p>
            </li>
          ))}
        </ol>
      </aside>
      <main className="flex flex-col justify-center px-6 py-10 sm:px-16">
        <form className="mx-auto w-full max-w-md space-y-4" onSubmit={submit}>
        <Logo src="/logo.png" className="h-14 w-auto" />
          <div>
            <h1 className="text-3xl font-medium tracking-tight">Join the team</h1>
            <p className="mt-1 text-sm text-mute">Request a staff account. It starts working after approval</p>
          </div>
          <fieldset>
            <legend className="mb-1 text-[13px] font-medium text-mute">Your job</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {ROLES.map(([key, text]) => (
                <label key={key} className={`flex min-h-11 cursor-pointer items-center justify-center rounded-[10px] border px-2 text-center text-sm focus-within:outline-2 focus-within:outline-brand ${form.role === key ? 'border-brand bg-brand-soft font-medium text-brand-dark' : 'border-line bg-white'}`}>
                  <input type="radio" name="role" value={key} checked={form.role === key} onChange={set('role')} className="sr-only" />{text}
                </label>
              ))}
            </div>
          </fieldset>
          <Field label="Full name"><input className="input" autoComplete="name" required maxLength={80} value={form.name} onChange={set('name')} /></Field>
          <Field label="Email"><input className="input" type="email" autoComplete="email" required value={form.email} onChange={set('email')} /></Field>
          <Field label="Password" hint="At least 8 characters"><input className="input" type="password" autoComplete="new-password" required minLength={8} maxLength={72} value={form.password} onChange={set('password')} /></Field>
          <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Sending' : 'Send request'}</Button>
          <p className="text-center text-sm text-mute">Already approved? <Link to="/login" className="font-medium text-brand-dark underline">Sign in</Link></p>
        </form>
      </main>
    </div>
  );
}
