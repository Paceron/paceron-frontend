import { Text, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { BREAKPOINTS } from '../../theme/tokens.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useReceivedPaymentsSummary, useUpcomingPayments } from '../../hooks/use-payment-history.js';
import { useMyInvitations } from '../../hooks/use-invitations.js';
import { usePendingRequestsCount } from '../../hooks/use-join-requests.js';
import { useUser } from '../../hooks/use-user.js';
import { buildHomePending, groupHomePending } from '../../utils/home-pending.js';
import { formatDisplayDate, formatWeekdayLabel } from '../../utils/format-date-display.js';
import { Button } from '../shared/button.jsx';
import { HomeReveal } from './home-reveal.jsx';

// Ámbar lo que tenés que pagar o reacomodar; lo que te deben y lo que espera
// respuesta van en tarjetas neutras, con el ícono en ámbar.
const KIND = {
  pay: { icon: 'credit-card-clock-outline', title: 'Para pagar', box: 'border-amber-300 bg-amber-50 dark:border-[#4a3413] dark:bg-[#221a0e]', line: 'border-amber-200 dark:border-[#4a3413]' },
  owed: { icon: 'cash-clock', title: 'Por cobrar', box: 'border-line-light bg-surface-light dark:border-slate-800 dark:bg-surface', line: 'border-line-light dark:border-slate-800' },
  conflict: { icon: 'calendar-alert', title: 'Horarios que se pisan', box: 'border-amber-300 bg-amber-50 dark:border-[#4a3413] dark:bg-[#221a0e]', line: 'border-amber-200 dark:border-[#4a3413]' },
  answer: { icon: 'account-clock-outline', title: 'Esperan tu respuesta', box: 'border-line-light bg-surface-light dark:border-slate-800 dark:bg-surface', line: 'border-line-light dark:border-slate-800' },
};

// Lo que espera un pago o una respuesta, pegado a la próxima sesión y separado
// por tipo (DESIGN.md, "Inicio"). Sin pendientes no ocupa lugar. `days` llega de
// la pantalla, que ya lo pide.
export function HomePendingCard({ days = [] }) {
  const router = useRouter();
  const colors = useThemeColors();
  const { width } = useWindowDimensions();
  const userId = useAuthStore((s) => s.userId);
  const isTrainer = useAuthStore((s) => s.activeRole) === 'trainer';
  const { user } = useUser(userId);
  const { items: payments } = useUpcomingPayments();
  const { summary } = useReceivedPaymentsSummary({ enabled: isTrainer });
  const { invitations } = useMyInvitations(user?.userId, user?.email);
  const requestsCount = usePendingRequestsCount(isTrainer);
  const groups = groupHomePending(buildHomePending({
    days,
    invitationsCount: invitations.length,
    isTrainer,
    owed: summary?.pendingPeriods?.all ?? null,
    payments,
    requestsCount,
  }));
  if (groups.length === 0) return null;
  const wide = width >= BREAKPOINTS.lg;

  return (
    <HomeReveal delay={20} idPrefix="home-pending-reveal">
      <View accessibilityLabel="Pendientes" className={wide ? 'flex-row flex-wrap gap-4' : 'gap-3'} nativeID="home-pending" testID="home-pending">
        {groups.map((group) => {
          const kind = KIND[group.kind];
          const groupId = `home-pending-group-${group.kind}`;
          return (
            <View
              className={`min-w-0 rounded-2xl border px-4 pb-1.5 pt-3.5 ${kind.box}`}
              key={group.kind}
              nativeID={groupId}
              // Las cuotas traen más texto y botón: con las tres, un poco más de ancho.
              style={wide ? { flexBasis: 260, flexGrow: group.kind === 'pay' && groups.length > 2 ? 1.35 : 1 } : undefined}
              testID={groupId}
            >
              <View className="mb-0.5 flex-row items-center gap-2" nativeID={`${groupId}-header`} testID={`${groupId}-header`}>
                <MaterialCommunityIcons color={colors.warn} name={kind.icon} size={18} />
                <Text accessibilityRole="header" className="flex-1 text-sm font-bold text-on-light dark:text-white" nativeID={`${groupId}-title`} testID={`${groupId}-title`}>{kind.title}</Text>
                {group.items.length > 1 ? <Text className="text-[13px] font-bold text-muted-light dark:text-slate-400" nativeID={`${groupId}-count`} testID={`${groupId}-count`}>{group.items.length}</Text> : null}
              </View>
              {group.items.map((item, index) => {
                const id = `home-pending-${item.key}`;
                return (
                  <View className={`min-h-[60px] flex-row items-center gap-3 py-2 ${index ? `border-t ${kind.line}` : ''}`} key={item.key} nativeID={id} testID={id}>
                    <View className="min-w-0 flex-1" nativeID={`${id}-text`} testID={`${id}-text`}>
                      <Text className="text-sm font-bold text-on-light dark:text-white" nativeID={`${id}-title`} testID={`${id}-title`}>{item.date ? `${formatWeekdayLabel(item.date)} ${formatDisplayDate(item.date)}` : item.title}</Text>
                      <Text className={`mt-0.5 text-xs ${item.overdue ? 'font-semibold text-amber-800 dark:text-amber-400' : 'text-muted-light dark:text-slate-400'}`} nativeID={`${id}-detail`} testID={`${id}-detail`}>{item.detail}</Text>
                    </View>
                    <Button accessibilityLabel={item.actionHint} idPrefix={`${id}-action`} label={item.action} level={item.pay ? 'warn' : 'quiet'} onPress={() => router.push(item.route)} size="sm" />
                  </View>
                );
              })}
            </View>
          );
        })}
      </View>
    </HomeReveal>
  );
}
