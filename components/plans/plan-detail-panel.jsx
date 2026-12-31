import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { useExercises } from '../../hooks/use-exercises.js';
import { useSessions } from '../../hooks/use-sessions.js';
import { useTrainingPlanMutations } from '../../hooks/use-training-plans.js';
import { useUser } from '../../hooks/use-user.js';
import { formatDisplayDate } from '../../utils/format-date-display.js';
import { notifyError, notifySuccess } from '../../utils/haptics.js';
import { openLocationInMaps } from '../../utils/maps-link.js';
import { densifyPlanDays } from '../../utils/training-plan-days.js';
import { buildTrainingPlanPdfHtml, trainingPlanPdfFileName } from '../../utils/training-plan-pdf-html.js';
import { buildTrainingPlanSummary, formatSessionDaysLabel } from '../../utils/training-plan-summary.js';
// SIN extensión: con `.js` explícito Metro carga la rama nativa también en web
// (no falla, exporta por el camino equivocado). Ver services/dashboard-pdf.web.js.
import { saveTrainingPlanPdf } from '../../services/training-plan-pdf';
import { Button } from '../shared/button.jsx';
import { DetailBody, DetailHero } from '../shared/detail-hero.jsx';
import { ErrorState } from '../shared/error-state.jsx';
import { DeleteTrainingPlanModal } from './delete-training-plan-modal.jsx';
import { ExerciseLine, orderedEntries } from './exercise-line.jsx';
import { displayName } from '../../utils/display-name.js';
import { SESSION_ROLE_META, SESSION_ROLE_ORDER, buildExerciseStatLine } from './exercise-kind-meta.js';
import { PlanWeeks } from './plan-days.jsx';

const ID = 'training-plan-detail';

function ActivityDetail({ activity, session, exercisesById, loading, first, wide }) {
  const colors = useThemeColors();
  const id = `${ID}-activity-${activity.position}`;
  const training = activity.kind === 'training';
  const title = training ? (loading ? 'Cargando sesión…' : (displayName(session?.name) || 'Sesión no encontrada')) : (displayName(activity.otherName) || 'Otra actividad');
  const when = activity.presencialTimeFrom ? `${activity.presencialTimeFrom}${activity.presencialTimeTo ? ` a ${activity.presencialTimeTo}` : ''}` : null;
  const place = activity.isPresencial ? activity.presencialLocation : null;
  return (
    <View className={first ? '' : 'mt-4 border-t border-line-light pt-4 dark:border-slate-800'} nativeID={id} testID={id}>
      <Text className="text-lg font-bold text-on-light dark:text-white" nativeID={`${id}-title`} testID={`${id}-title`}>{title}</Text>
      <View className="mt-0.5 flex-row flex-wrap items-center gap-x-3" nativeID={`${id}-meta`} testID={`${id}-meta`}>
        <Text className="text-[13px] text-muted-light dark:text-slate-400" nativeID={`${id}-mode`} testID={`${id}-mode`}>{[activity.isPresencial ? 'Presencial' : training ? 'Asíncrona' : 'Otra actividad', when].filter(Boolean).join(', ')}</Text>
        {place?.label ? (
          <Pressable accessibilityLabel={`Abrir ${place.label} en el mapa`} accessibilityRole="link" className="min-h-[36px] shrink flex-row items-center gap-1 active:opacity-70" nativeID={`${id}-place`} onPress={() => openLocationInMaps(place)} testID={`${id}-place`}>
            <MaterialCommunityIcons color={colors.accent} name="map-marker-outline" size={15} />
            <Text className="shrink text-[13px] font-semibold text-accent-deep dark:text-primary" nativeID={`${id}-place-label`} testID={`${id}-place-label`}>{place.label}</Text>
          </Pressable>
        ) : null}
      </View>
      {training && session ? (
        <View className="mt-3 flex-row flex-wrap gap-y-3" nativeID={`${id}-exercises`} testID={`${id}-exercises`}>
          {orderedEntries(session).map((entry) => (
            <ExerciseLine className={wide ? 'w-1/3 pr-3' : 'w-full'} entry={entry} exercise={exercisesById.get(entry.exerciseId)} idPrefix={`${id}-${entry.localKey}`} key={entry.localKey} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

// El plan completo: cifras, semanas y el día elegido con sus ejercicios. Lo usan
// la pestaña Planes en ancho y la pantalla del plan. Las sesiones y ejercicios
// son del catálogo de quien creó el plan, no de quien lo mira.
export function PlanDetailPanel({ plan, onCloned, onDeleted }) {
  const router = useRouter();
  const wide = useContentIsWide();
  const colors = useThemeColors();
  const userId = useAuthStore((s) => s.userId);
  const activeRole = useAuthStore((s) => s.activeRole);
  const planId = plan.id;
  const { deletePlan, clonePlan } = useTrainingPlanMutations();
  const { sessions, loading: sessionsLoading, error: sessionsError, refetch: refetchSessions } = useSessions(plan.ownerId);
  const { exercises, loading: exercisesLoading, error: exercisesError, refetch: refetchExercises } = useExercises(plan.ownerId);
  const planOwner = useUser(plan.ownerId);
  const summary = useMemo(() => buildTrainingPlanSummary(plan, sessions), [plan, sessions]);
  const days = useMemo(() => densifyPlanDays(plan.dayCount ?? 0, plan.days ?? []), [plan.dayCount, plan.days]);
  const [selectedDay, setSelectedDay] = useState(() => days.find((d) => d.activities.length)?.sequenceNo ?? 1);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [cloning, setCloning] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [catalogRetrying, setCatalogRetrying] = useState(false);
  const canManage = activeRole === 'trainer' && plan.ownerId === userId;
  const exercisesById = new Map(exercises.map((e) => [e.id, e]));
  const updatedAtLabel = plan.updatedAt ? formatDisplayDate(String(plan.updatedAt).slice(0, 10)) : null;
  const day = days.find((d) => d.sequenceNo === selectedDay) ?? days[0];

  const handleRetryCatalog = async () => {
    if (catalogRetrying) return;
    setCatalogRetrying(true);
    await Promise.all([refetchSessions(), refetchExercises()]);
    setCatalogRetrying(false);
  };

  const handleClone = async () => {
    if (cloning) return;
    setCloning(true);
    const result = await clonePlan({ ownerId: plan.ownerId, planId });
    setCloning(false);
    if (!result.success) {
      Toast.show({ type: 'error', text1: 'No pudimos clonar el plan', text2: result.error });
      return;
    }
    Toast.show({ type: 'success', text1: 'Plan clonado' });
    onCloned?.(result.plan);
  };

  const handleDelete = async () => {
    const result = await deletePlan({ ownerId: plan.ownerId, planId });
    setDeleteModalVisible(false);
    if (!result.success) {
      Toast.show({ type: 'error', text1: 'No pudimos eliminar el plan', text2: result.error });
      return;
    }
    Toast.show({ type: 'success', text1: 'Plan eliminado' });
    onDeleted?.();
  };

  // Exportar no depende de la caché de Query: el documento se arma con el plan
  // ya cargado y el catálogo de sesiones que la pantalla tiene en memoria (de
  // ahí salen los nombres). `generatedAt` se sella al presionar, no al
  // renderizar.
  const handleExportPdf = async () => {
    if (exportingPdf) return;
    setExportingPdf(true);
    try {
      const sessionsById = new Map(sessions.map((session) => [String(session.id), session]));
      const sessionsDetail = summary.sessions.map((entry) => {
        const session = sessionsById.get(String(entry.sessionId));
        const exercises = session
          ? SESSION_ROLE_ORDER.flatMap((role) => (session.exercises ?? [])
            .filter((entryExercise) => entryExercise.role === role)
            .map((entryExercise) => {
              const exercise = exercisesById.get(entryExercise.exerciseId);
              if (!exercise) return null;
              return {
                roleLabel: SESSION_ROLE_META[entryExercise.role]?.label ?? 'Ejercicio',
                name: entryExercise.repeatCount > 1
                  ? `${entryExercise.repeatCount} × ${exercise.name}`
                  : exercise.name,
                statLine: buildExerciseStatLine(exercise, {
                  repeatCount: entryExercise.repeatCount,
                  restMinutes: entryExercise.restMinutes,
                }),
              };
            })
            .filter(Boolean))
          : [];
        return {
          name: entry.name,
          daysLabel: formatSessionDaysLabel(entry.days),
          exercises,
        };
      });

      const html = buildTrainingPlanPdfHtml({
        plan,
        sessions,
        sessionsDetail,
        ownerName: planOwner.user?.name ?? '',
        updatedAt: updatedAtLabel ?? '',
        generatedAt: new Date().toLocaleString('es-AR'),
      });
      await saveTrainingPlanPdf(html, trainingPlanPdfFileName(plan));
      // En web es el diálogo de impresión (el usuario elige "Guardar como
      // PDF"); en nativo, la hoja de compartir con el archivo ya generado.
      notifySuccess();
      Toast.show({ type: 'success', text1: 'PDF listo' });
    } catch (error) {
      notifyError();
      Toast.show({ type: 'error', text1: 'No pudimos generar el PDF', text2: error?.message ?? 'Volvé a intentarlo.' });
    } finally {
      setExportingPdf(false);
    }
  };

  const figure = (id, value, one, many) => (value > 0 ? { id, value, label: value === 1 ? one : many } : null);

  return (
    <View nativeID={ID} testID={ID}>
      <DetailHero
        actions={(
          <>
            {canManage ? <Button icon="pencil-outline" idPrefix={`${ID}-edit-button`} label="Editar" level="onHero" onPress={() => router.push(`/training-plans/${planId}/edit`)} /> : null}
            {canManage ? <Button icon="content-copy" idPrefix={`${ID}-clone-button`} label="Clonar" level="onHero" loading={cloning} onPress={handleClone} /> : null}
            <Button accessibilityLabel="Exportar el plan en PDF" disabled={sessionsLoading} icon="file-pdf-box" idPrefix={`${ID}-export-button`} label="PDF" level="onHero" loading={exportingPdf} onPress={handleExportPdf} />
            {canManage ? <Button accessibilityLabel="Eliminar el plan" icon="trash-can-outline" idPrefix={`${ID}-delete-button`} label="Eliminar" level="onHero" onPress={() => setDeleteModalVisible(true)} /> : null}
          </>
        )}
        figures={[
          figure('days', summary.dayCount, 'día', 'días'),
          figure('sessions', summary.uniqueSessionCount, 'sesión distinta', 'sesiones distintas'),
          figure('presencial', summary.trainingPresencialCount, 'presencial', 'presenciales'),
          figure('async', summary.trainingAsyncCount, 'asíncrona', 'asíncronas'),
          figure('other', summary.otherActivityCount, 'otra actividad', 'otras actividades'),
          figure('rest', summary.restDays, 'descanso', 'descansos'),
        ]}
        idPrefix={ID}
        subtitle={plan.description?.trim() || null}
        title={displayName(plan.name)}
      />
      <DetailBody idPrefix={ID}>
        {sessionsError || exercisesError ? <ErrorState idPrefix={`${ID}-catalog-error`} message="No pudimos cargar las sesiones de este plan." onRetry={handleRetryCatalog} retrying={catalogRetrying} /> : null}
        <PlanWeeks days={days} onSelectDay={setSelectedDay} selectedDay={selectedDay} sessions={sessions} wide={wide} />
        {day ? (
          <View className="mt-4 border-t border-line-strong-light pt-4 dark:border-slate-700" nativeID={`${ID}-day`} testID={`${ID}-day`}>
            <Text className="mb-2 text-[13px] font-bold text-muted-light dark:text-slate-400" nativeID={`${ID}-day-title`} testID={`${ID}-day-title`}>Día {day.sequenceNo}</Text>
            {day.activities.length === 0 ? <Text className="text-sm text-on-light dark:text-slate-200" nativeID={`${ID}-day-rest`} testID={`${ID}-day-rest`}>Descanso</Text> : null}
            {exercisesLoading && day.activities.length ? <ActivityIndicator color={colors.accent} nativeID={`${ID}-day-loading`} testID={`${ID}-day-loading`} /> : day.activities.map((activity, index) => (
              <ActivityDetail activity={activity} exercisesById={exercisesById} first={index === 0} key={activity.position} loading={sessionsLoading} session={sessions.find((s) => s.id === activity.sessionId)} wide={wide} />
            ))}
          </View>
        ) : null}
        <Text className="mt-5 text-xs text-muted-light dark:text-slate-400" nativeID={`${ID}-meta`} testID={`${ID}-meta`}>
          {[planOwner.user?.name ? `Creado por ${planOwner.user.name}` : null, updatedAtLabel ? `Actualizado el ${updatedAtLabel}` : null].filter(Boolean).join('. ')}
        </Text>
      </DetailBody>
      <DeleteTrainingPlanModal onCancel={() => setDeleteModalVisible(false)} onConfirm={handleDelete} planName={plan.name} visible={deleteModalVisible} />
    </View>
  );
}
