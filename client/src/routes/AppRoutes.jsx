import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import AppLayout from '../layouts/AppLayout.jsx';
import Login from '../pages/Login.jsx';
import { Empty, Loading } from '../components/ui.jsx';
import { NAV } from './nav.js';

const pages = import.meta.glob(['../pages/*.jsx', '!../pages/Login.jsx']);
const page = (name) => lazy(pages[`../pages/${name}.jsx`]);
const StaffSignup = page('StaffSignup');
const CustomerSignup = page('CustomerSignup');
const CustomerHome = page('CustomerHome');
const screens = {
  '/': page('Dashboard'), '/pos': page('Pos'), '/orders': page('Orders'), '/tables': page('Tables'), '/kitchen': page('Kitchen'),
  '/menu': page('Menu'), '/inventory': page('Inventory'), '/suppliers': page('Suppliers'), '/staff': page('Staff'),
  '/customers': page('Customers'), '/finance': page('Finance'), '/reports': page('Reports'), '/settings': page('Settings'),
};

export default function AppRoutes() {
  const { user, loading, can } = useAuth();
  if (loading) return <Loading />;
  if (!user) {
    return (
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/signup/staff" element={<StaffSignup />} />
          <Route path="/signup/customer" element={<CustomerSignup />} />
          <Route path="*" element={<Login />} />
        </Routes>
      </Suspense>
    );
  }
  if (user.kind === 'customer') return <Suspense fallback={<Loading />}><CustomerHome /></Suspense>;
  const allowed = NAV.filter((item) => can(...item.needs));
  const home = allowed[0]?.path;
  return (
    <AppLayout items={allowed}>
      <Suspense fallback={<Loading />}>
        <Routes>
          {allowed.map(({ path }) => { const Screen = screens[path]; return <Route key={path} path={path} element={<Screen />} />; })}
          <Route path="*" element={home ? <Navigate to={home} replace /> : <Empty>Your role has no screens yet. Ask an administrator for access.</Empty>} />
        </Routes>
      </Suspense>
    </AppLayout>
  );
}
