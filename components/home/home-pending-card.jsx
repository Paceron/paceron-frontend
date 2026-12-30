import { Text, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { BREAKPOINTS } from '../../theme/tokens.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useUpcomingPayments } from '../../hooks/use-payment-history.js';
import { useMyInvitations } from '../../hooks/use-invitations.js';
import { usePendingRequestsCount } from '../../hooks/use-join-requests.js';
import { useUser } from '../../hooks/use-user.js';
import { buildHomePending } from '../../utils/home-pending.js';
import { Button } from '../shared/button.jsx';
import { HomeReveal } from './home-reveal.jsx';

// Todo lo que espera un pago o una respuesta, en un solo bloque ámbar pegado a
// la próxima sesión (DESIGN.md, "Inicio"). Sin pendientes no ocupa lugar.
// `trainerKpis` llega de la pantalla, que ya lo pide para el resumen.
export function HomePendingCard({ trainerKpis = null }) {
  const router = useRouter();
  const colors = useThemeColors();
  const { width } = useWindowDimensions();
  const userId = useAuthStore((s) => s.userId);
  const isTrainer = useAuthStore((s) => s.activeRole) === 'trainer';
  const { user } = useUser(userId);
  const { items: payments } = useUpcomingPayments();
  const { invitations } = useMyInvitations(user?.userId, user?.email);
  const requestsCount = usePendingRequestsCount(isTrainer);
  const items = buildHomePending({
    invitationsCount: invitations.length,
    isTrainer,
    owed: isTrainer ? trainerKpis?.collections : null,
    payments,
    requestsCount,
  });
  if (items.length === 0) return null;
  const columns = width >= BREAKPOINTS.lg;

  return (
    <HomeReveal delay={20} idPrefix="home-pending-reveal">
      <View className="rounded-2xl border border-amber-300 bg-amber-50 px-4 pb-2 pt-3.5 dark:border-[#4a3413] dark:bg-[#221a0e]" nativeID="home-pending" testID="home-pending">
        <View className="mb-1 flex-row items-center gap-2" nativeID="home-pending-header" testID="home-pending-header">
          <MaterialCommunityIcons color={colors.warn} name="alert-outline" size={18} />
          <Text accessibilityRole="header" className="text-sm font-bold text-amber-700 dark:text-amber-400" nativeID="home-pending-title" testID="home-pending-title">
            {items.length === 1 ? '1 pendiente' : `${items.length} pendientes`}
          </Text>
        </View>
        <View className={columns ? 'flex-row flex-wrap' : ''} nativeID="home-pending-list" testID="home-pending-list">
          {items.map((item, index) => {
            const id = `home-pending-${item.key}`;
            return (
              <View
                className={`min-h-[62px] flex-row items-center gap-3 py-2 ${columns ? 'w-1/2 pr-6' : ''} ${index >= (columns ? 2 : 1) ? 'border-t border-amber-200 dark:border-[#4a3413]' : ''}`}
                key={item.key}
                nativeID={id}
                testID={id}
              >
                <View className="min-w-0 flex-1" nativeID={`${id}-text`} testID={`${id}-text`}>
                  <Text className="text-sm font-bold text-on-light dark:text-white" nativeID={`${id}-title`} testID={`${id}-title`}>{item.title}</Text>
                  <Text className="mt-0.5 text-xs text-on-light dark:text-slate-300" nativeID={`${id}-detail`} testID={`${id}-detail`}>{item.detail}</Text>
                </View>
                <Button
                  accessibilityLabel={item.actionHint}
                  idPrefix={`${id}-action`}
                  label={item.action}
                  level={item.pay ? 'warn' : 'quiet'}
                  onPress={() => router.push(item.route)}
                  size="sm"
                />
              </View>
            );
          })}
        </View>
      </View>
    </HomeReveal>
  );
}
