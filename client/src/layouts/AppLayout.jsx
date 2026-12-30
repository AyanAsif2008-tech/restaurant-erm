import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Menu as MenuIcon, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import Logo from '../components/Logo.jsx';
import GlobalSearch from '../components/GlobalSearch.jsx';
import Notifications, { useAlerts } from '../components/Notifications.jsx';
import ProfileModal, { Avatar } from '../components/Profile.jsx';
import { Modal } from '../components/ui.jsx';

function RailLink({ item, wide, bottom }) {
  const Icon = item.icon;
  if (wide) {
    return (
      <NavLink to={item.path} end className={({ isActive }) => `relative mx-3 flex min-h-11 shrink-0 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${isActive ? 'bg-brand-soft text-brand-dark' : 'text-ink hover:bg-card'}`}>
        {({ isActive }) => (
          <>
            {isActive && <span className="absolute -left-3 top-1 h-9 w-1 rounded-r-full bg-brand" />}
            <Icon size={19} strokeWidth={1.75} className="shrink-0" />{item.title}
          </>
        )}
      </NavLink>
    );
  }
  return (
    <NavLink to={item.path} end aria-label={item.title} className="group relative flex w-full justify-center">
      {({ isActive }) => (
        <>
          {isActive && <span className={bottom ? 'absolute -bottom-2 left-1/2 h-1 w-10 -translate-x-1/2 rounded-t-full bg-brand' : 'absolute left-0 top-1 h-9 w-1 rounded-r-full bg-brand'} />}
          <span className={`grid size-11 place-items-center rounded-xl transition-colors ${isActive ? 'bg-brand-soft text-brand' : 'bg-card text-ink group-hover:bg-brand-soft'}`}>
            <Icon size={19} strokeWidth={1.75} />
          </span>
          <span role="tooltip" className="pointer-events-none absolute left-full top-1/2 z-40 ml-1 hidden -translate-y-1/2 whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-xs text-white group-hover:block group-focus-visible:block">{item.title}</span>
        </>
      )}
    </NavLink>
  );
}

export default function AppLayout({ items, children }) {
  const { user, settings } = useAuth();
  const alerts = useAlerts();
  const { pathname } = useLocation();
  const [menu, setMenu] = useState(false);
  const [profile, setProfile] = useState(false);
  const [wide, setWide] = useState(() => { try { return localStorage.getItem('erp_nav') === 'wide'; } catch { return false; } });
  const toggle = () => {
    setWide(!wide);
    try { localStorage.setItem('erp_nav', wide ? 'narrow' : 'wide'); } catch { /* private window */ }
  };
  const current = items.find((i) => i.path === pathname) ?? items[0];
  const main = items.filter((i) => !i.bottom);

  return (
    <div className={`min-h-screen ${wide ? 'lg:pl-60' : 'lg:pl-20'}`}>
      {/* Icon rail on large screens. Tooltips need overflow to stay visible, so short screens scroll the page rail instead. */}
      <nav id="sidebar" aria-label="Main" className={`fixed inset-y-0 left-0 z-30 hidden flex-col gap-2 border-r border-line bg-page py-4 lg:flex [@media(max-height:800px)]:gap-1 [@media(max-height:800px)]:overflow-y-auto ${wide ? 'w-60 overflow-y-auto' : 'w-20 items-center'}`}>
        <div className={`mb-3 flex shrink-0 items-center gap-3 ${wide ? 'px-5' : ''}`}>
          <Logo src={"/favicon.png"} className="size-10 shrink-0" />
          {wide && <span className="truncate font-medium">{settings?.restaurant.name}</span>}
        </div>
        {main.map((item) => <RailLink key={item.path} item={item} wide={wide} />)}
        <div className={`mt-auto flex w-full flex-col gap-2 pt-2 ${wide ? '' : 'items-center'}`}>
          <Notifications alerts={alerts} wide={wide} />
          {items.filter((i) => i.bottom).map((item) => <RailLink key={item.path} item={item} wide={wide} />)}
        </div>
      </nav>

      <div className="mx-auto max-w-[1600px] px-4 pb-24 pt-4 sm:px-6 lg:pb-8">
        <header className="mb-5 flex flex-wrap items-center gap-3">
          <button type="button" onClick={toggle} aria-expanded={wide} aria-controls="sidebar" aria-label={wide ? 'Collapse sidebar' : 'Expand sidebar'} title={wide ? 'Collapse sidebar' : 'Expand sidebar'} className="hidden size-11 shrink-0 place-items-center rounded-xl bg-card hover:bg-brand-soft lg:grid">
            {wide ? <PanelLeftClose size={19} strokeWidth={1.75} /> : <PanelLeftOpen size={19} strokeWidth={1.75} />}
          </button>
          <div className="min-w-0 flex-1 lg:w-64 lg:flex-none">
            <h1 className="truncate text-2xl font-medium tracking-tight sm:text-[28px]">{current?.title}</h1>
            <p className="truncate text-[13px] text-mute">{user.role.key === 'waiter' && current?.path === '/pos' ? 'Dine-in orders' : current?.subtitle}</p>
          </div>
          <div className="order-last w-full md:order-none md:w-auto md:flex-1 md:max-w-xl"><GlobalSearch /></div>
          <button type="button" onClick={() => setProfile(true)} className="ml-auto flex items-center gap-3 rounded-xl bg-brand-soft p-1.5 text-left sm:pr-5" aria-label="Profile settings">
            <Avatar user={user} />
            <span className="hidden sm:block"><span className="block text-sm font-medium leading-tight">{user.name}</span><span className="block text-xs text-mute">{user.role.name}</span></span>
          </button>
        </header>
        <main>{children}</main>
      </div>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-line bg-page px-2 py-2 lg:hidden">
        {main.slice(0, 4).map((item) => <RailLink key={item.path} item={item} bottom />)}
        <button type="button" aria-label="All screens" onClick={() => setMenu(true)} className="grid size-11 shrink-0 place-items-center rounded-xl bg-card"><MenuIcon size={19} /></button>
        <Notifications alerts={alerts} />
      </nav>

      {menu && (
        <Modal title="All screens" onClose={() => setMenu(false)}>
          <div className="grid grid-cols-3 gap-2">
            {items.map(({ path, title, icon: Icon }) => (
              <NavLink key={path} to={path} end onClick={() => setMenu(false)} className={({ isActive }) => `flex flex-col items-center gap-2 rounded-xl p-3 text-center text-xs ${isActive ? 'bg-brand-soft text-brand-dark' : 'bg-card'}`}>
                <Icon size={20} />{title}
              </NavLink>
            ))}
          </div>
        </Modal>
      )}
      {profile && <ProfileModal onClose={() => setProfile(false)} />}
    </div>
  );
}
