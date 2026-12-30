import { useEffect, useMemo, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import { useAuthStore } from '../store/auth-store.js';
import { getAchievementsCatalog, getUserAchievements } from '../services/achievements.js';
import { toAchievementCatalogItemModel, toUserAchievementModel } from '../services/normalizers.js';
import { buildAchievementUnlockMessage } from '../utils/achievement-unlock-message.js';
import { notifySuccess } from '../utils/haptics.js';
import { visibleQueryError } from '../utils/query-state.js';

function joinAchievements(catalog, progressList) {
  const progressById = new Map(progressList.map((p) => [p.achievementId, p]));
  return catalog.map((item) => {
    const progress = progressById.get(item.id);
    return { ...item, count: progress?.count ?? null, hasUnseen: Boolean(progress?.hasUnseen), unlockedAt: progress?.unlockedAt ?? null };
  });
}

// Logros del usuario (Gap 31) -- une catálogo (estático, cacheado
// indefinidamente) con progreso real (por usuario, TanStack Query normal)
// en una sola lista lista para renderizar. Mismo patrón de toast de
// desbloqueo que hooks/use-streaks.js de Spec 1: useRef con el snapshot
// anterior, useEffect comparando, delega el armado del mensaje a una
// función pura.
export function useAchievements() {
  const userId = useAuthStore((s) => s.userId);

  const catalogQuery = useQuery({
    queryKey: ['achievements-catalog'],
    queryFn: () => getAchievementsCatalog().then((dtos) => dtos.map(toAchievementCatalogItemModel)),
    staleTime: Infinity,
    // Sin esto, un logout (que limpia el cache entero vía queryClient.clear()
    // en auth-store.js) revivía esta consulta de inmediato si el componente
    // todavía estaba montado en el instante de la limpieza -- el token ya
    // estaba borrado, así que salía sin Authorization y volvía 401 (reportado
    // 2026-11-12, visible en la consola justo al navegar a /login). La
    // consulta hermana de abajo (progreso por usuario) ya tenía este guard.
    enabled: Boolean(userId),
  });

  const progressQuery = useQuery({
    queryKey: ['achievements', userId],
    queryFn: () => getUserAchievements(userId).then((dtos) => dtos.map(toUserAchievementModel)),
    enabled: Boolean(userId),
  });

  const achievements = useMemo(() => {
    if (!catalogQuery.data || !progressQuery.data) return [];
    return joinAchievements(catalogQuery.data, progressQuery.data);
  }, [catalogQuery.data, progressQuery.data]);

  const previousAchievements = useRef(null);

  useEffect(() => {
    if (!achievements.length) return;
    const message = buildAchievementUnlockMessage(previousAchievements.current, achievements);
    if (message) {
      notifySuccess();
      Toast.show({ type: 'success', ...message });
    }
    previousAchievements.current = achievements;
  }, [achievements]);

  return {
    achievements,
    hasUnseen: achievements.some((a) => a.hasUnseen),
    loading: catalogQuery.isLoading || progressQuery.isLoading,
    error: visibleQueryError(catalogQuery.data, catalogQuery.error) ?? visibleQueryError(progressQuery.data, progressQuery.error),
    refetch: () => Promise.all([catalogQuery.refetch(), progressQuery.refetch()]),
  };
}
