import { useState } from 'react';
import { useToast } from '../context/ToastContext.jsx';

/** Runs a save or delete, shows the result and blocks double clicks. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  async function run(work, message) {
    setBusy(true);
    try {
      const result = await work();
      if (message) toast(message);
      return result ?? true;
    } catch (error) {
      toast(error.message, 'error');
      return false;
    } finally {
      setBusy(false);
    }
  }
  return [run, busy];
}
