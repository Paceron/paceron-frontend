import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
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
import { people } from '../../utils/subscriptions.js';
import { formatTierName } from '../../utils/tier-name.js';
import { SectionCard } from '../forms/section-card.jsx';
import { Button } from '../shared/button.jsx';
import { DetailField } from '../shared/detail-field.jsx';
import { ErrorState } from '../shared/error-state.jsx';
import { FigureStrip } from '../shared/figure-strip.jsx';
import { ListRow } from '../shared/list-row.jsx';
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

// Los equipos que paga un corredor: cuánto sale cada uno, cómo está y hasta cuándo.
export function RunnerSubscriptions({ userId }) {
  const router = useRouter();
  const { items, loading, failed, refetch } = useRunnerSubscriptions(userId);
  if (loading) return <Loading />;
  if (failed) return <ErrorState idPrefix={`${ID}-error`} message="No pudimos cargar tus suscripciones." onRetry={refetch} />;
  if (!items.length) return <Empty action={<Button idPrefix={`${ID}-search`} label="Buscar equipos" level="tonal" onPress={() => router.push('/teams/search')} />} text="Cuando entres a un equipo vas a ver acá cuánto sale y cuándo vence." title="Todavía no estás en ningún equipo" />;

  const attention = items.filter((item) => item.tone === 'warn');
  const lead = items.findIndex((item) => item.canPay && item.tone === 'warn');
  return (
    <View nativeID={`${ID}-runner`} testID={`${ID}-runner`}>
      <FigureStrip
        emphasis
        idPrefix={`${ID}-figures`}
        items={[
          { id: 'attention', label: attention.length ? 'Por pagar' : 'Suscripciones', value: attention.length ? (attention.length === 1 ? '1 equipo' : `${attention.length} equipos`) : 'Estás al día', detail: attention.length === 1 ? `${attention[0].name}: ${(attention[0].detail || attention[0].label).toLowerCase()}` : null },
          { id: 'month', label: 'Por mes', value: formatArs(items.reduce((sum, item) => sum + item.fee, 0)), detail: 'Suma de tus cuotas' },
          { id: 'teams', label: 'Equipos', value: String(items.length), detail: items.some((item) => item.state === 'free') ? `${items.filter((item) => item.state === 'free').length} sin cuota` : null },
        ]}
      />
      <SectionCard scope={`${ID}-teams`} title="Tus equipos">
        {items.map((item, index) => {
          const id = `${ID}-team-${item.id}`;
          const open = (params = {}) => router.push({ pathname: '/teams/[teamId]/subscription', params: { teamId: item.id, ...params } });
          return (
            <ListRow
              accessibilityLabel={`Ver la suscripción a ${item.name}`}
              actions={item.canPay ? <Button accessibilityLabel={`Pagar la cuota de ${item.name}`} idPrefix={`${id}-pay`} label="Pagar" level={index === lead ? 'primary' : 'tonal'} onPress={() => open({ pay: '1' })} /> : null}
              detail={[item.fee > 0 ? `${formatMonthlyFee(item.fee)} por mes` : item.state === 'free' ? 'Sin cuota' : 'Ya no cobra cuota', item.paid ? `${formatInstallmentCount(item.paid)} ${item.paid === 1 ? 'pagada' : 'pagadas'}` : null].filter(Boolean).join(', ')}
              extra={(
                <View className="mt-1.5 flex-row flex-wrap items-center gap-x-2.5 gap-y-1" nativeID={`${id}-state`} testID={`${id}-state`}>
                  <StatusTag idPrefix={`${id}-tag`} label={item.label} tone={item.tone} />
                  {item.detail ? <Text className="text-[13px] text-muted-light dark:text-slate-400" nativeID={`${id}-due`} testID={`${id}-due`}>{item.detail}</Text> : null}
                </View>
              )}
              first={index === 0}
              idPrefix={id}
              key={item.id}
              leading={<PersonAvatar idPrefix={`${id}-avatar`} name={item.name} size={44} uri={item.iconUrl} />}
              onPress={() => open()}
              title={item.name}
            />
          );
        })}
      </SectionCard>
    </View>
  );
}

function SeatsBar({ id, item }) {
  if (item.fill === null) return null;
  return (
    <View accessibilityElementsHidden aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-light-3 dark:bg-surface-3" importantForAccessibility="no-hide-descendants" nativeID={`${id}-bar`} testID={`${id}-bar`}>
      <View className={`h-full rounded-full ${item.full ? 'bg-amber-500' : 'bg-accent-deep dark:bg-primary'}`} nativeID={`${id}-bar-fill`} style={{ width: `${Math.round(item.fill * 100)}%` }} testID={`${id}-bar-fill`} />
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
  const paidPlan = subscription?.tier?.paymentRequired && subscription?.installmentId;
  const total = items.reduce((sum, item) => sum + item.total, 0);
  const debt = items.reduce((sum, item) => sum + item.debt, 0);
  const first = items.reduce((sum, item) => sum + item.first, 0);
  return (
    <View className={wide ? 'flex-row items-start gap-5' : ''} nativeID={`${ID}-trainer`} testID={`${ID}-trainer`}>
      <View className={wide ? 'w-[340px]' : ''} nativeID={`${ID}-plan-column`} testID={`${ID}-plan-column`}>
        <View className="mb-5 overflow-hidden rounded-2xl border border-line-light bg-surface-light dark:border-slate-800 dark:bg-surface" nativeID={`${ID}-plan`} testID={`${ID}-plan`}>
          <View className="bg-hero p-5" nativeID={`${ID}-plan-hero`} testID={`${ID}-plan-hero`}>
            <Text className="text-sm text-on-hero" nativeID={`${ID}-plan-label`} testID={`${ID}-plan-label`}>Tu plan en Paceron</Text>
            <Text accessibilityRole="header" className="mt-0.5 text-[30px] font-extrabold leading-9 text-on-hero" nativeID={`${ID}-plan-name`} testID={`${ID}-plan-name`}>{formatTierName(subscription?.tier?.name ?? trainerRole?.tier, 'Base')}</Text>
            <Text className="mt-1 text-[13px] text-muted-hero" nativeID={`${ID}-plan-price`} testID={`${ID}-plan-price`}>{paidPlan ? `${formatArs(subscription.installmentAmount)} por mes` : 'Sin costo'}</Text>
          </View>
          <View className="px-5 pt-4" nativeID={`${ID}-plan-body`} testID={`${ID}-plan-body`}>
            {paidPlan ? <DetailField idPrefix={`${ID}-plan-next`} label={`Próxima cuota, la ${subscription.installmentNumber}`} value={planDue ? dueWhen(planDue) : 'Pendiente'} /> : null}
            {planDue && dueTone(planDue) !== 'normal' ? <View className="-mt-1.5 mb-3.5 flex-row" nativeID={`${ID}-plan-state`} testID={`${ID}-plan-state`}><StatusTag idPrefix={`${ID}-plan-tag`} label={planDue.overdue ? 'Vencida' : 'Vence pronto'} tone="warn" /></View> : null}
            {maxMembers ? <DetailField idPrefix={`${ID}-plan-max`} label="Tamaño de cada equipo" value={`Hasta ${people(maxMembers)}`} /> : null}
            <DetailField idPrefix={`${ID}-plan-mp`} label="Cobros con Mercado Pago" value={mpStatus.loading ? 'Consultando…' : mpStatus.failed ? 'No pudimos consultar la conexión' : [mp.label, mp.detail].filter(Boolean).join('. ')} />
          </View>
          <View className="flex-row flex-wrap gap-2 px-5 pb-5" nativeID={`${ID}-plan-actions`} testID={`${ID}-plan-actions`}>
            {paidPlan ? <Button idPrefix={`${ID}-plan-pay`} label="Pagar cuota" level="tonal" onPress={() => router.push({ pathname: '/profile/tier-upgrade', params: { pay: '1', role: 'entrenador' } })} /> : null}
            <Button idPrefix={`${ID}-plan-change`} label="Ver planes" onPress={() => router.push('/profile/tier-upgrade')} />
            {!mpStatus.loading && !mpStatus.failed && mp.state !== 'connected' ? <Button idPrefix={`${ID}-plan-connect`} label="Conectar Mercado Pago" level="tonal" onPress={() => router.push('/profile/activate-trainer')} /> : null}
          </View>
        </View>
      </View>
      <View className={wide ? 'min-w-0 flex-1' : ''} nativeID={`${ID}-teams-column`} testID={`${ID}-teams-column`}>
        {failed ? <ErrorState idPrefix={`${ID}-error`} message="No pudimos cargar las suscripciones de tus equipos." onRetry={refetch} /> : !items.length ? (
          <Empty action={<Button idPrefix={`${ID}-create-team`} label="Crear equipo" level="tonal" onPress={() => router.push('/teams/create')} />} text="Cuando tengas un equipo vas a ver acá quiénes están al día." title="Todavía no tenés equipos" />
        ) : (
          <>
            <FigureStrip idPrefix={`${ID}-figures`} items={[
              { id: 'total', label: 'Suscriptos', value: String(total), detail: `En ${items.length} ${items.length === 1 ? 'equipo' : 'equipos'}` },
              { id: 'debt', label: 'Con cuota vencida', value: String(debt), tone: debt ? 'warn' : undefined },
              { id: 'first', label: 'Sin primer pago', value: String(first), tone: first ? 'warn' : undefined },
            ]} />
            <SectionCard scope={`${ID}-teams`} title="Quiénes te pagan">
              {items.map((item, index) => {
                const id = `${ID}-team-${item.team.id}`;
                const issues = [item.debt ? `${item.debt} con cuota vencida` : null, item.first ? `${item.first} sin primer pago` : null].filter(Boolean).join(', ');
                return (
                  <ListRow
                    accessibilityLabel={`Ver corredores de ${item.team.name}`}
                    detail={`${item.team.membershipFee > 0 ? `${formatMonthlyFee(item.team.membershipFee)} por mes` : 'Sin cuota'}, ${item.max ? `${item.total} de ${people(item.max)}` : people(item.total)}${item.full ? ', completo' : ''}`}
                    extra={(
                      <>
                        <SeatsBar id={id} item={item} />
                        {item.total ? <View className="mt-2 flex-row" nativeID={`${id}-state`} testID={`${id}-state`}><StatusTag idPrefix={`${id}-tag`} label={issues || 'Todos al día'} tone={issues ? 'warn' : 'ok'} /></View> : null}
                      </>
                    )}
                    first={index === 0}
                    idPrefix={id}
                    key={item.team.id}
                    leading={<PersonAvatar idPrefix={`${id}-avatar`} name={item.team.name} size={44} uri={item.team.iconUrl} />}
                    onPress={() => router.push(`/teams/${item.team.id}?tab=corredores`)}
                    title={item.team.name}
                  />
                );
              })}
            </SectionCard>
          </>
        )}
      </View>
    </View>
  );
}
