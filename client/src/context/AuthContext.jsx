import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, token } from '../services/api.js';
import { socket } from '../services/socket.js';
import { makeFormatters } from '../utils/format.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(Boolean(token.get()));

  const load = useCallback(async () => {
    try {
      const me = await api.get('/auth/me');
      const isCustomer = me.kind === 'customer';
      setSettings(await api.get(isCustomer ? '/account/settings' : '/settings'));
      setUser(me);
      if (!isCustomer) socket.connect(); // live updates are for staff
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    token.set(null);
    socket.disconnect();
    setUser(null);
  }, []);

  useEffect(() => { if (token.get()) load(); }, [load]);
  useEffect(() => {
    window.addEventListener('signed-out', logout);
    return () => window.removeEventListener('signed-out', logout);
  }, [logout]);

  const value = useMemo(() => ({
    user, settings, loading, logout,
    reloadUser: load,
    reloadSettings: async () => setSettings(await api.get('/settings')),
    can: (...needed) => Boolean(user?.permissions) && (user.permissions.includes('*') || needed.some((p) => user.permissions.includes(p))),
    ...makeFormatters(settings?.config),
    async login(email, password) {
      const result = await api.post('/auth/login', { email, password });
      token.set(result.token);
      setLoading(true);
      await load();
    },
  }), [user, settings, loading, logout, load]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
