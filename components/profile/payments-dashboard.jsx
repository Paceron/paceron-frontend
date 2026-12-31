import { useState } from 'react';
import { Text, View } from 'react-native';
import {
  amountFor,
  DEFAULT_RECEIVED_KPI_PERIOD,
  formatInstallmentCount,
  formatMonthLong,
  monthOverMonthTileContent,
  monthTileContent,
  periodTileContent,
  RECEIVED_KPI_PERIODS,
  selectCurrentAndPrevious,
  toChartPoints,
  windowRange,
} from '../../utils/payments-summary.js';
import { formatArs } from '../../utils/currency.js';
import { InfoHint } from '../dashboard/info-hint.jsx';
import { ResponsiveSelectField } from '../forms/responsive-select-field.jsx';
import { SectionCard } from '../forms/section-card.jsx';
import { ErrorState } from '../shared/error-state.jsx';
import { IconButton } from '../shared/icon-button.jsx';
import { ProgressBar } from '../shared/progress-bar.jsx';
import { SkeletonBlock } from '../shared/skeleton.jsx';
import { PaymentsMonthlyChart } from './payments-monthly-chart.jsx';

// Todo el tablero va en neto: es lo que el entrenador recibe.
const MODE = 'net';
const CHANGE_TEXT = { up: (v) => `${v} más que`, down: (v) => `${v} menos que`, flat: () => 'igual que' };
const TABULAR = { fontVariant: ['tabular-nums'] };

function HeroFigure({ id, label, value, hint, tone = 'text-on-hero' }) {
  return (
    <View nativeID={`payments-hero-${id}`} testID={`payments-hero-${id}`}>
      <Text className="text-[13px] text-on-hero" nativeID={`payments-hero-${id}-label`} testID={`payments-hero-${id}-label`}>{label}</Text>
      <Text className={`mt-0.5 text-xl font-bold ${tone}`} nativeID={`payments-hero-${id}-value`} style={TABULAR} testID={`payments-hero-${id}-value`}>{value}</Text>
      <Text className="mt-0.5 text-xs text-muted-hero" nativeID={`payments-hero-${id}-hint`} testID={`payments-hero-${id}-hint`}>{hint}</Text>
    </View>
  );
}

// Lo cobrado este mes manda; lo adeudado y lo rechazado comparten el selector de
// período, que está al lado para que se entienda qué cambia.
export function PaymentsHero({ summary, loading, failed, onRetry, isWide }) {
  const [period, setPeriod] = useState(DEFAULT_RECEIVED_KPI_PERIOD);
  if (loading) return <SkeletonBlock className="mb-5" height={150} nativeID="payments-hero-loading" rounded="rounded-2xl" testID="payments-hero-loading" width="100%" />;
  if (failed || !summary) return <ErrorState idPrefix="payments-hero-error" message="No pudimos cargar el resumen de tus cobros." onRetry={onRetry} />;
  const { current, previous } = selectCurrentAndPrevious(summary.monthly);
  const month = monthTileContent(current, MODE);
  const change = monthOverMonthTileContent(current, previous, MODE);
  const owed = periodTileContent(summary.pendingPeriods?.[period]);
  const rejected = periodTileContent(summary.rejectedPeriods?.[period]);
  return (
    <View className={`mb-5 gap-5 rounded-2xl bg-hero p-5 ${isWide ? 'flex-row items-center' : ''}`} nativeID="payments-hero" testID="payments-hero">
      <View className={isWide ? 'min-w-0 flex-1' : ''} nativeID="payments-hero-month" testID="payments-hero-month">
        <Text className="text-[13px] text-on-hero" nativeID="payments-hero-month-label" testID="payments-hero-month-label">Cobrado en {formatMonthLong(current?.month)}, neto</Text>
        <Text className="mt-1 text-[38px] font-extrabold leading-[44px] text-on-hero" nativeID="payments-hero-month-value" numberOfLines={1} style={TABULAR} testID="payments-hero-month-value">{month.value}</Text>
        <Text className="mt-1 text-[13px] text-muted-hero" nativeID="payments-hero-month-hint" testID="payments-hero-month-hint">{month.hint}{previous && CHANGE_TEXT[change.direction] ? `, ${CHANGE_TEXT[change.direction](change.value.replace(/^[+-]/, ''))} en ${formatMonthLong(previous.month)}` : ''}</Text>
      </View>
      <View className={`gap-5 border-line-hero ${isWide ? 'flex-row items-center border-l pl-6' : 'border-t pt-4'}`} nativeID="payments-hero-periods" testID="payments-hero-periods">
        <View className="flex-row gap-8" nativeID="payments-hero-figures" testID="payments-hero-figures">
          <HeroFigure hint={owed.hint} id="owed" label="Adeudado" tone="text-amber-400" value={owed.value} />
          <HeroFigure hint={rejected.hint} id="rejected" label="Rechazado" value={rejected.value} />
        </View>
        <View className={isWide ? 'w-44' : ''} nativeID="payments-hero-period" testID="payments-hero-period">
          <ResponsiveSelectField className="mb-0" hideErrorRow hideLabel label="Período de lo adeudado y rechazado" onChange={setPeriod} options={RECEIVED_KPI_PERIODS} required value={period} />
        </View>
      </View>
    </View>
  );
}

function WindowNav({ label, canPrev, canNext, onPrev, onNext }) {
  return (
    <View className="-mt-1 mb-2 flex-row items-center justify-end gap-1" nativeID="payments-dashboard-window" testID="payments-dashboard-window">
      <IconButton disabled={!canPrev} icon="chevron-left" idPrefix="payments-dashboard-window-prev" label="Ver los 6 meses anteriores" onPress={onPrev} />
      <Text className="text-[13px] font-bold text-on-light dark:text-slate-100" nativeID="payments-dashboard-window-label" testID="payments-dashboard-window-label">{label}</Text>
      <IconButton disabled={!canNext} icon="chevron-right" idPrefix="payments-dashboard-window-next" label="Ver los 6 meses siguientes" onPress={onNext} />
    </View>
  );
}

export function PaymentsChartCard({ shown, loading, failed, onRetry, currentMonth, ...nav }) {
  if (!shown) return null;
  const points = toChartPoints(shown.monthly, MODE);
  const incomplete = points.some((p) => p.partial || p.missing);
  return (
    <SectionCard scope="payments-dashboard-chart-card" title="Ingresos por mes">
      <WindowNav {...nav} label={windowRange(shown.monthly)} />
      {loading ? <SkeletonBlock height={170} nativeID="payments-dashboard-window-skeleton" rounded="rounded-xl" testID="payments-dashboard-window-skeleton" width="100%" />
        : failed ? <ErrorState idPrefix="payments-dashboard-window-error" message="No pudimos cargar estos meses." onRetry={onRetry} />
          : <PaymentsMonthlyChart amountMode={MODE} currentMonth={currentMonth} monthly={shown.monthly} points={points} />}
      {incomplete ? <Text className="mt-3 text-xs text-muted-light dark:text-slate-400" nativeID="payments-dashboard-net-note" testID="payments-dashboard-net-note">Con * el neto es parcial; s/d es sin datos de neto.</Text> : null}
    </SectionCard>
  );
}

export function PaymentsTeamsCard({ shown, loading, failed }) {
  if (!shown || failed) return null;
  const teams = shown.byTeam.map((team) => ({ team, amount: amountFor(team, MODE) }));
  const max = Math.max(1, ...teams.map((t) => t.amount.value ?? 0));
  return (
    <SectionCard scope="payments-dashboard-teams-card" title="Por equipo">
      <Text className="-mt-3 mb-3 text-[13px] text-muted-light dark:text-slate-400" nativeID="payments-dashboard-teams-range" testID="payments-dashboard-teams-range">{windowRange(shown.monthly)}</Text>
      {loading ? <SkeletonBlock height={60} nativeID="payments-dashboard-teams-skeleton" rounded="rounded-xl" testID="payments-dashboard-teams-skeleton" width="100%" />
        : teams.length === 0 ? <Text className="py-2 text-sm text-muted-light dark:text-slate-400" nativeID="payments-dashboard-teams-empty" testID="payments-dashboard-teams-empty">Sin cobros en este período.</Text> : (
          <View className="gap-4" nativeID="payments-dashboard-teams" testID="payments-dashboard-teams">
            {teams.map(({ team, amount }) => {
              const id = `payments-dashboard-team-${team.teamId}`;
              return (
                <View key={team.teamId} nativeID={id} testID={id}>
                  <View className="mb-1.5 flex-row items-baseline justify-between gap-3" nativeID={`${id}-header`} testID={`${id}-header`}>
                    <Text className="min-w-0 flex-1 text-sm font-semibold text-on-light dark:text-slate-100" nativeID={`${id}-name`} numberOfLines={1} testID={`${id}-name`}>{team.teamName || 'Equipo eliminado'}</Text>
                    <Text className="text-sm font-bold text-on-light dark:text-white" nativeID={`${id}-amount`} style={TABULAR} testID={`${id}-amount`}>{amount.missing ? 's/d' : `${formatArs(amount.value)}${amount.partial ? '*' : ''}`}</Text>
                  </View>
                  <ProgressBar nativeID={`${id}-bar`} percent={((amount.value ?? 0) / max) * 100} testID={`${id}-bar`} tone="accent" />
                  <Text className="mt-1 text-xs text-muted-light dark:text-slate-400" nativeID={`${id}-meta`} testID={`${id}-meta`}>
                    {[`${team.approvedCount} ${team.approvedCount === 1 ? 'cobro' : 'cobros'}`, team.pendingCount ? `${team.pendingCount} en proceso` : null, team.rejectedCount ? `${team.rejectedCount} ${team.rejectedCount === 1 ? 'rechazado' : 'rechazados'}` : null].filter(Boolean).join(', ')}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
    </SectionCard>
  );
}

// Cómo se llega de lo que pagaron los corredores a lo que recibís. Solo cuando
// se conoce el neto de todos los cobros del mes: la comisión no se estima.
export function PaymentsMonthAccount({ summary }) {
  const { current } = selectCurrentAndPrevious(summary?.monthly);
  const net = amountFor(current, MODE);
  if (!current?.approvedCount || net.missing || net.partial) return null;
  const rows = [
    ['gross', `Pagado por los corredores, ${formatInstallmentCount(current.approvedCount)}`, formatArs(current.grossAmount)],
    ['fee', 'Comisión de Paceron', `−${formatArs(current.grossAmount - net.value)}`],
  ];
  return (
    <SectionCard headerRight={<InfoHint description="La comisión de Paceron es el 5 % de lo que paga cada corredor." id="payments-month-account-hint" openOnPress title="Comisión" />} scope="payments-month-account" title={`Cuenta de ${formatMonthLong(current.month)}`}>
      {rows.map(([id, label, value]) => (
        <View className="mb-2.5 flex-row justify-between gap-3" key={id} nativeID={`payments-month-account-${id}`} testID={`payments-month-account-${id}`}>
          <Text className="min-w-0 flex-1 text-sm text-muted-light dark:text-slate-400" nativeID={`payments-month-account-${id}-label`} testID={`payments-month-account-${id}-label`}>{label}</Text>
          <Text className="text-sm font-semibold text-on-light dark:text-slate-100" nativeID={`payments-month-account-${id}-value`} style={TABULAR} testID={`payments-month-account-${id}-value`}>{value}</Text>
        </View>
      ))}
      <View className="flex-row items-baseline justify-between border-t border-line-strong-light pt-3 dark:border-slate-700" nativeID="payments-month-account-net" testID="payments-month-account-net">
        <Text className="text-sm font-bold text-on-light dark:text-white" nativeID="payments-month-account-net-label" testID="payments-month-account-net-label">Neto</Text>
        <Text className="text-lg font-bold text-on-light dark:text-white" nativeID="payments-month-account-net-value" style={TABULAR} testID="payments-month-account-net-value">{formatArs(net.value)}</Text>
      </View>
    </SectionCard>
  );
}
