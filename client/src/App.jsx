import { useReveal } from './hooks/useReveal.js';
import { AuthProvider } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import AppRoutes from './routes/AppRoutes.jsx';

export default function App() {
  useReveal();
  return <ToastProvider><AuthProvider><AppRoutes /></AuthProvider></ToastProvider>;
}
