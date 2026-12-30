import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Gift, MessageSquare, ReceiptText } from 'lucide-react';
import { api } from '../services/api.js';
import { useAction } from '../hooks/useAction.js';
import { Button, Field } from '../components/ui.jsx';
import Logo from '../components/Logo.jsx';


const PERKS = [[Gift, 'Loyalty points'], [ReceiptText, 'Your past orders'], [MessageSquare, 'Send feedback']];

/** Customers: warm form on the left, the dining table and what you get on the right. */
export default function CustomerSignup() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', phone: '', email: '', password: '', address: '' });
  const [run, busy] = useAction();
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(event) {
    event.preventDefault();
    if (await run(() => api.post('/auth/signup/customer', form))) {
      navigate('/login', { state: { email: form.email, message: 'Account created. Sign in to continue.' } });
    }
  }

  return (
    <div className="grid min-h-screen bg-brand-soft lg:grid-cols-[1fr_1.1fr]">
      <main className="order-last flex flex-col justify-center p-4 sm:p-8 lg:order-none">
        <form className="mx-auto grid w-full max-w-md grid-cols-1 gap-4 rounded-3xl bg-white p-6 sm:grid-cols-2 sm:p-8" onSubmit={submit}>
          <div className="sm:col-span-2">
            <Logo src="/logo.png" className="h-14 w-auto" />
            <h1 className="text-3xl font-medium tracking-tight">Save your table favourites</h1>
            <p className="mt-1 text-sm text-mute">Create a customer account</p>
          </div>
          <Field label="Name" className="sm:col-span-2"><input className="input" autoComplete="name" required maxLength={80} value={form.name} onChange={set('name')} /></Field>
          <Field label="Phone"><input className="input" type="tel" autoComplete="tel" required maxLength={30} value={form.phone} onChange={set('phone')} /></Field>
          <Field label="Email"><input className="input" type="email" autoComplete="email" required value={form.email} onChange={set('email')} /></Field>
          <Field label="Password" hint="At least 8 characters" className="sm:col-span-2"><input className="input" type="password" autoComplete="new-password" required minLength={8} maxLength={72} value={form.password} onChange={set('password')} /></Field>
          <Field label="Delivery address (optional)" className="sm:col-span-2"><input className="input" autoComplete="street-address" maxLength={200} value={form.address} onChange={set('address')} /></Field>
          <Button type="submit" className="sm:col-span-2" disabled={busy}>{busy ? 'Creating account' : 'Create account'}</Button>
          <p className="text-center text-sm text-mute sm:col-span-2">Have an account? <Link to="/login" className="font-medium text-brand-dark underline">Sign in</Link></p>
        </form>
      </main>
      <aside className="flex flex-col gap-3 p-4 pb-0 lg:p-3">
        <img src="/photos/customer-signup.webp" alt="A table laid with grilled dishes, bread and drinks" className="h-48 w-full rounded-3xl object-cover sm:h-64 lg:h-auto lg:min-h-0 lg:flex-1" />
        <ul className="hidden grid-cols-3 gap-3 lg:grid">
          {PERKS.map(([Icon, text]) => <li key={text} className="rounded-2xl bg-white p-5"><Icon size={22} strokeWidth={1.6} className="text-brand" /><p className="mt-3 text-sm font-medium">{text}</p></li>)}
        </ul>
      </aside>
    </div>
  );
}
