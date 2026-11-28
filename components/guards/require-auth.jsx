import { Redirect, useGlobalSearchParams, usePathname } from 'expo-router';
import { useAuthStore } from '../../store/auth-store.js';
import { buildAuthReturnTo } from '../../utils/auth-return-to.js';

// Mismo patrón que components/guards/platform-gate.jsx#MobileOnlyRoute.
// Redirige a login si la sesión se cierra estando en una pantalla que la
// requiere, y solo después de terminar de hidratar la sesión persistida.
export function RequireAuth({ children, redirectHref = '/login' }) {
  const hydrated = useAuthStore((s) => s.hydrated);
  const userId = useAuthStore((s) => s.userId);
  const pathname = usePathname();
  const params = useGlobalSearchParams();

  if (!hydrated) return null;
  if (!userId) {
    const href = redirectHref === '/login'
      ? { pathname: '/login', params: { returnTo: buildAuthReturnTo(pathname, params) } }
      : redirectHref;
    return <Redirect href={href} />;
  }

  return <>{children}</>;
}
