import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, ChefHat, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useAction } from '../hooks/useAction.js';
import { Button, Field } from '../components/ui.jsx';
import Logo from '../components/Logo.jsx';

export default function Login() {
  const { login } = useAuth();
  const notice = useLocation().state;
  const [email, setEmail] = useState(notice?.email ?? '');
  const [password, setPassword] = useState('');
  const [run, busy] = useAction();
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <main className="flex flex-col justify-center px-6 py-10 sm:px-16">
        <form className="mx-auto w-full max-w-sm space-y-4" onSubmit={(e) => { e.preventDefault(); run(() => login(email, password)); }}>
          <Logo src="/logo.png" className="h-14 w-auto" />
          <div>
            <h1 className="text-3xl font-medium tracking-tight">Sign in</h1>
            <p className="mt-1 text-sm text-mute">Orders, kitchen, stock and accounts for your restaurant</p>
          </div>
          {notice?.message && <p role="status" className="rounded-xl bg-green-50 px-4 py-3 text-sm text-good">{notice.message}</p>}
          <Field label="Email"><input className="input" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <Field label="Password"><input className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
          <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Signing in' : 'Sign in'}</Button>
          <p className="text-center text-sm text-mute lg:hidden">New here? <Link className="font-medium text-brand-dark underline" to="/signup/customer">Customer sign-up</Link> or <Link className="font-medium text-brand-dark underline" to="/signup/staff">staff sign-up</Link></p>
        </form>
      </main>
      <aside className="m-3 hidden flex-col justify-center rounded-3xl bg-card p-12 lg:flex">
        <div className="mx-auto w-full max-w-md">
          <h2 className="text-2xl font-medium tracking-tight">New here?</h2>
          <p className="mb-6 mt-1 text-sm text-mute">Choose the account that fits you</p>
          {[
            { to: '/signup/customer', icon: UserRound, title: 'I am a customer', text: 'See your orders and loyalty points', tone: 'bg-[#d8490b] text-white' },
            { to: '/signup/staff', icon: ChefHat, title: 'I work here', text: 'Request a staff account', tone: 'bg-white' },
          ].map(({ to, icon: Icon, title, text, tone }) => (
            <Link key={to} to={to} className={`mb-3 flex items-center gap-4 rounded-2xl p-5 transition-transform hover:-translate-y-0.5 ${tone}`}>
              <Icon size={28} strokeWidth={1.5} />
              <span className="flex-1"><span className="block font-medium">{title}</span><span className="block text-sm">{text}</span></span>
              <ArrowRight size={18} />
            </Link>
          ))}
        </div>
      </aside>
    </div>
  );
}
