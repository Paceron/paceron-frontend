import { Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { formatArs } from '../../utils/currency.js';
import { dueTone, dueWhen, owedSummary } from '../../utils/payment-due.js';
import { formatTierName } from '../../utils/tier-name.js';
import { Button } from '../shared/button.jsx';
import { ErrorState } from '../shared/error-state.jsx';
import { PersonAvatar } from '../shared/person-avatar.jsx';
import { SkeletonBlock } from '../shared/skeleton.jsx';

const ID = 'payments-owed';
const TABULAR = { fontVariant: ['tabular-nums'] };

// Lo que hay que pagar y hasta cuándo. La respuesta va arriba, en el verde; cada
// cuota abajo, con su botón. Solo la más urgente lleva la acción principal.
export function PaymentsOwedCard({ items, loading, failed, onRetry, onPay, payingKey, confirmingKey }) {
  if (loading) return <SkeletonBlock className="mb-5" height={210} nativeID={`${ID}-skeleton`} rounded="rounded-2xl" testID={`${ID}-skeleton`} width="100%" />;
  if (failed) return <ErrorState idPrefix={`${ID}-error`} message="No pudimos cargar lo que tenés para pagar." onRetry={onRetry} />;
  const now = new Date();
  const summary = owedSummary(items, now);
  return (
    <View className="mb-5 overflow-hidden rounded-2xl border border-line-light bg-surface-light dark:border-slate-800 dark:bg-surface" nativeID={ID} testID={ID}>
      <View className="flex-row items-center gap-4 bg-hero p-5" nativeID={`${ID}-hero`} testID={`${ID}-hero`}>
        <View className="min-w-0 flex-1" nativeID={`${ID}-hero-text`} testID={`${ID}-hero-text`}>
          <Text accessibilityRole="header" className={summary.amount === null ? 'text-[22px] font-bold leading-7 text-on-hero' : 'text-sm text-on-hero'} nativeID={`${ID}-label`} testID={`${ID}-label`}>{summary.label}</Text>
          {summary.amount === null ? null : <Text className="mt-0.5 text-[40px] font-extrabold leading-[48px] text-on-hero" nativeID={`${ID}-amount`} style={[TABULAR, { letterSpacing: -1 }]} testID={`${ID}-amount`}>{formatArs(summary.amount)}</Text>}
          <Text className="mt-1 text-[13px] leading-[18px] text-muted-hero" nativeID={`${ID}-detail`} testID={`${ID}-detail`}>{summary.detail}</Text>
        </View>
        <View className="h-12 w-12 items-center justify-center rounded-full bg-hero-2" nativeID={`${ID}-icon`} testID={`${ID}-icon`}>
          <MaterialCommunityIcons color={summary.tone === 'ok' ? '#8cc63e' : '#fcd34d'} name={summary.tone === 'ok' ? 'check-bold' : 'calendar-alert'} size={24} />
        </View>
      </View>
      {items?.length ? (
        <View className="px-4 py-1" nativeID={`${ID}-list`} testID={`${ID}-list`}>
          {items.map((item, index) => {
            const id = `${ID}-${item.key}`;
            const name = item.type === 'subscription' ? `Plan ${formatTierName(item.title, 'Suscripción')}` : item.title || 'Equipo';
            const confirming = confirmingKey === item.key;
            return (
              <View className={`flex-row items-center gap-3 py-3 ${index ? 'border-t border-line-light dark:border-slate-800' : ''}`} key={item.key} nativeID={id} testID={id}>
                <PersonAvatar idPrefix={`${id}-avatar`} name={name} size={40} />
                <View className="min-w-0 flex-1" nativeID={`${id}-main`} testID={`${id}-main`}>
                  <Text className="text-[15px] font-bold text-on-light dark:text-white" nativeID={`${id}-title`} numberOfLines={1} testID={`${id}-title`}>{name}</Text>
                  <Text className="text-[13px] text-muted-light dark:text-slate-400" nativeID={`${id}-installment`} testID={`${id}-installment`}>Cuota {item.installmentNumber}, {formatArs(item.amount)}</Text>
                  {items.length === 1 && summary.tone === 'due' ? null : <Text className={`text-[13px] ${dueTone(item, now) === 'normal' ? 'text-muted-light dark:text-slate-400' : 'font-semibold text-amber-800 dark:text-amber-400'}`} nativeID={`${id}-due`} testID={`${id}-due`}>{dueWhen(item, now)}</Text>}
                </View>
                <Button accessibilityLabel={`Pagar la cuota ${item.installmentNumber} de ${name}`} disabled={confirming} idPrefix={`${id}-pay`} label={confirming ? 'Confirmando…' : 'Pagar'} level={index === 0 ? 'primary' : 'tonal'} loading={payingKey === item.key} onPress={() => onPay(item)} />
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}
