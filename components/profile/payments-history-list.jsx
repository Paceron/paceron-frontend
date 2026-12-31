import { Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { formatArs } from '../../utils/currency.js';
import { paymentsByYear } from '../../utils/payment-due.js';
import { paymentMethodLabel } from '../../utils/payment-method.js';
import { paymentStatusMeta } from '../../utils/payment-status.js';
import { canHaveReceipt } from '../../utils/receipt-html.js';
import { formatTierName } from '../../utils/tier-name.js';
import { IconButton } from '../shared/icon-button.jsx';
import { StatusTag } from '../shared/status-tag.jsx';

const ID = 'payments-history';
const TABULAR = { fontVariant: ['tabular-nums'] };
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const TAG_TONE = { success: 'ok', warning: 'warn', danger: 'danger', neutral: 'neutral' };

const shortDate = (iso) => {
  const date = new Date(iso);
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
};
const conceptOf = (payment) => (payment.type === 'subscription' ? `Plan ${formatTierName(payment.tier?.name, 'Suscripción')}` : payment.team?.name || 'Equipo');

function HistoryItem({ payment, first, busy, onReceipt }) {
  const colors = useThemeColors();
  const id = `${ID}-${payment.id}`;
  const approved = payment.status === 'approved';
  const status = paymentStatusMeta(payment.status, payment.statusGroup);
  const method = paymentMethodLabel(payment.paymentMethodId);
  const details = [shortDate(payment.createdAt), payment.trainer?.fullName, method === '—' ? null : method].filter(Boolean).join(' · ');
  return (
    <View className={`min-h-[64px] flex-row items-center gap-3 py-2.5 ${first ? '' : 'border-t border-line-light dark:border-slate-800'}`} nativeID={id} testID={id}>
      <View className="h-10 w-10 items-center justify-center rounded-xl bg-surface-light-2 dark:bg-surface-2" nativeID={`${id}-icon`} testID={`${id}-icon`}>
        <MaterialCommunityIcons color={approved ? colors.accent : colors.onSurfaceVariant} name={approved ? 'check' : payment.statusGroup === 'pending' ? 'clock-outline' : 'close'} size={20} />
      </View>
      <View className="min-w-0 flex-1" nativeID={`${id}-main`} testID={`${id}-main`}>
        <Text className="text-[15px] font-semibold text-on-light dark:text-white" nativeID={`${id}-title`} numberOfLines={1} testID={`${id}-title`}>{conceptOf(payment)}{payment.installmentNumber ? `, cuota ${payment.installmentNumber}` : ''}</Text>
        <Text className="mt-0.5 text-[13px] text-muted-light dark:text-slate-400" nativeID={`${id}-details`} numberOfLines={1} testID={`${id}-details`}>{details}</Text>
      </View>
      <View className="items-end gap-1" nativeID={`${id}-amount-slot`} testID={`${id}-amount-slot`}>
        <Text className={`text-[15px] font-bold ${approved ? 'text-on-light dark:text-white' : 'text-muted-light dark:text-slate-400'}`} nativeID={`${id}-amount`} style={TABULAR} testID={`${id}-amount`}>{formatArs(payment.amount)}</Text>
        {approved ? null : <StatusTag idPrefix={`${id}-status`} label={status.label} tone={TAG_TONE[status.tone]} />}
      </View>
      {canHaveReceipt(payment)
        ? <IconButton icon="download-outline" idPrefix={`${id}-receipt`} label="Descargar comprobante" loading={busy} onPress={() => onReceipt(payment)} />
        : <View className="w-11" nativeID={`${id}-receipt-gap`} testID={`${id}-receipt-gap`} />}
    </View>
  );
}

// Lo que ya se pagó, por año. Que un pago esté aprobado es lo normal y no lleva
// etiqueta; solo se marca el que quedó en proceso o fue rechazado.
export function PaymentsHistoryItems({ items, partial, onReceipt, receiptBusyId }) {
  return (
    <View className="gap-5" nativeID={ID} testID={ID}>
      {paymentsByYear(items, { partial }).map((group) => (
        <View key={group.year} nativeID={`${ID}-year-${group.year}`} testID={`${ID}-year-${group.year}`}>
          <View className="mb-2 flex-row items-baseline justify-between gap-3 px-1" nativeID={`${ID}-year-${group.year}-head`} testID={`${ID}-year-${group.year}-head`}>
            <Text accessibilityRole="header" className="text-base font-bold text-on-light dark:text-white" nativeID={`${ID}-year-${group.year}-title`} testID={`${ID}-year-${group.year}-title`}>{group.year}</Text>
            {group.total ? <Text className="text-[13px] text-muted-light dark:text-slate-400" nativeID={`${ID}-year-${group.year}-total`} style={TABULAR} testID={`${ID}-year-${group.year}-total`}>Pagaste {formatArs(group.total)}</Text> : null}
          </View>
          <View className="rounded-2xl border border-line-light bg-surface-light px-4 py-1 dark:border-slate-800 dark:bg-surface" nativeID={`${ID}-year-${group.year}-card`} testID={`${ID}-year-${group.year}-card`}>
            {group.items.map((payment, index) => <HistoryItem busy={receiptBusyId === payment.id} first={index === 0} key={payment.id} onReceipt={onReceipt} payment={payment} />)}
          </View>
        </View>
      ))}
    </View>
  );
}
