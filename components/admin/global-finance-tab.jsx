import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { useIsNarrowWeb } from '../../hooks/use-is-narrow-web.js';
import { isWeb } from '../../utils/platform.js';
import { useGlobalFinanceSummary } from '../../hooks/use-admin-finance.js';
import { amountFor, canGoBack, shiftMonth, windowRange } from '../../utils/payments-summary.js';
import { formatArs } from '../../utils/currency.js';
import { SectionCard } from '../forms/section-card.jsx';
import { SkeletonBlock } from '../shared/skeleton.jsx';
import { PaymentsDashboard } from '../profile/payments-dashboard.jsx';

// Cuántos meses corre la ventana del gráfico cada flecha, mismo valor que
// payments-screen.jsx (el dashboard del entrenador).
const WINDOW_MONTHS = 6;

// Finanzas globales (Fase 6, modulo-administrador-sistema): agrega los cobros
// de TODOS los entrenadores de la plataforma. Reusa PaymentsDashboard tal cual
// para KPIs/gráfico mensual/"por cobrar este mes" (components/profile/) --
// son agnósticos del scope, solo el hook de datos cambia. Lo único que no se
// reusa tal cual es "Cobros por equipo": acá son dos niveles (entrenador
// expandible a sus equipos, decisión del usuario 2026-12-19), vía el prop
// `teamsPanel` que PaymentsDashboard expone para este caso sin tocar su
// comportamiento default (payments-screen.jsx no lo pasa, queda idéntico).
export function GlobalFinanceTab() {
  const isNarrowWeb = useIsNarrowWeb();
  const isWide = isWeb && !isNarrowWeb;
  const [windowOffset, setWindowOffset] = useState(0);

  const summary = useGlobalFinanceSummary({});
  const monthly = summary.summary?.monthly ?? [];
  const currentMonth = monthly[monthly.length - 1]?.month ?? null;
  const until = windowOffset > 0 && currentMonth ? shiftMonth(currentMonth, -WINDOW_MONTHS * windowOffset) : undefined;
  const windowQuery = useGlobalFinanceSummary({ enabled: Boolean(until), until });
  const windowSummary = until ? windowQuery.summary : summary.summary;
  const shown = windowSummary ?? summary.summary;

  return (
    <SectionCard icon="finance" scope="admin-finance" title="Finanzas globales">
      <PaymentsDashboard
        canNext={windowOffset > 0}
        canPrev={Boolean(windowSummary) && canGoBack(windowSummary.monthly, summary.summary?.earliestMonth)}
        currentMonth={currentMonth}
        failed={summary.failed}
        isWide={isWide}
        loading={summary.loading}
        onNext={() => setWindowOffset((o) => Math.max(0, o - 1))}
        onPrev={() => setWindowOffset((o) => o + 1)}
        onRetry={summary.refetch}
        onRetryWindow={windowQuery.refetch}
        summary={summary.summary}
        teamsPanel={<TrainerBreakdown range={shown ? windowRange(shown.monthly) : ''} trainers={shown?.byTrainer ?? []} windowFailed={until ? windowQuery.failed : summary.failed} windowLoading={until ? windowQuery.loading : summary.loading} />}
        windowFailed={until ? windowQuery.failed : false}
        windowLoading={until ? windowQuery.loading : false}
        windowSummary={windowSummary}
      />
    </SectionCard>
  );
}

// Desglose de dos niveles: entrenador como fila principal (mismo molde visual
// que la fila de equipo de PaymentsDashboard -- barra horizontal de progreso),
// expandible para ver sus equipos individuales debajo. Colapsado por default;
// expandir uno no desmonta ni colapsa los demás (mismo criterio de
// chart-grid.jsx, implementado acá con un Set local -- no hace falta la
// infraestructura de "maximizar/minimizar todos" de ese componente, pensada
// para una grilla de gráficos, no para esta lista).
function TrainerBreakdown({ trainers, windowLoading, windowFailed, range }) {
  const [expanded, setExpanded] = useState(() => new Set());
  const toggle = (id) => {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const rows = trainers.map((trainer) => ({ trainer, amount: amountFor(trainer, 'net') }));
  const maxAmount = Math.max(1, ...rows.map((r) => r.amount.value ?? 0));

  return (
    <SectionCard icon="account-tie-outline" scope="admin-finance-trainers-card" title="Cobros por entrenador" variant="nested">
      <Text className="-mt-2 mb-3 text-xs text-muted-light dark:text-slate-400" nativeID="admin-finance-trainers-range" testID="admin-finance-trainers-range">
        {range}
      </Text>
      {windowLoading ? (
        <SkeletonBlock height={60} nativeID="admin-finance-trainers-skeleton" rounded="rounded-xl" testID="admin-finance-trainers-skeleton" />
      ) : windowFailed ? null : rows.length === 0 ? (
        <Text className="py-2 text-sm text-muted-light dark:text-slate-400" nativeID="admin-finance-trainers-empty" testID="admin-finance-trainers-empty">
          Sin cobros en este período.
        </Text>
      ) : (
        <View className="gap-3" nativeID="admin-finance-trainers" testID="admin-finance-trainers">
          {rows.map(({ trainer, amount }) => (
            <TrainerRow key={trainer.trainerId} amount={amount} isOpen={expanded.has(trainer.trainerId)} maxAmount={maxAmount} onToggle={() => toggle(trainer.trainerId)} trainer={trainer} />
          ))}
        </View>
      )}
    </SectionCard>
  );
}

function TrainerRow({ trainer, amount, maxAmount, isOpen, onToggle }) {
  const colors = useThemeColors();
  const id = `admin-finance-trainer-${trainer.trainerId}`;
  const teams = trainer.teams.map((team) => ({ team, amount: amountFor(team, 'net') }));
  const maxTeamAmount = Math.max(1, ...teams.map((t) => t.amount.value ?? 0));

  return (
    <View nativeID={id} testID={id}>
      <Pressable
        className="rounded-xl hover:bg-surface-light-2 active:opacity-80 dark:hover:bg-slate-800/60"
        disabled={!teams.length}
        nativeID={`${id}-trigger`}
        onPress={onToggle}
        testID={`${id}-trigger`}
      >
        <View className="mb-1.5 flex-row items-baseline justify-between gap-3" nativeID={`${id}-header`} testID={`${id}-header`}>
          <View className="flex-1 flex-row items-center gap-1.5" nativeID={`${id}-name-group`} testID={`${id}-name-group`}>
            {teams.length > 0 && (
              <MaterialCommunityIcons color={colors.onSurfaceVariant} name={isOpen ? 'chevron-down' : 'chevron-right'} size={16} />
            )}
            <Text className="flex-1 text-sm font-semibold text-on-light dark:text-slate-100" nativeID={`${id}-name`} numberOfLines={1} testID={`${id}-name`}>
              {trainer.trainerName || 'Entrenador eliminado'}
            </Text>
          </View>
          <Text className="text-sm font-semibold text-on-light dark:text-white" nativeID={`${id}-gross`} style={{ fontVariant: ['tabular-nums'] }} testID={`${id}-gross`}>
            {amount.missing ? 's/d' : `${formatArs(amount.value)}${amount.partial ? '*' : ''}`}
          </Text>
        </View>
        <View className="h-2 overflow-hidden rounded-full bg-surface-light-2 dark:bg-slate-800" nativeID={`${id}-track`} testID={`${id}-track`}>
          <View className="h-2 rounded-full bg-primary" nativeID={`${id}-bar`} style={{ width: `${((amount.value ?? 0) / maxAmount) * 100}%` }} testID={`${id}-bar`} />
        </View>
        <Text className="mt-1 text-xs text-muted-light dark:text-slate-400" nativeID={`${id}-meta`} testID={`${id}-meta`}>
          {teams.length} {teams.length === 1 ? 'equipo' : 'equipos'} · {trainer.approvedCount} {trainer.approvedCount === 1 ? 'cobro' : 'cobros'}
        </Text>
      </Pressable>

      {isOpen && teams.length > 0 && (
        <View className="ml-5 mt-2 gap-3 border-l border-line-light pl-3 dark:border-slate-700" nativeID={`${id}-teams`} testID={`${id}-teams`}>
          {teams.map(({ team, amount: teamAmount }) => (
            <View key={team.teamId} nativeID={`${id}-team-${team.teamId}`} testID={`${id}-team-${team.teamId}`}>
              <View className="mb-1 flex-row items-baseline justify-between gap-3" nativeID={`${id}-team-${team.teamId}-header`} testID={`${id}-team-${team.teamId}-header`}>
                <Text className="flex-1 text-xs font-medium text-on-light dark:text-slate-200" nativeID={`${id}-team-${team.teamId}-name`} numberOfLines={1} testID={`${id}-team-${team.teamId}-name`}>
                  {team.teamName || 'Equipo eliminado'}
                </Text>
                <Text className="text-xs font-semibold text-on-light dark:text-slate-100" nativeID={`${id}-team-${team.teamId}-gross`} style={{ fontVariant: ['tabular-nums'] }} testID={`${id}-team-${team.teamId}-gross`}>
                  {teamAmount.missing ? 's/d' : `${formatArs(teamAmount.value)}${teamAmount.partial ? '*' : ''}`}
                </Text>
              </View>
              <View className="h-1.5 overflow-hidden rounded-full bg-surface-light-2 dark:bg-slate-800" nativeID={`${id}-team-${team.teamId}-track`} testID={`${id}-team-${team.teamId}-track`}>
                <View className="h-1.5 rounded-full bg-primary/70" nativeID={`${id}-team-${team.teamId}-bar`} style={{ width: `${((teamAmount.value ?? 0) / maxTeamAmount) * 100}%` }} testID={`${id}-team-${team.teamId}-bar`} />
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
