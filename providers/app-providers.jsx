import { QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { ThemeProvider, seedDefaultTheme } from './theme-provider.jsx';
import { useAuthStore } from '../store/auth-store.js';
import { queryClient } from '../lib/query-client.js';
import { useUser, useRoleReconciliation } from '../hooks/use-user.js';
import { isWeb } from '../utils/platform.js';
import { syncPendingRuns } from '../services/session-sync.js';
import { SessionMessagesDelivery } from '../components/session-runtime/session-messages-delivery.jsx';

function AuthEffects() {
  const hydrate = useAuthStore((state) => state.hydrate);
  const userId = useAuthStore((state) => state.userId);
  const { user } = useUser(userId);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  // seedDefaultTheme necesita el perfil completo (user.defaultTheme) —
  // antes vivía dentro de auth-store.js#hydrate, que ya no tiene acceso a
  // user (perfil, ahora en Query). Corre un frame más tarde que antes
  // (espera a que useUser resuelva), sin impacto visible.
  useEffect(() => {
    if (user?.defaultTheme) seedDefaultTheme(user.defaultTheme);
  }, [user?.defaultTheme]);

  useRoleReconciliation();

  return null;
}

// TanStack Query usa `window`/`document` para detectar foco y reconexión
// por default -- eso funciona solo, sin configurar nada, en web (RN Web
// mapea AppState a la Page Visibility API), pero en nativo React Native
// nunca dispara esos eventos del browser, así que `refetchOnWindowFocus`
// nunca se activaba ahí (gap conocido de TanStack Query + RN, no
// documentado por el equipo hasta ahora). Esto era la causa real de la
// caché desactualizada después de un `make demo-restore`: el caché de
// cualquier screen que no fuera la que estaba montada en ese momento
// seguía mostrando datos pre-restore hasta un reload manual (tecla `r`
// en Metro) o reinstalar -- bug real reportado, 2026-10-08. Invalidar
// TODO el caché (no solo refetchear lo stale) al volver a foreground,
// como pide la nota operativa del backend sobre demo-restore -- un
// restore puede pasar en los pocos segundos que la app estuvo en
// background, antes de que el staleTime (60s) de cualquier query lo
// marque como vencido por sí solo.
const MIN_AWAY_MS = 10_000;

function ForegroundRefetch() {
  useEffect(() => {
    // Un diálogo del sistema o mirar otra app un instante también pasan por acá: no
    // amerita volver a pedir todo.
    let leftAt = null;
    const subscription = AppState.addEventListener('change', (status) => {
      if (status !== 'active') {
        leftAt ??= Date.now();
        return;
      }
      const away = leftAt === null ? 0 : Date.now() - leftAt;
      leftAt = null;
      if (away > MIN_AWAY_MS) queryClient.invalidateQueries();
    });
    return () => subscription.remove();
  }, []);

  return null;
}

// Barrido de resiliencia del registro en vivo (services/session-sync.js) --
// mobile-only, SQLite no corre en web. Mismo criterio que ForegroundRefetch
// (evento-driven por foreground, no un timer): recuperar señal casi siempre
// coincide con volver a foreground, así que no hace falta pollear aparte. El
// primer disparo (al montar, sin esperar ningún 'change') cubre el cold
// start -- AppState ya arranca en 'active' y nunca emite ese valor como
// evento de cambio.
function SessionSyncSweep() {
  const userId = useAuthStore((state) => state.userId);
  useEffect(() => {
    if (isWeb || !userId) return undefined;
    syncPendingRuns(userId);
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') syncPendingRuns(userId);
    });
    return () => subscription.remove();
  }, [userId]);

  return null;
}

export function AppProviders({ children }) {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthEffects />
        <ForegroundRefetch />
        <SessionSyncSweep />
        <SessionMessagesDelivery />
        {children}
      </ThemeProvider>
    </QueryClientProvider>
  );
}
