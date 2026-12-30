import { useState } from 'react';
import { getRoutesByRole } from '../routes/catalog.js';
import { useAuthStore } from '../store/auth-store.js';
import { getUserInitials } from '../utils/user-initials.js';
import { useGamificationBadge } from './use-gamification-badge.js';
import { useMyInvitations } from './use-invitations.js';
import { useUnreadNotifications } from './use-notifications.js';
import { usePendingRequestsCount } from './use-join-requests.js';
import { usePermissions, useUser } from './use-user.js';

// Lo que necesitan los tres shells (barra lateral, web angosta y app nativa)
// para dibujar la navegación. Vive acá para que no se desincronicen entre sí.
export function useShellContext() {
  const userId = useAuthStore((s) => s.userId);
  // activeRole y no el rol asignado: el menú sigue al rol que se está viendo.
  const activeRole = useAuthStore((s) => s.activeRole);
  const switchRole = useAuthStore((s) => s.switchRole);
  const { user } = useUser(userId);
  const { roles } = usePermissions(userId);
  const isTrainer = activeRole === 'trainer';
  const hasTrainerRole = roles.some((r) => r.name === 'entrenador');
  const showAdmin = roles.some((r) => r.name === 'admin');
  const { invitations } = useMyInvitations(user?.userId, user?.email);
  const pendingRequests = usePendingRequestsCount(isTrainer);
  const unread = useUnreadNotifications();
  const { hasUnseen: hasUnseenAchievements } = useGamificationBadge();
  const [totpGateVisible, setTotpGateVisible] = useState(false);

  return {
    // Se basa en la sesión, no en el perfil, que todavía puede estar cargando.
    isGuest: !userId,
    userId,
    user,
    userInitials: user ? getUserInitials(user) : '',
    roleLabel: isTrainer ? 'Entrenador' : 'Corredor',
    otherRoleLabel: hasTrainerRole ? (isTrainer ? 'corredor' : 'entrenador') : null,
    onSwitchRole: switchRole,
    // Notificaciones no va en la lista: tiene su lugar fijo.
    routes: getRoutesByRole(activeRole).filter((route) => route.name !== 'notifications'),
    // Cuenta los dos roles: lo que espera en el otro también se tiene que ver.
    hasUnread: unread.total > 0 || (isTrainer ? pendingRequests : invitations.length) > 0,
    // Rachas, logros y competencias son para corredores: ocultas para el
    // entrenador a propósito (pedido real, 2026-10-15).
    showAchievements: activeRole === 'runner',
    hasUnseenAchievements,
    showAdmin,
    // El modal decide adentro si hace falta el alta del segundo factor o solo
    // verificarlo (D9, modulo-administrador-sistema).
    onOpenAdmin: () => setTotpGateVisible(true),
    totpGate: {
      visible: totpGateVisible,
      onCancel: () => setTotpGateVisible(false),
      onVerified: () => {
        setTotpGateVisible(false);
        useAuthStore.getState().enterAdminMode();
      },
    },
  };
}
