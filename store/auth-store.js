import { create } from 'zustand';
import { login as loginService, register as registerService, logout as logoutService, refresh as refreshService } from '../services/auth.js';
import { assignRole as assignRoleService } from '../services/roles.js';
import { toUserModel } from '../services/normalizers.js';
import { getItem, setItem, removeItem } from '../services/storage.js';
import { seedDefaultTheme } from '../providers/theme-provider.jsx';
import { queryClient } from '../lib/query-client.js';
import { resetSessionStores } from './reset-session-stores.js';

const STORAGE_KEY = 'paceron.auth';
const ACTIVE_ROLE_KEY = 'paceron.activeRole';

// Solo sesión persiste — el perfil (user/roles) se re-pide del backend en
// cada arranque vía hooks/use-user.js, nunca se escribe acá (ver
// docs/superpowers/specs/2026-09-09-auth-store-tanstack-query-migration-design.md,
// sección Persistencia).
async function persist(session) {
  try {
    await setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    // persistencia best-effort — no romper el login si storage falla
  }
}

export const useAuthStore = create((set, get) => ({
  token: null,
  refreshToken: null,
  expiresAt: null,
  hydrated: false,
  activeRole: 'runner',
  // Id liviano de sesión — hooks/use-user.js lo usa para
  // useUser(userId)/usePermissions(userId) sin depender del propio cache
  // de Query para saber a quién pedirle.
  userId: null,
  // Dato puro de UI (no persiste, no dispara nada por sí solo): { from, to,
  // targetRoute? } cuando switchRole()/enterAdminMode()/exitAdminMode()
  // acaba de cambiar de "modo", null en reposo. El componente que lo
  // consume (RoleSwitchOverlay) decide qué hacer (animar, navegar). Sin
  // targetRoute navega a '/' (switchRole nunca lo necesitó, el modo admin
  // sí — ver enterAdminMode).
  roleSwitchAnimating: null,

  // Modo admin: NO es un tercer valor de activeRole (sigue siendo
  // 'runner'/'trainer' por debajo) — es una capa que se entra/sale, ver
  // docs/superpowers/specs/2026-12-19-system-admin-module-design.md. No
  // persiste a propósito: reabrir la app nunca reanuda el modo admin solo.
  adminModeActive: false,

  hydrate: async () => {
    try {
      const raw = await getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        set({
          token: data.token ?? null,
          refreshToken: data.refreshToken ?? null,
          expiresAt: data.expiresAt ?? null,
          activeRole: data.activeRole ?? (await getItem(ACTIVE_ROLE_KEY)) ?? 'runner',
          // Fallback a data.user?.userId: sesiones persistidas por el
          // store pre-migración (todo usuario ya logueado hoy en
          // producción) tienen el user_id anidado en `user`, no en la
          // raíz — sin este fallback, esas sesiones pierden el login en
          // el primer hydrate() tras el deploy de esta rama.
          userId: data.userId ?? data.user?.userId ?? null,
        });
      } else {
        const savedRole = await getItem(ACTIVE_ROLE_KEY);
        if (savedRole) set({ activeRole: savedRole });
      }
    } catch {
      // sesión corrupta — se ignora y se arranca sin sesión
    }
    set({ hydrated: true });
  },

  login: async (email, password) => {
    try {
      const result = await loginService(email, password);
      const token = result?.access_token;
      const user = toUserModel(result?.user);
      if (token && user) {
        const expiresAt = result.expires_in ? Date.now() + result.expires_in * 1000 : null;
        const savedRole = await getItem(ACTIVE_ROLE_KEY);
        const { activeRole } = get();
        const resolvedRole = savedRole ?? activeRole ?? 'runner';
        const session = { token, refreshToken: result.refresh_token ?? null, expiresAt, userId: user.userId, activeRole: resolvedRole };
        set(session);
        seedDefaultTheme(user.defaultTheme);
        // Siembra el cache de perfil con el user que ya vino en la
        // respuesta del login — evita un round-trip extra a getUser
        // apenas loguea (hooks/use-user.js#useUser lee de acá).
        queryClient.setQueryData(['user', user.userId], user);
        await persist(session);
        await setItem(ACTIVE_ROLE_KEY, resolvedRole);
        return { success: true };
      }
      return { success: false, error: 'Credenciales incorrectas.' };
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  register: async (payload) => {
    try {
      await registerService(payload);
      const result = await get().login(payload.email, payload.password);
      if (result.success) {
        // Verificado 2026-07-19 contra el backend real: NO asigna
        // "corredor" automáticamente al registrarse (permissions devolvía
        // roles: [] para un usuario recién creado) — fallback best-effort,
        // logueado si falla en vez de tragarse el error en silencio.
        const { userId } = get();
        await assignRoleService(userId, 'corredor').catch((e) => console.warn('corredor auto-assign failed', e));
        queryClient.invalidateQueries({ queryKey: ['permissions', userId] });
      }
      return result;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  // `targetRoute` es a dónde ir con el rol nuevo; sin él, decide la animación.
  switchRole: async (targetRoute) => {
    // roles ya no vive acá — el gate de "¿tiene rol entrenador?" que
    // antes se resolvía inline con get().roles ahora lo hace el caller
    // (role-switch-toggle.jsx, que ya usa usePermissions() y no llama a
    // switchRole() si no corresponde mostrar el toggle).
    const { activeRole, token, refreshToken, expiresAt, userId } = get();
    const nextRole = activeRole === 'runner' ? 'trainer' : 'runner';
    const target = typeof targetRoute === 'string' ? { targetRoute } : {};
    set({ activeRole: nextRole, roleSwitchAnimating: { from: activeRole, to: nextRole, ...target } });
    await persist({ token, refreshToken, expiresAt, userId, activeRole: nextRole });
    await setItem(ACTIVE_ROLE_KEY, nextRole);
  },

  clearRoleSwitchAnimation: () => set({ roleSwitchAnimating: null }),

  // enterAdminMode/exitAdminMode: a diferencia de switchRole(), no tocan
  // activeRole ni persisten nada — el modo admin es una sesión efímera de
  // UI. El caller (dropdown/drawer) ya verificó hasPlatformAdminRole antes
  // de llamar a esto; acá no se vuelve a chequear (ver RequirePlatformAdmin
  // para el guard real de la ruta).
  enterAdminMode: () => {
    const { activeRole } = get();
    set({ adminModeActive: true, roleSwitchAnimating: { from: activeRole, to: 'admin', targetRoute: '/admin' } });
  },

  exitAdminMode: () => {
    const { activeRole } = get();
    set({ adminModeActive: false, roleSwitchAnimating: { from: 'admin', to: activeRole, targetRoute: '/' } });
  },

  // Corrección reactiva disparada por hooks/use-user.js#useRoleReconciliation
  // cuando activeRole quedó en 'trainer' pero los roles reales no incluyen
  // 'entrenador' — reemplaza la corrección que antes vivía inline en
  // fetchPermissions().
  resetActiveRoleIfInvalid: async () => {
    const { token, refreshToken, expiresAt, userId } = get();
    // Si ya no hay sesión (logout en curso), no tocar el rol persistido:
    // el último rol seleccionado debe sobrevivir para el próximo login.
    if (!token) return;
    set({ activeRole: 'runner' });
    persist({ token, refreshToken, expiresAt, userId, activeRole: 'runner' });
    await setItem(ACTIVE_ROLE_KEY, 'runner');
  },

  logout: async () => {
    const { refreshToken } = get();
    try {
      if (refreshToken) await logoutService(refreshToken);
    } catch {
      // best-effort — igual que persist(), el logout local sigue aunque
      // esto falle (sin red, refresh token ya vencido, etc.)
    }
    const { activeRole } = get();
    await setItem(ACTIVE_ROLE_KEY, activeRole);
    set({
      token: null,
      refreshToken: null,
      expiresAt: null,
      userId: null,
      roleSwitchAnimating: null,
    });
    await removeItem(STORAGE_KEY);
    resetSessionStores();
    // Limpia perfil/permisos (y cualquier otro dominio en cache) — evita
    // que el próximo login muestre por un instante datos del usuario
    // anterior. Consolida acá el caso manual (botón "Cerrar sesión", 3
    // shells) y el caso automático (401 con refresh vencido,
    // services/api.js) en un solo lugar.
    queryClient.clear();
  },

  // Rota el refresh token (POST /auth/refresh) y persiste el par nuevo.
  // Usado por services/api.js cuando una request pega 401 — ver ahí el
  // interceptor que llama a esto antes de reintentar.
  refreshSession: async () => {
    const { refreshToken, activeRole, userId } = get();
    if (!refreshToken) throw new Error('No hay refresh token disponible.');
    const result = await refreshService(refreshToken);
    const expiresAt = result.expires_in ? Date.now() + result.expires_in * 1000 : null;
    set({ token: result.access_token, refreshToken: result.refresh_token, expiresAt });
    await persist({ token: result.access_token, refreshToken: result.refresh_token, expiresAt, activeRole, userId });
    return result.access_token;
  },
}));
