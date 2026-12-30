// Profile settings for every account: photo, details and password.
import { useState } from 'react';
import { LogOut, Upload } from 'lucide-react';
import { api, token } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useAction } from '../hooks/useAction.js';
import { resizeImage } from '../utils/format.js';
import { Button, Field, Modal } from './ui.jsx';

export function Avatar({ user, className = 'size-10' }) {
  if (user.photo) return <img src={user.photo} alt="" className={`shrink-0 rounded-lg object-cover ${className}`} />;
  const initials = user.name.split(' ').map((w) => w[0]).slice(0, 2).join('');
  return <span className={`grid shrink-0 place-items-center rounded-lg bg-brand-dark text-sm font-medium text-white ${className}`}>{initials}</span>;
}

export default function ProfileModal({ onClose }) {
  const { user, logout, reloadUser } = useAuth();
  const toast = useToast();
  const customer = user.kind === 'customer';
  const [form, setForm] = useState({ name: user.name, email: user.email, phone: user.phone ?? '', address: user.address ?? '', photo: user.photo ?? '', currentPassword: '' });
  const [pass, setPass] = useState({ current: '', next: '', again: '' });
  const [run, busy] = useAction();
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const setP = (key) => (e) => setPass({ ...pass, [key]: e.target.value });
  const newEmail = form.email.trim().toLowerCase() !== user.email;

  async function upload(file) {
    if (!file) return;
    try {
      const { url } = await api.post('/auth/photo', { data: await resizeImage(file, 320) });
      setForm((f) => ({ ...f, photo: url }));
    } catch (error) { toast(error.message || 'That file is not a readable image', 'error'); }
  }

  async function saveDetails(event) {
    event.preventDefault();
    if (await run(() => api.put('/auth/profile', form), 'Profile saved')) {
      setForm((f) => ({ ...f, currentPassword: '' }));
      await reloadUser();
    }
  }

  async function savePassword(event) {
    event.preventDefault();
    if (pass.next !== pass.again) return toast('The two new passwords do not match', 'error');
    if (await run(async () => token.set((await api.post('/auth/password', { current: pass.current, next: pass.next })).token), 'Password changed')) {
      setPass({ current: '', next: '', again: '' });
    }
  }

  return (
    <Modal title="Profile settings" onClose={onClose}>
      <form onSubmit={saveDetails} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <Avatar user={{ name: form.name || user.name, photo: form.photo }} className="size-16" />
          <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-[10px] border border-line bg-white px-4 text-sm font-medium focus-within:outline-2 focus-within:outline-brand">
            <Upload size={16} /> Change photo
            <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => upload(e.target.files[0])} />
          </label>
          {form.photo && <Button variant="ghost" onClick={() => setForm({ ...form, photo: '' })}>Remove</Button>}
        </div>
        <Field label="Name"><input className="input" required maxLength={80} value={form.name} onChange={set('name')} /></Field>
        <Field label="Phone"><input className="input" type="tel" required={customer} maxLength={30} value={form.phone} onChange={set('phone')} /></Field>
        <Field label="Email" className="sm:col-span-2"><input className="input" type="email" required value={form.email} onChange={set('email')} /></Field>
        {newEmail && <Field label="Current password, needed to change email" className="sm:col-span-2"><input className="input" type="password" required autoComplete="current-password" value={form.currentPassword} onChange={set('currentPassword')} /></Field>}
        {customer && <Field label="Delivery address" className="sm:col-span-2"><input className="input" maxLength={200} value={form.address} onChange={set('address')} /></Field>}
        <Button type="submit" className="sm:col-span-2" disabled={busy}>Save profile</Button>
      </form>
      <form onSubmit={savePassword} className="mt-5 grid grid-cols-1 gap-3 border-t border-line pt-4 sm:grid-cols-2">
        <h3 className="font-medium sm:col-span-2">Change password</h3>
        <Field label="Current password" className="sm:col-span-2"><input className="input" type="password" required autoComplete="current-password" value={pass.current} onChange={setP('current')} /></Field>
        <Field label="New password"><input className="input" type="password" required minLength={8} maxLength={72} autoComplete="new-password" value={pass.next} onChange={setP('next')} /></Field>
        <Field label="Repeat new password"><input className="input" type="password" required minLength={8} maxLength={72} autoComplete="new-password" value={pass.again} onChange={setP('again')} /></Field>
        <Button type="submit" variant="secondary" className="sm:col-span-2" disabled={busy}>Change password</Button>
      </form>
      <Button variant="danger" icon={LogOut} className="mt-4 w-full" onClick={logout}>Sign out</Button>
    </Modal>
  );
}
