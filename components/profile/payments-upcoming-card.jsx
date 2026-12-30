import { Text, View } from 'react-native';
import { formatArs } from '../../utils/currency.js';
import { formatDueDate, overdueLabel } from '../../utils/payments-summary.js';
import { formatTierName } from '../../utils/tier-name.js';
import { dueTone } from '../../utils/payment-due.js';
import { Button } from '../shared/button.jsx';
import { ErrorState } from '../shared/error-state.jsx';
import { SkeletonBlock } from '../shared/skeleton.jsx';

const ID = 'payments-upcoming';

// Lo que tenés que pagar. La tarjeta es ámbar si algo venció o vence pronto; si
// no, neutra. El color va en la tarjeta entera, no en cada fila.
export function PaymentsUpcomingCard({ items, loading, failed, onRetry, onPay, payingKey, confirmingKey }) {
  if (loading) return <SkeletonBlock className="mb-5" height={120} nativeID={`${ID}-skeleton`} rounded="rounded-2xl" testID={`${ID}-skeleton`} width="100%" />;
  if (failed) return <ErrorState idPrefix={`${ID}-error`} message="No pudimos cargar tus próximos vencimientos." onRetry={onRetry} />;
  if (!items?.length) return null;
  const now = new Date();
  const urgent = items.some((item) => dueTone(item, now) !== 'normal');
  const line = urgent ? 'border-amber-200 dark:border-[#4a3413]' : 'border-line-light dark:border-slate-800';
  return (
    <View className={`mb-5 rounded-2xl border px-4 pb-1.5 pt-4 ${urgent ? 'border-amber-300 bg-amber-50 dark:border-[#4a3413] dark:bg-[#221a0e]' : 'border-line-light bg-surface-light dark:border-slate-800 dark:bg-surface'}`} nativeID={`${ID}-card`} testID={`${ID}-card`}>
      <Text accessibilityRole="header" className="text-base font-bold text-on-light dark:text-white" nativeID={`${ID}-title`} testID={`${ID}-title`}>Para pagar</Text>
      {items.map((item, index) => {
        const id = `${ID}-${item.key}`;
        const name = item.type === 'subscription' ? `Suscripción ${formatTierName(item.title, 'Tier')}` : item.title || 'Equipo';
        const late = overdueLabel(item);
        return (
          <View className={`min-h-[64px] flex-row items-center gap-3 py-2.5 ${index ? `border-t ${line}` : ''}`} key={item.key} nativeID={id} testID={id}>
            <View className="min-w-0 flex-1" nativeID={`${id}-main`} testID={`${id}-main`}>
              <Text className="text-sm font-bold text-on-light dark:text-white" nativeID={`${id}-title`} numberOfLines={2} testID={`${id}-title`}>{name}, cuota {item.installmentNumber}</Text>
              <Text className={`mt-0.5 text-xs ${late ? 'font-semibold text-amber-800 dark:text-amber-400' : 'text-muted-light dark:text-slate-400'}`} nativeID={`${id}-due`} testID={`${id}-due`}>{late ? `${late}, desde el ${formatDueDate(item.dueDate)}` : `Vence el ${formatDueDate(item.dueDate)}`}</Text>
            </View>
            <Text className="text-[15px] font-bold text-on-light dark:text-white" nativeID={`${id}-amount`} style={{ fontVariant: ['tabular-nums'] }} testID={`${id}-amount`}>{formatArs(item.amount)}</Text>
            <Button accessibilityLabel={`Pagar la cuota ${item.installmentNumber} de ${name}`} disabled={confirmingKey === item.key} idPrefix={`${id}-pay`} label={confirmingKey === item.key ? 'Confirmando…' : 'Pagar'} level="warn" loading={payingKey === item.key} onPress={() => onPay(item)} size="sm" />
          </View>
        );
      })}
    </View>
  );
}
