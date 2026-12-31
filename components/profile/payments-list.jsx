import { Text, View } from 'react-native';
import { SkeletonBlock } from '../shared/skeleton.jsx';
import { Button } from '../shared/button.jsx';
import { ErrorState } from '../shared/error-state.jsx';
import { PaymentsHistoryItems } from './payments-history-list.jsx';
import { InfoHint } from '../dashboard/info-hint.jsx';
import { PaymentRow, RECEIVED_COLUMNS, RECEIVED_COLUMNS_NARROW } from './payment-row.jsx';

const EMPTY_TEXT = {
  received: 'Todavía no hay cobros para mostrar.',
  history: 'Todavía no hay pagos para mostrar.',
};

const FILTERED_EMPTY_TEXT = {
  received: 'No hay cobros con estos filtros.',
  history: 'No hay pagos con estos filtros.',
};

// Lista paginada. Los cobros van en tabla (en angosto con menos columnas, ver
// payment-row.jsx); los pagos propios, agrupados por año.
export function PaymentsList({ variant, items, hasMore, loadMore, loading, loadingMore, failed, onRetry, isWide, onReceipt, receiptBusyId, onClearFilters }) {
  const scope = `payments-list-${variant}`;

  if (loading) {
    return (
      <View className="gap-2" nativeID={`${scope}-loading`} testID={`${scope}-loading`}>
        {[0, 1, 2, 3].map((i) => (
          <SkeletonBlock key={i} height={56} nativeID={`${scope}-skeleton-${i}`} rounded="rounded-xl" testID={`${scope}-skeleton-${i}`} />
        ))}
      </View>
    );
  }

  if (failed) return <ErrorState idPrefix={`${scope}-error`} message="No pudimos cargar la lista." onRetry={onRetry} />;

  if (!items.length) {
    return (
      <View className="items-center rounded-2xl border border-line-light bg-surface-light px-4 py-8 dark:border-slate-800 dark:bg-surface" nativeID={`${scope}-empty`} testID={`${scope}-empty`}>
        <Text className="text-center text-sm text-muted-light dark:text-slate-400" nativeID={`${scope}-empty-label`} testID={`${scope}-empty-label`}>{onClearFilters ? FILTERED_EMPTY_TEXT[variant] : EMPTY_TEXT[variant]}</Text>
        {onClearFilters ? <Button className="mt-3" idPrefix={`${scope}-empty-clear`} label="Limpiar filtros" onPress={onClearFilters} size="sm" /> : null}
      </View>
    );
  }

  const more = hasMore ? <Button className="mt-3 self-center" idPrefix={`${scope}-load-more`} label="Cargar más" loading={loadingMore} onPress={loadMore} /> : null;
  if (variant === 'history') {
    return (
      <View nativeID={scope} testID={scope}>
        <PaymentsHistoryItems items={items} onReceipt={onReceipt} partial={hasMore || Boolean(onClearFilters)} receiptBusyId={receiptBusyId} />
        {more}
      </View>
    );
  }

  const columns = isWide ? RECEIVED_COLUMNS : RECEIVED_COLUMNS_NARROW;
  const compact = !isWide;

  return (
    <View nativeID={scope} testID={scope}>
      <View className="overflow-hidden rounded-2xl border border-line-light bg-surface-light dark:border-slate-800 dark:bg-surface" nativeID={`${scope}-card`} testID={`${scope}-card`}>
        <View className={`flex-row border-b border-line-light dark:border-slate-800 ${compact ? 'gap-2 px-3 py-2' : 'gap-3 px-4 py-2.5'}`} nativeID={`${scope}-header`} testID={`${scope}-header`}>
          {columns.map((column) => (
            <View key={column.key} className={`flex-row items-center gap-1 ${column.align === 'right' ? 'justify-end' : 'justify-start'}`} nativeID={`${scope}-header-${column.key}`} style={{ flex: column.flex }} testID={`${scope}-header-${column.key}`}>
              <Text className={`font-semibold text-muted-light dark:text-slate-400 text-xs`} nativeID={`${scope}-header-${column.key}-label`} testID={`${scope}-header-${column.key}-label`}>
                {column.label}
              </Text>
              {column.hint ? (
                <InfoHint description={column.hint.description} id={`${scope}-header-${column.key}-hint`} openOnPress title={column.hint.title} />
              ) : null}
            </View>
          ))}
        </View>
        {items.map((payment) => (
          <PaymentRow key={payment.id} isWide={isWide} payment={payment} />
        ))}
      </View>

      {more}
    </View>
  );
}
