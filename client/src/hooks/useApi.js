import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../services/api.js';

/** GET a path. `reload()` refreshes quietly; pass null to skip. */
export function useApi(path) {
  const [state, setState] = useState({ data: null, error: null, loading: Boolean(path), path });
  const latest = useRef(0);
  const reload = useCallback(async () => {
    if (!path) return;
    const id = ++latest.current;
    try {
      const data = await api.get(path);
      if (id === latest.current) setState({ data, error: null, loading: false, path });
    } catch (error) {
      if (id === latest.current) setState((s) => ({ ...s, error: error.message, loading: false, path }));
    }
  }, [path]);
  useEffect(() => { reload(); }, [reload]);
  // While a new path loads, never hand back the old path's data (its shape may differ).
  const fresh = state.path === path;
  return { data: fresh ? state.data : null, error: fresh ? state.error : null, loading: !fresh || state.loading, reload };
}
