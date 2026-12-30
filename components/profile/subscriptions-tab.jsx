import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { useMpConnectStatus } from '../../hooks/use-mp-connect.js';
import { useRunnerSubscriptions, useTrainerSubscriptions } from '../../hooks/use-my-subscriptions.js';
import { useUpcomingPayments } from '../../hooks/use-payment-history.js';
import { useTeamConfiguration } from '../../hooks/use-team-configuration.js';
import { useTierSubscription } from '../../hooks/use-tier-subscription.js';
import { formatArs, formatMonthlyFee } from '../../utils/currency.js';
import { dueTone, dueWhen } from '../../utils/payment-due.js';
import { mpConnectionState } from '../../utils/mp-connect-status.js';
import { formatInstallmentCount } from '../../utils/payments-summary.js';
import { useThemeColors } from '../../theme/colors.js';
import { people, runnerSummary } from '../../utils/subscriptions.js';
import { formatTierName } from '../../utils/tier-name.js';
import { Button } from '../shared/button.jsx';
import { ErrorState } from '../shared/error-state.jsx';
import { PersonAvatar } from '../shared/person-avatar.jsx';
import { SkeletonBlock } from '../shared/skeleton.jsx';
import { StatusTag } from '../shared/status-tag.jsx';

const ID = 'subscriptions';

function Loading() {
  return (
    <View className="gap-4" nativeID={`${ID}-loading`} testID={`${ID}-loading`}>
      {[96, 220].map((height) => <SkeletonBlock height={height} key={height} nativeID={`${ID}-loading-${height}`} rounded="rounded-2xl" testID={`${ID}-loading-${height}`} width="100%" />)}
    </View>
  );
}

function Empty({ title, text, action }) {
  return (
    <View className="items-center rounded-2xl border border-line-light bg-surface-light px-5 py-9 dark:border-slate-800 dark:bg-surface" nativeID={`${ID}-empty`} testID={`${ID}-empty`}>
      <Text className="text-base font-bold text-on-light dark:text-white" nativeID={`${ID}-empty-title`} testID={`${ID}-empty-title`}>{title}</Text>
      <Text className="mb-4 mt-1 text-center text-sm text-muted-light dark:text-slate-400" nativeID={`${ID}-empty-text`} testID={`${ID}-empty-text`}>{text}</Text>
      {action}
    </View>
  );
}

const TABULAR = { fontVariant: ['tabular-nums'] };

// Una suscripción: el equipo, qué sale, cómo está y, si se puede, el pago con su
// monto. El botón ocupa todo el ancho para que sea fácil de tocar.
function SubscriptionCard({ item, wide, lead, onOpen, onPay }) {
  const colors = useThemeColors();
  const id = `${ID}-team-${item.id}`;
  const price = item.fee > 0 ? `${formatMonthlyFee(item.fee)} por mes` : item.state === 'free' ? 'Sin cuota' : 'Ya no cobra cuota';
  const attention = item.tone === 'warn';
  return (
    <View className={wide ? 'w-1/2 p-2' : 'mb-3'} nativeID={`${id}-slot`} testID={`${id}-slot`}>
      <View className={`overflow-hidden rounded-2xl border bg-surface-light dark:bg-surface ${attention ? 'border-amber-300 dark:border-[#4a3413]' : 'border-line-light dark:border-slate-800'}`} nativeID={id} testID={id}>
        <Pressable accessibilityLabel={`Ver la suscripción a ${item.name}`} accessibilityRole="button" className="flex-row items-center gap-3 p-4 hover:bg-surface-light-2 active:bg-surface-light-3 dark:hover:bg-surface-2 dark:active:bg-surface-3" nativeID={`${id}-main`} onPress={onOpen} testID={`${id}-main`}>
          <PersonAvatar idPrefix={`${id}-avatar`} name={item.name} size={44} uri={item.iconUrl} />
          <View className="min-w-0 flex-1" nativeID={`${id}-text`} testID={`${id}-text`}>
            <Text className="text-base font-bold text-on-light dark:text-white" nativeID={`${id}-name`} numberOfLines={1} testID={`${id}-name`}>{item.name}</Text>
            <Text className="mt-0.5 text-[13px] text-muted-light dark:text-slate-400" nativeID={`${id}-price`} style={TABULAR} testID={`${id}-price`}>{price}</Text>
          </View>
          <MaterialCommunityIcons color={colors.onSurfaceVariant} name="chevron-right" size={20} />
        </Pressable>
        <View className="flex-row items-center justify-between gap-3 border-t border-line-light px-4 py-3 dark:border-slate-800" nativeID={`${id}-state`} testID={`${id}-state`}>
          <StatusTag idPrefix={`${id}-tag`} label={item.label} tone={item.tone} />
          <Text className="min-w-0 shrink text-right text-[13px] text-muted-light dark:text-slate-400" nativeID={`${id}-due`} style={TABULAR} testID={`${id}-due`}>{item.detail || (item.paid ? `${formatInstallmentCount(item.paid)} ${item.paid === 1 ? 'pagada' : 'pagadas'}` : '')}</Text>
        </View>
        {item.canPay ? <View className="px-4 pb-4" nativeID={`${id}-pay-slot`} testID={`${id}-pay-slot`}><Button accessibilityLabel={`Pagar la cuota de ${item.name}`} idPrefix={`${id}-pay`} label={item.amount ? `Pagar ${formatArs(item.amount)}` : 'Pagar cuota'} level={lead ? 'primary' : 'tonal'} onPress={onPay} /></View> : null}
      </View>
    </View>
  );
}

// Los equipos que paga un corredor: cuánto sale cada uno, cómo está y hasta cuándo.
export function RunnerSubscriptions({ userId }) {
  const router = useRouter();
  const wide = useContentIsWide();
  const { items, loading, failed, refetch } = useRunnerSubscriptions(userId);
  if (loading) return <Loading />;
  if (failed) return <ErrorState idPrefix={`${ID}-error`} message="No pudimos cargar tus suscripciones." onRetry={refetch} />;
  if (!items.length) return <Empty action={<Button idPrefix={`${ID}-search`} label="Buscar equipos" level="tonal" onPress={() => router.push('/teams/search')} />} text="Cuando entres a un equipo vas a ver acá cuánto sale y cuándo vence." title="Todavía no estás en ningún equipo" />;

  const summary = runnerSummary(items);
  const monthly = items.reduce((sum, item) => sum + item.fee, 0);
  const lead = items.findIndex((item) => item.canPay && item.tone === 'warn');
  return (
    <View nativeID={`${ID}-runner`} testID={`${ID}-runner`}>
      <View className="mb-5 flex-row items-center gap-4 rounded-2xl bg-hero p-5" nativeID={`${ID}-hero`} testID={`${ID}-hero`}>
        <View className="min-w-0 flex-1" nativeID={`${ID}-hero-text`} testID={`${ID}-hero-text`}>
          {summary.ok ? null : <Text className="text-sm text-on-hero" nativeID={`${ID}-hero-label`} testID={`${ID}-hero-label`}>Para pagar ahora</Text>}
          <Text accessibilityRole="header" className={`font-extrabold text-on-hero ${summary.ok ? 'text-[24px] leading-8' : 'text-[34px] leading-[42px]'}`} nativeID={`${ID}-hero-title`} style={TABULAR} testID={`${ID}-hero-title`}>{summary.ok ? summary.title : formatArs(summary.title)}</Text>
          <Text className="mt-1 text-[13px] leading-[18px] text-muted-hero" nativeID={`${ID}-hero-detail`} testID={`${ID}-hero-detail`}>{summary.detail}</Text>
        </View>
        <View className="h-12 w-12 items-center justify-center rounded-full bg-hero-2" nativeID={`${ID}-hero-icon`} testID={`${ID}-hero-icon`}>
          <MaterialCommunityIcons color={summary.ok ? '#8cc63e' : '#fcd34d'} name={summary.ok ? 'check-bold' : 'calendar-alert'} size={24} />
        </View>
      </View>
      <View className="mb-3 flex-row items-baseline justify-between gap-3 px-1" nativeID={`${ID}-teams-head`} testID={`${ID}-teams-head`}>
        <Text accessibilityRole="header" className="text-base font-bold text-on-light dark:text-white" nativeID={`${ID}-teams-title`} testID={`${ID}-teams-title`}>{items.length === 1 ? 'Tu equipo' : `Tus ${items.length} equipos`}</Text>
        {monthly > 0 ? <Text className="text-[13px] text-muted-light dark:text-slate-400" nativeID={`${ID}-monthly`} style={TABULAR} testID={`${ID}-monthly`}>{formatArs(monthly)} por mes en total</Text> : null}
      </View>
      <View className={wide ? '-m-2 flex-row flex-wrap' : ''} nativeID={`${ID}-teams`} testID={`${ID}-teams`}>
        {items.map((item, index) => {
          const open = (params = {}) => router.push({ pathname: '/teams/[teamId]/subscription', params: { teamId: item.id, ...params } });
          return <SubscriptionCard item={item} key={item.id} lead={index === lead} onOpen={() => open()} onPay={() => open({ pay: '1' })} wide={wide} />;
        })}
      </View>
    </View>
  );
}

// Un equipo del entrenador: cuánto cobra, cuántos entraron de los que entran y
// quiénes deben.
function TeamRow({ item, first, onPress }) {
  const id = `${ID}-team-${item.team.id}`;
  const issues = [item.debt ? `${item.debt} con cuota vencida` : null, item.first ? `${item.first} sin primer pago` : null].filter(Boolean).join(', ');
  return (
    <Pressable accessibilityLabel={`Ver corredores de ${item.team.name}`} accessibilityRole="button" className={`gap-2.5 px-4 py-3.5 hover:bg-surface-light-2 active:bg-surface-light-3 dark:hover:bg-surface-2 dark:active:bg-surface-3 ${first ? '' : 'border-t border-line-light dark:border-slate-800'}`} nativeID={id} onPress={onPress} testID={id}>
      <View className="flex-row items-center gap-3" nativeID={`${id}-main`} testID={`${id}-main`}>
        <PersonAvatar idPrefix={`${id}-avatar`} name={item.team.name} size={40} uri={item.team.iconUrl} />
        <View className="min-w-0 flex-1" nativeID={`${id}-text`} testID={`${id}-text`}>
          <Text className="text-[15px] font-bold text-on-light dark:text-white" nativeID={`${id}-name`} numberOfLines={1} testID={`${id}-name`}>{item.team.name}</Text>
          <Text className="text-[13px] text-muted-light dark:text-slate-400" nativeID={`${id}-price`} style={TABULAR} testID={`${id}-price`}>{item.team.membershipFee > 0 ? `${formatMonthlyFee(item.team.membershipFee)} por mes` : 'Sin cuota'}</Text>
        </View>
        <View className="items-end" nativeID={`${id}-seats`} testID={`${id}-seats`}>
          <Text accessibilityLabel={item.max ? `${item.total} de ${people(item.max)}` : people(item.total)} className="text-lg font-extrabold text-on-light dark:text-white" nativeID={`${id}-seats-value`} style={TABULAR} testID={`${id}-seats-value`}>
            {item.total}{item.max ? <Text className="text-[13px] font-semibold text-muted-light dark:text-slate-400" nativeID={`${id}-seats-max`} testID={`${id}-seats-max`}> de {item.max}</Text> : null}
          </Text>
          <Text className="text-[11px] text-muted-light dark:text-slate-400" nativeID={`${id}-seats-label`} testID={`${id}-seats-label`}>{item.full ? 'completo' : item.total === 1 && !item.max ? 'corredor' : 'corredores'}</Text>
        </View>
      </View>
      {item.fill === null ? null : (
        <View accessibilityElementsHidden aria-hidden className="h-1.5 overflow-hidden rounded-full bg-surface-light-3 dark:bg-surface-3" importantForAccessibility="no-hide-descendants" nativeID={`${id}-bar`} testID={`${id}-bar`}>
          <View className={`h-full rounded-full ${item.full ? 'bg-amber-500' : 'bg-accent-deep dark:bg-primary'}`} nativeID={`${id}-bar-fill`} style={{ width: `${Math.round(item.fill * 100)}%` }} testID={`${id}-bar-fill`} />
        </View>
      )}
      {item.total ? <View className="flex-row" nativeID={`${id}-state`} testID={`${id}-state`}><StatusTag idPrefix={`${id}-tag`} label={issues || 'Todos al día'} tone={issues ? 'warn' : 'ok'} /></View> : null}
    </Pressable>
  );
}

function PlanLine({ id, icon, title, text, alert = false }) {
  const colors = useThemeColors();
  return (
    <View className="flex-row items-center gap-3" nativeID={id} testID={id}>
      <MaterialCommunityIcons color={alert ? colors.warn : colors.accent} name={icon} size={22} />
      <View className="min-w-0 flex-1" nativeID={`${id}-lines`} testID={`${id}-lines`}>
        <Text className="text-sm font-bold text-on-light dark:text-white" nativeID={`${id}-title`} testID={`${id}-title`}>{title}</Text>
        <Text className={`text-[13px] ${alert ? 'font-semibold text-amber-800 dark:text-amber-400' : 'text-muted-light dark:text-slate-400'}`} nativeID={`${id}-text`} testID={`${id}-text`}>{text}</Text>
      </View>
    </View>
  );
}

// Lo que un entrenador le paga a Paceron, y quiénes le pagan a sus equipos.
export function TrainerSubscriptions({ userId, trainerRole }) {
  const router = useRouter();
  const wide = useContentIsWide();
  const { subscription, isLoading } = useTierSubscription(userId, trainerRole?.id, { includeNext: false });
  const { maxMembers } = useTeamConfiguration(userId);
  // La misma cuenta que usan el Inicio y Pagos, para que la fecha sea una sola.
  const planDue = useUpcomingPayments().items.find((item) => item.tierRoleName === 'entrenador') ?? null;
  const mpStatus = useMpConnectStatus();
  const { items, loading, failed, refetch } = useTrainerSubscriptions(userId);
  if (loading || isLoading) return <Loading />;
  const mp = mpConnectionState(mpStatus);
  const mpKnown = !mpStatus.loading && !mpStatus.failed;
  const paidPlan = subscription?.tier?.paymentRequired && subscription?.installmentId;
  const total = items.reduce((sum, item) => sum + item.total, 0);
  const late = items.reduce((sum, item) => sum + item.debt + item.first, 0);
  const dueSoon = planDue && dueTone(planDue) !== 'normal';
  return (
    <View className={wide ? 'flex-row items-start gap-5' : ''} nativeID={`${ID}-trainer`} testID={`${ID}-trainer`}>
      <View className={wide ? 'w-[360px]' : ''} nativeID={`${ID}-plan-column`} testID={`${ID}-plan-column`}>
        <View className="mb-5 overflow-hidden rounded-2xl border border-line-light bg-surface-light dark:border-slate-800 dark:bg-surface" nativeID={`${ID}-plan`} testID={`${ID}-plan`}>
          <View className="flex-row items-end justify-between gap-3 bg-hero p-5" nativeID={`${ID}-plan-hero`} testID={`${ID}-plan-hero`}>
            <View className="min-w-0 shrink" nativeID={`${ID}-plan-title`} testID={`${ID}-plan-title`}>
              <Text className="text-sm text-on-hero" nativeID={`${ID}-plan-label`} testID={`${ID}-plan-label`}>Tu plan</Text>
              <Text accessibilityRole="header" className="text-[28px] font-extrabold leading-9 text-on-hero" nativeID={`${ID}-plan-name`} testID={`${ID}-plan-name`}>{formatTierName(subscription?.tier?.name ?? trainerRole?.tier, 'Base')}</Text>
            </View>
            <View className="items-end pb-1" nativeID={`${ID}-plan-price`} testID={`${ID}-plan-price`}>
              <Text className="text-lg font-bold text-on-hero" nativeID={`${ID}-plan-price-value`} style={TABULAR} testID={`${ID}-plan-price-value`}>{paidPlan ? formatArs(subscription.installmentAmount) : 'Sin costo'}</Text>
              {paidPlan ? <Text className="text-xs text-muted-hero" nativeID={`${ID}-plan-price-period`} testID={`${ID}-plan-price-period`}>por mes</Text> : null}
            </View>
          </View>
          <View className="gap-3 px-5 py-4" nativeID={`${ID}-plan-body`} testID={`${ID}-plan-body`}>
            {paidPlan ? <PlanLine alert={dueSoon} icon="calendar-clock-outline" id={`${ID}-plan-next`} text={planDue ? dueWhen(planDue) : 'Sin vencimiento cargado'} title={`Cuota ${subscription.installmentNumber}`} /> : null}
            {maxMembers ? <PlanLine icon="account-group-outline" id={`${ID}-plan-max`} text={`Hasta ${people(maxMembers)} en cada uno`} title="Tus equipos" /> : null}
            <PlanLine alert={mpKnown && mp.state !== 'connected'} icon="credit-card-check-outline" id={`${ID}-plan-mp`} text={mpStatus.loading ? 'Consultando…' : mpStatus.failed ? 'No pudimos consultar la conexión' : mp.detail || mp.label} title={`Mercado Pago${mpKnown ? ` ${mp.label.toLowerCase()}` : ''}`} />
          </View>
          <View className="flex-row gap-2 px-5 pb-5" nativeID={`${ID}-plan-actions`} testID={`${ID}-plan-actions`}>
            {mpKnown && mp.state !== 'connected' ? <Button className="flex-1" idPrefix={`${ID}-plan-connect`} label="Conectar" level="tonal" onPress={() => router.push('/profile/activate-trainer')} />
              : paidPlan ? <Button className="flex-1" idPrefix={`${ID}-plan-pay`} label="Pagar cuota" level={dueSoon ? 'primary' : 'tonal'} onPress={() => router.push({ pathname: '/profile/tier-upgrade', params: { pay: '1', role: 'entrenador' } })} /> : null}
            <Button className="flex-1" idPrefix={`${ID}-plan-change`} label="Ver planes" onPress={() => router.push('/profile/tier-upgrade')} />
          </View>
        </View>
      </View>
      <View className={wide ? 'min-w-0 flex-1' : ''} nativeID={`${ID}-teams-column`} testID={`${ID}-teams-column`}>
        {failed ? <ErrorState idPrefix={`${ID}-error`} message="No pudimos cargar las suscripciones de tus equipos." onRetry={refetch} /> : !items.length ? (
          <Empty action={<Button idPrefix={`${ID}-create-team`} label="Crear equipo" level="tonal" onPress={() => router.push('/teams/create')} />} text="Cuando tengas un equipo vas a ver acá quiénes están al día." title="Todavía no tenés equipos" />
        ) : (
          <View className="overflow-hidden rounded-2xl border border-line-light bg-surface-light dark:border-slate-800 dark:bg-surface" nativeID={`${ID}-teams`} testID={`${ID}-teams`}>
            <View className="flex-row items-center justify-between gap-3 border-b border-line-light px-4 py-3.5 dark:border-slate-800" nativeID={`${ID}-teams-head`} testID={`${ID}-teams-head`}>
              <View className="min-w-0 shrink" nativeID={`${ID}-teams-title-wrap`} testID={`${ID}-teams-title-wrap`}>
                <Text accessibilityRole="header" className="text-base font-bold text-on-light dark:text-white" nativeID={`${ID}-teams-title`} testID={`${ID}-teams-title`}>Quiénes te pagan</Text>
                <Text className="text-[13px] text-muted-light dark:text-slate-400" nativeID={`${ID}-teams-summary`} testID={`${ID}-teams-summary`}>{people(total)} en {items.length} {items.length === 1 ? 'equipo' : 'equipos'}</Text>
              </View>
              {total ? <StatusTag idPrefix={`${ID}-teams-late`} label={late ? `${late} ${late === 1 ? 'debe' : 'deben'}` : 'Todos al día'} tone={late ? 'warn' : 'ok'} /> : null}
            </View>
            {items.map((item, index) => <TeamRow first={index === 0} item={item} key={item.team.id} onPress={() => router.push(`/teams/${item.team.id}?tab=corredores`)} />)}
          </View>
        )}
      </View>
    </View>
  );
}
