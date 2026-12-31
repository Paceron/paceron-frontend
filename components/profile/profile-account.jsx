import { useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { useMpConnectStatus } from '../../hooks/use-mp-connect.js';
import { useReceivedPaymentsSummary, useUpcomingPayments } from '../../hooks/use-payment-history.js';
import { formatArs } from '../../utils/currency.js';
import { mpConnectionState } from '../../utils/mp-connect-status.js';
import { formatInstallmentCount, formatMonthLong, monthTileContent, selectCurrentAndPrevious } from '../../utils/payments-summary.js';
import { dueTone, dueWhen } from '../../utils/payment-due.js';
import { formatTierName } from '../../utils/tier-name.js';
// Sin extensión: Metro elige la variante web o nativa.
import { Button } from '../shared/button.jsx';
import { SkeletonBlock } from '../shared/skeleton.jsx';
import { ConfirmModal } from '../shared/confirm-modal.jsx';

const CARD = 'mb-5 rounded-2xl border border-line-light bg-surface-light dark:border-slate-800 dark:bg-surface';

// En ancho, una columna por dato. En el teléfono, un renglón con su botón al lado.
function Cell({ id, label, value, detail, warn = false, action = null, loading = false, index, wide }) {
  const nid = `profile-account-${id}`;
  return (
    <View className={`border-line-light dark:border-slate-800 ${wide ? 'min-w-0 flex-1 gap-1 p-4' : 'flex-row items-center gap-3 px-4 py-3.5'} ${index === 0 ? '' : wide ? 'border-l' : 'border-t'}`} nativeID={nid} testID={nid}>
      <View className={wide ? 'gap-1' : 'min-w-0 flex-1'} nativeID={`${nid}-text`} testID={`${nid}-text`}>
        <Text className="text-[13px] text-muted-light dark:text-slate-400" nativeID={`${nid}-label`} testID={`${nid}-label`}>{label}</Text>
        {loading ? <SkeletonBlock height={24} nativeID={`${nid}-loading`} rounded="rounded-md" testID={`${nid}-loading`} width={110} /> : (
          <Text className={`${wide ? 'text-xl' : 'text-lg'} font-bold text-on-light dark:text-white`} nativeID={`${nid}-value`} style={{ fontVariant: ['tabular-nums'] }} testID={`${nid}-value`}>{value}</Text>
        )}
        {detail && !loading ? <Text className={`text-xs leading-4 ${warn ? 'font-semibold text-amber-800 dark:text-amber-400' : 'text-muted-light dark:text-slate-400'}`} nativeID={`${nid}-detail`} testID={`${nid}-detail`}>{detail}</Text> : null}
      </View>
      {action ? <View className={wide ? 'mt-auto flex-row pt-2' : 'shrink-0'} nativeID={`${nid}-action`} testID={`${nid}-action`}>{action}</View> : null}
    </View>
  );
}

// Lo que un entrenador necesita al día para cobrar: su suscripción, el tier, la
// cuenta de Mercado Pago y lo cobrado este mes.
export function TrainerAccountStrip({ trainerTier, subscription, loading, onPay, paying, confirming }) {
  const router = useRouter();
  const wide = useContentIsWide();
  const mpStatus = useMpConnectStatus();
  const mp = mpConnectionState(mpStatus);
  const { summary, loading: summaryLoading, failed, refetch: refetchSummary } = useReceivedPaymentsSummary();
  // La misma cuenta que el Inicio y Finanzas, para que la fecha sea una sola.
  const planDue = useUpcomingPayments().items.find((item) => item.tierRoleName === 'entrenador') ?? null;
  const [confirmTier, setConfirmTier] = useState(false);
  const { current } = selectCurrentAndPrevious(summary?.monthly);
  const collected = monthTileContent(current, 'net');
  const owed = summary?.pendingPeriods?.all;
  const isPremium = String(trainerTier ?? '').toLowerCase().includes('premium');
  // Se puede pagar la próxima cuota de un tier pago ya activo. Un cambio de tier
  // sin pagar se resuelve en su propia pantalla.
  const renewal = subscription?.subscriptionStatus === 'active' && subscription?.tier?.paymentRequired && subscription?.installmentId ? subscription : null;
  const goToTiers = () => router.push('/profile/tier-upgrade');

  const cells = [
    renewal && {
      id: 'renewal',
      label: `Suscripción, cuota ${renewal.installmentNumber}`,
      value: formatArs(renewal.installmentAmount),
      detail: planDue ? dueWhen(planDue) : null,
      warn: Boolean(planDue) && dueTone(planDue) !== 'normal',
      action: <Button disabled={confirming} idPrefix="profile-screen-pay-renewal-button" label={confirming ? 'Confirmando…' : 'Pagar cuota'} level="tonal" loading={paying} onPress={() => onPay(renewal)} size="sm" />,
    },
    {
      id: 'tier',
      label: 'Tu plan',
      value: formatTierName(trainerTier, '—'),
      detail: 'Suscripción de entrenador',
      loading,
      action: <Button idPrefix="profile-screen-upgrade-tier-button" label={isPremium ? 'Cambiar plan' : 'Mejorar plan'} level={isPremium ? 'quiet' : 'tonal'} onPress={() => (isPremium ? setConfirmTier(true) : goToTiers())} size="sm" />,
    },
    {
      id: 'mercado-pago',
      label: 'Mercado Pago',
      value: mpStatus.failed ? '—' : mp.label,
      detail: mpStatus.failed ? 'No pudimos consultar la conexión.' : mp.detail,
      warn: !mpStatus.failed && mp.state !== 'connected',
      loading: mpStatus.loading,
      action: mpStatus.loading ? null
        : mpStatus.failed ? <Button icon="refresh" idPrefix="profile-screen-mp-retry" label="Reintentar" onPress={() => mpStatus.refetch()} size="sm" />
          : mp.state !== 'connected' ? <Button idPrefix="profile-screen-mp-connect" label="Conectar" onPress={() => router.push('/profile/activate-trainer')} size="sm" /> : null,
    },
    {
      id: 'collected',
      label: current ? `Cobrado en ${formatMonthLong(current.month)}` : 'Cobrado este mes',
      value: failed ? '—' : collected.value,
      detail: failed ? 'No pudimos cargar tus cobros.' : owed?.count ? `${formatArs(owed.netAmount ?? 0)} adeudado en ${formatInstallmentCount(owed.count)}` : 'Sin cuotas adeudadas',
      warn: Boolean(owed?.count),
      loading: summaryLoading,
      action: failed
        ? <Button icon="refresh" idPrefix="profile-payments-card-retry" label="Reintentar" onPress={() => refetchSummary()} size="sm" />
        : <Button idPrefix="profile-payments-card-see-all" label="Ver finanzas" onPress={() => router.push('/profile/payments?from=profile')} size="sm" />,
    },
  ].filter(Boolean);

  return (
    <View className={`${CARD} ${wide ? 'flex-row' : ''}`} nativeID="profile-account" testID="profile-account">
      {cells.map((cell, index) => <Cell key={cell.id} {...cell} index={index} wide={wide} />)}
      <ConfirmModal confirmLabel="Ver planes" description="Pasar a un plan más chico reduce la cantidad de equipos y corredores que podés tener." idPrefix="profile-screen-tier-confirm" onCancel={() => setConfirmTier(false)} onConfirm={() => { setConfirmTier(false); goToTiers(); }} title="¿Cambiar de plan?" visible={confirmTier} />
    </View>
  );
}

function Field({ label, value }) {
  const id = `profile-field-${label.toLowerCase().replace(/\s+/g, '-')}`;
  return (
    <View className={`mb-3 pr-3 ${String(value ?? '').length > 22 ? 'w-full' : 'w-1/2'}`} nativeID={id} testID={id}>
      <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${id}-label`} testID={`${id}-label`}>{label}</Text>
      <Text className="mt-0.5 text-sm font-semibold text-on-light dark:text-white" nativeID={`${id}-value`} testID={`${id}-value`}>{value}</Text>
    </View>
  );
}

// `sections`: [{ id, title, fields: [[label, value]] }]. Una sola tarjeta con
// columnas en ancho, y una abajo de la otra en el teléfono.
// Lo que falta cargar va junto, con el botón para completarlo: una lista de
// guiones ocupaba media pantalla y no decía qué hacer.
const isEmpty = (value) => !value || value === '—';

export function ProfileData({ sections: all, onComplete }) {
  const wide = useContentIsWide();
  const missing = all.flatMap((section) => section.fields.filter(([, value]) => isEmpty(value)).map(([label]) => label.toLowerCase()));
  const sections = all.map((section) => ({ ...section, fields: section.fields.filter(([, value]) => !isEmpty(value)) })).filter((section) => section.fields.length);
  return (
    <View className={CARD} nativeID="profile-data-card" testID="profile-data-card">
    <View className={wide ? 'flex-row' : ''} nativeID="profile-data" testID="profile-data">
      {sections.map((section, index) => (
        <View className={`border-line-light px-4 pb-1 pt-4 dark:border-slate-800 ${wide ? 'min-w-0 flex-1' : ''} ${index === 0 ? '' : wide ? 'border-l' : 'border-t'}`} key={section.id} nativeID={`profile-data-${section.id}`} testID={`profile-data-${section.id}`}>
          <Text accessibilityRole="header" className="mb-3 text-base font-bold text-on-light dark:text-white" nativeID={`profile-data-${section.id}-title`} testID={`profile-data-${section.id}-title`}>{section.title}</Text>
          <View className="flex-row flex-wrap" nativeID={`profile-data-${section.id}-fields`} testID={`profile-data-${section.id}-fields`}>
            {section.fields.map(([label, value]) => <Field key={label} label={label} value={value} />)}
          </View>
        </View>
      ))}
    </View>
    {missing.length ? (
      <View className="flex-row items-center gap-3 border-t border-line-light px-4 py-3 dark:border-slate-800" nativeID="profile-data-missing" testID="profile-data-missing">
        <Text className="min-w-0 flex-1 text-[13px] text-muted-light dark:text-slate-400" nativeID="profile-data-missing-text" testID="profile-data-missing-text">Sin cargar: {missing.join(', ')}.</Text>
        <Button idPrefix="profile-data-missing-button" label="Completar" level="tonal" onPress={onComplete} size="sm" />
      </View>
    ) : null}
    </View>
  );
}

// Lo que se deja: sin tarjeta roja, el rojo está solo en el botón que lo hace.
export function LeaveActions({ hasTrainerRole, onDeactivateTrainer, onDelete }) {
  const wide = useContentIsWide();
  const rows = [
    hasTrainerRole && { id: 'trainer', title: 'Dejar de ser entrenador', text: 'Volvés a quedar solo como corredor. Podés reactivarlo cuando quieras.', label: 'Dar de baja', onPress: onDeactivateTrainer, button: 'profile-screen-deactivate-trainer-button' },
    { id: 'account', title: 'Borrar tu cuenta', text: 'Perdés el acceso a Paceron. Podés pedir la reactivación más adelante.', label: 'Borrar cuenta', onPress: onDelete, button: 'profile-screen-delete-account-button' },
  ].filter(Boolean);
  return (
    <View nativeID="profile-leave" testID="profile-leave">
      {rows.map((row) => (
        <View className={`gap-3 border-t border-line-strong-light px-4 py-4 dark:border-slate-700 ${wide ? 'flex-row items-center' : ''}`} key={row.id} nativeID={`profile-leave-${row.id}`} testID={`profile-leave-${row.id}`}>
          <View className={wide ? 'min-w-0 flex-1' : ''} nativeID={`profile-leave-${row.id}-text`} testID={`profile-leave-${row.id}-text`}>
            <Text className="text-sm font-bold text-on-light dark:text-white" nativeID={`profile-leave-${row.id}-title`} testID={`profile-leave-${row.id}-title`}>{row.title}</Text>
            <Text className="mt-0.5 text-[13px] text-muted-light dark:text-slate-400" nativeID={`profile-leave-${row.id}-detail`} testID={`profile-leave-${row.id}-detail`}>{row.text}</Text>
          </View>
          <Button className="self-start" idPrefix={row.button} label={row.label} level="dangerQuiet" onPress={row.onPress} />
        </View>
      ))}
    </View>
  );
}
