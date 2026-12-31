import { Text, View } from 'react-native';
import { STATUS_FILTER_OPTIONS } from '../../utils/payment-status.js';
import { PAYMENT_TYPE_FILTER_OPTIONS } from '../../utils/payment-method.js';
import { ResponsiveSelectField } from '../forms/responsive-select-field.jsx';
import { FilterPanel } from '../shared/filter-panel.jsx';
import { CalendarDateField } from '../forms/calendar-date-field.jsx';

// Encabeza la lista y le deja el botón de filtros al lado.
const ListTitle = ({ id, children }) => <Text accessibilityRole="header" className="text-base font-bold text-on-light dark:text-white" nativeID={id} testID={id}>{children}</Text>;

// Filtros de la lista de cobros. Los equipos salen del resumen (by_team) y los
// corredores de `payers` (ambos del historial completo), así se ofrecen solo
// opciones que existen. El valor '' es "todos": lo pone el placeholder del
// select, que además trae su botón de limpiar.
//
// Las fechas se manejan en DD/MM/AAAA (el formato de CalendarDateField) y la
// pantalla las convierte a ISO antes de pedirlas. "Desde" y "Hasta" son
// inclusivos; si solo se completa uno, se filtra por ese extremo.
export function PaymentsFilters({
  teams,
  teamId,
  status,
  payerId,
  payers = [],
  dateFrom,
  dateTo,
  onChangeTeam,
  onChangeStatus,
  onChangePayer,
  onChangeDateFrom,
  onChangeDateTo,
  isWide,
}) {
  const teamOptions = teams.map((t) => ({ id: t.teamId, name: t.teamName || 'Equipo eliminado' }));
  const payerOptions = payers.map((p) => ({ id: p.id, name: p.fullName || p.email || 'Corredor' }));
  // Todos los filtros miden lo mismo: una fila de cinco columnas iguales en
  // web ancha. Antes los dos campos de fecha caían en una segunda fila y se
  // estiraban al 50 %, mientras los selects quedaban a un tercio.
  const fieldStyle = isWide ? { flex: 1, minWidth: 150 } : { width: '100%' };
  const count = [teamId, payerId, status, dateFrom, dateTo].filter(Boolean).length;
  const clear = () => [onChangeTeam, onChangePayer, onChangeStatus, onChangeDateFrom, onChangeDateTo].forEach((set) => set(''));

  return (
    <FilterPanel count={count} idPrefix="payments-filters" lead={<ListTitle id="payments-filters-title">Cobros recibidos</ListTitle>} onClear={clear}>
      <View nativeID="payments-filters-team" style={fieldStyle} testID="payments-filters-team">
        <ResponsiveSelectField className="mb-0" hideErrorRow label="Equipo" onChange={onChangeTeam} options={teamOptions} placeholder="Todos" value={teamId} />
      </View>
      <View nativeID="payments-filters-payer" style={fieldStyle} testID="payments-filters-payer">
        <ResponsiveSelectField className="mb-0" hideErrorRow label="Corredor" onChange={onChangePayer} options={payerOptions} placeholder="Todos" value={payerId} />
      </View>
      <View nativeID="payments-filters-status" style={fieldStyle} testID="payments-filters-status">
        <ResponsiveSelectField className="mb-0" hideErrorRow label="Estado" onChange={onChangeStatus} options={STATUS_FILTER_OPTIONS} placeholder="Todos" value={status} />
      </View>
      <View nativeID="payments-filters-date-from" style={fieldStyle} testID="payments-filters-date-from">
        <CalendarDateField
          hideErrorRow
          idPrefix="payments-filters-date-from"
          label="Desde"
          maximumDate={dateTo || undefined}
          onChange={onChangeDateFrom}
          value={dateFrom}
        />
      </View>
      <View nativeID="payments-filters-date-to" style={fieldStyle} testID="payments-filters-date-to">
        <CalendarDateField
          hideErrorRow
          idPrefix="payments-filters-date-to"
          label="Hasta"
          minimumDate={dateFrom || undefined}
          onChange={onChangeDateTo}
          value={dateTo}
        />
      </View>
    </FilterPanel>
  );
}

// Filtros del historial propio: tipo (suscripción / pago a entrenador) y estado.
// `showSubscriptions` es false para el perfil corredor: no tiene tiers, así que
// ofrecer ese filtro solo llevaría a una lista vacía.
export function PaymentsHistoryFilters({ type, status, onChangeType, onChangeStatus, isWide, showSubscriptions = true }) {
  const typeOptions = showSubscriptions
    ? PAYMENT_TYPE_FILTER_OPTIONS
    : PAYMENT_TYPE_FILTER_OPTIONS.filter((option) => option.id !== 'subscription');
  return (
    <FilterPanel count={[type, status].filter(Boolean).length} idPrefix="payments-history-filters" lead={<ListTitle id="payments-history-filters-title">Pagos hechos</ListTitle>} onClear={() => { onChangeType(''); onChangeStatus(''); }}>
      <View nativeID="payments-history-filters-type" style={isWide ? { flex: 1 } : { width: '100%' }} testID="payments-history-filters-type">
        <ResponsiveSelectField className="mb-0" hideErrorRow label="Tipo" onChange={onChangeType} options={typeOptions} placeholder="Todos los tipos" value={type} />
      </View>
      <View nativeID="payments-history-filters-status" style={isWide ? { flex: 1 } : { width: '100%' }} testID="payments-history-filters-status">
        <ResponsiveSelectField className="mb-0" hideErrorRow label="Estado del pago" onChange={onChangeStatus} options={STATUS_FILTER_OPTIONS} placeholder="Todos los estados" value={status} />
      </View>
    </FilterPanel>
  );
}
