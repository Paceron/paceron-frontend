import { useState } from 'react';
import { Text, View } from 'react-native';
import { formatArs } from '../../utils/currency.js';
import { formatDueDate } from '../../utils/payments-summary.js';
import { SectionCard } from '../forms/section-card.jsx';
import { Button } from '../shared/button.jsx';

const TABULAR = { fontVariant: ['tabular-nums'] };
const PREVIEW = 6;

// Quién te debe: primero lo vencido, de cualquier mes, y después lo que vence en
// lo que queda de este. Los importes van en neto; sin neto conocido, un guion.
export function PaymentsDueCard({ dueThisMonth, overdue }) {
  const [all, setAll] = useState(false);
  const rows = [
    ...(overdue?.items ?? []).map((item) => ({ ...item, late: true })),
    ...(dueThisMonth?.items ?? []).map((item) => ({ ...item, late: false })),
  ];
  if (rows.length === 0) return null;
  const shown = all ? rows : rows.slice(0, PREVIEW);
  const total = (overdue?.netAmount ?? 0) + (dueThisMonth?.netAmount ?? 0);
  return (
    <SectionCard scope="payments-due-card" title="Por cobrar">
      <Text className="-mt-3 mb-1 text-[13px] text-muted-light dark:text-slate-400" nativeID="payments-due-card-total" testID="payments-due-card-total">{`${rows.length} ${rows.length === 1 ? 'cuota' : 'cuotas'}, ${formatArs(total)} netos`}</Text>
      {shown.map((item, index) => {
        const id = `payments-due-card-item-${item.key}`;
        return (
          <View className={`min-h-[56px] flex-row items-center gap-3 py-2 ${index ? 'border-t border-line-light dark:border-slate-800' : ''}`} key={item.key} nativeID={id} testID={id}>
            <View className="min-w-0 flex-1" nativeID={`${id}-main`} testID={`${id}-main`}>
              <Text className="text-sm font-bold text-on-light dark:text-white" nativeID={`${id}-payer`} numberOfLines={1} testID={`${id}-payer`}>{item.payerName || 'Corredor'}</Text>
              <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${id}-team`} numberOfLines={1} testID={`${id}-team`}>{item.teamName || 'Equipo'}, cuota {item.installmentNumber}</Text>
              <Text className={`text-xs ${item.late ? 'font-semibold text-amber-800 dark:text-amber-400' : 'text-muted-light dark:text-slate-400'}`} nativeID={`${id}-due`} testID={`${id}-due`}>{item.late ? 'Venció' : 'Vence'} el {formatDueDate(item.dueDate)}</Text>
            </View>
            <Text className="text-sm font-semibold text-on-light dark:text-white" nativeID={`${id}-amount`} style={TABULAR} testID={`${id}-amount`}>{item.netAmount == null ? '—' : formatArs(item.netAmount)}</Text>
          </View>
        );
      })}
      {rows.length > PREVIEW ? <Button className="mt-2 self-start" idPrefix="payments-due-card-toggle" label={all ? 'Ver menos' : `Ver las ${rows.length}`} onPress={() => setAll((v) => !v)} size="sm" /> : null}
    </SectionCard>
  );
}
