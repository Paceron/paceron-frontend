import { Text, View } from 'react-native';
import { StatusTag } from '../shared/status-tag.jsx';
import { formatArs } from '../../utils/currency.js';
import { formatDMY } from '../../utils/datetime-parts.js';
import { paymentStatusMeta } from '../../utils/payment-status.js';
import { receiptConcept } from '../../utils/receipt-html.js';

const TABULAR = { fontVariant: ['tabular-nums'] };
const TAG_TONE = { success: 'ok', warning: 'warn', danger: 'danger', neutral: 'neutral' };

// Aprobado es lo normal: punto y texto. Lo que se destaca es lo demás.
function StatusBadge({ status, statusGroup, id }) {
  const meta = paymentStatusMeta(status, statusGroup);
  return <StatusTag idPrefix={`${id}-status-tag`} label={meta.label} tone={TAG_TONE[meta.tone]} />;
}

const RECEIVED_AMOUNT_COLUMN = {
  key: 'amount',
  label: 'Neto',
  align: 'right',
  hint: {
    title: 'Monto neto',
    description: 'Corresponde a lo que recibís por cada cuota: el importe abonado por el corredor (monto bruto) menos la comisión de Paceron, que corresponde al 5% del monto bruto.\n\nMonto neto = monto bruto − comisión de Paceron (5% del monto bruto).\n\nEste monto no contempla impuestos, retenciones ni comisiones de procesamiento de pagos que puedan aplicarse posteriormente.',
  },
};

export const RECEIVED_COLUMNS = [
  { key: 'date', label: 'Fecha', flex: 1.1 },
  { key: 'payer', label: 'Corredor', flex: 2 },
  { key: 'team', label: 'Equipo', flex: 1.7 },
  { key: 'detail', label: 'Detalle', flex: 1 },
  { key: 'status', label: 'Estado', flex: 1.2 },
  { ...RECEIVED_AMOUNT_COLUMN, flex: 1.2 },
];

export const RECEIVED_COLUMNS_NARROW = [
  { key: 'date', label: 'Fecha', flex: 0.8 },
  { key: 'payer', label: 'Corredor', flex: 1.7 },
  { key: 'status', label: 'Estado', flex: 1.35 },
  { ...RECEIVED_AMOUNT_COLUMN, flex: 1.4 },
];

function Cell({ column, id, children }) {
  return (
    <View nativeID={`${id}-${column.key}`} style={{ flex: column.flex, alignItems: column.align === 'right' ? 'flex-end' : 'flex-start' }} testID={`${id}-${column.key}`}>
      {children}
    </View>
  );
}

function CellText({ id, children, strong = false, muted = false, compact = false, lines = 1 }) {
  const tone = muted ? 'text-muted-light dark:text-slate-400' : strong ? 'font-semibold text-on-light dark:text-white' : 'text-on-light dark:text-slate-200';
  return (
    <Text className={`${compact ? 'text-xs' : 'text-sm'} ${tone}`} nativeID={id} numberOfLines={lines} style={TABULAR} testID={id}>
      {children}
    </Text>
  );
}

function WideRow({ id, columns, content, compact = false }) {
  return (
    <View className={`flex-row items-center border-b border-line-light dark:border-slate-800 ${compact ? 'gap-2 px-3 py-2.5' : 'gap-3 px-4 py-3'}`} nativeID={id} testID={id}>
      {columns.map((column) => (
        <Cell key={column.key} column={column} id={id}>{content[column.key]}</Cell>
      ))}
    </View>
  );
}

// El neto lo calcula el backend; si no vino, "—" y no un monto inventado.
function NetAmount({ payment, id, compact = false }) {
  if (payment.netAmount === null) return <CellText compact={compact} id={`${id}-amount-text`} muted>—</CellText>;
  return <CellText compact={compact} id={`${id}-amount-text`} strong>{formatArs(payment.netAmount, { decimals: 2 })}</CellText>;
}

function ReceivedRow({ payment, isWide, id, date }) {
  const payer = payment.payer?.fullName || 'Corredor';
  const team = payment.team?.name || 'Equipo eliminado';
  // Mismo detalle que la tabla de pagos: equipo + número de cuota.
  const detail = payment.installmentNumber ? `Cuota ${payment.installmentNumber}` : receiptConcept(payment);
  const status = <StatusBadge id={id} status={payment.status} statusGroup={payment.statusGroup} />;
  if (isWide) {
    return (
      <WideRow
        columns={RECEIVED_COLUMNS}
        content={{
          date: <CellText id={`${id}-date-text`}>{date}</CellText>,
          payer: <CellText id={`${id}-payer-text`} strong>{payer}</CellText>,
          team: <CellText id={`${id}-team-text`}>{team}</CellText>,
          detail: <CellText id={`${id}-detail-text`} lines={2}>{detail}</CellText>,
          status,
          amount: <NetAmount id={id} payment={payment} />,
        }}
        id={id}
      />
    );
  }
  return (
    <WideRow
      columns={RECEIVED_COLUMNS_NARROW}
      compact
      content={{
        date: <CellText compact id={`${id}-date-text`}>{date}</CellText>,
        payer: (
          <View className="w-full" nativeID={`${id}-payer`} testID={`${id}-payer`}>
            <CellText compact id={`${id}-payer-text`} strong>{payer}</CellText>
            <Text className="text-[11px] text-muted-light dark:text-slate-400" nativeID={`${id}-detail-text`} numberOfLines={1} testID={`${id}-detail-text`}>{detail}</Text>
          </View>
        ),
        status,
        amount: <NetAmount compact id={id} payment={payment} />,
      }}
      id={id}
    />
  );
}

export function PaymentRow({ payment, isWide }) {
  const id = `payment-row-${payment.id}`;
  // En angosto no entra el año: la lista ya va de lo más nuevo a lo más viejo.
  const full = formatDMY(new Date(payment.createdAt));
  return <ReceivedRow date={isWide ? full : full.slice(0, 5)} id={id} isWide={isWide} payment={payment} />;
}
