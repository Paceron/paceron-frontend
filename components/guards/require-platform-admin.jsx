import { Redirect } from 'expo-router';
import { useAuthStore } from '../../store/auth-store.js';
import { usePermissions } from '../../hooks/use-user.js';

// Mismo espíritu que RequireRole, pero el rol admin no es activeRole (no es
// un tercer valor del toggle runner/trainer) — se resuelve contra el roster
// de roles asignados (usePermissions), igual que hasPlatformAdminRole en los
// shells. No redirige mientras hydrated/loading sigan en curso, para no
// mandar afuera a un admin de verdad solo porque el query todavía no bajó.
export function RequirePlatformAdmin({ children, redirectHref = '/' }) {
  const hydrated = useAuthStore((s) => s.hydrated);
  const userId = useAuthStore((s) => s.userId);
  const { roles, loading } = usePermissions(userId);

  if (!hydrated || loading) return null;

  const hasPlatformAdminRole = roles.some((r) => r.name === 'admin');
  if (!hasPlatformAdminRole) {
    return <Redirect href={redirectHref} />;
  }

  return <>{children}</>;
}
