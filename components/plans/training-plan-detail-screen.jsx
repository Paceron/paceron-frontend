import { useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { isMobile } from '../../utils/platform.js';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../store/auth-store.js';
import { useTrainingPlan, useTrainingPlanMutations } from '../../hooks/use-training-plans.js';
import { useSessions } from '../../hooks/use-sessions.js';
import { useExercises } from '../../hooks/use-exercises.js';
import { usePullToRefresh } from '../../hooks/use-pull-to-refresh.js';
import { SectionCard } from '../forms/section-card.jsx';
import { RequireAuth } from '../guards/require-auth.jsx';
import { ScreenCard } from '../shared/screen-card.jsx';
import { PageReveal } from '../shared/page-reveal.jsx';
import { FormScreenSkeleton } from '../shared/form-screen-skeleton.jsx';
import { DeleteTrainingPlanModal } from './delete-training-plan-modal.jsx';
import { EXERCISE_KIND_META, DAY_KIND_META, SESSION_ROLE_ORDER, SESSION_ROLE_META, buildExerciseStatLine } from './exercise-kind-meta.js';
import { densifyPlanDays } from '../../utils/training-plan-days.js';

// Fila de ejercicio individual, "al estilo gimnasio" — ícono + color por
// tipo (EXERCISE_KIND_META), nombre, y el dato que importa (minutos,
// distancia, velocidad). `repeatCount` > 1 es una serie: se antepone
// "N ×" al nombre y se suma el descanso entre repeticiones.
function ExerciseRow({ idPrefix, roleLabel, exercise, repeatCount = 1, restMinutes = 0 }) {
  if (!exercise) return null;
  const meta = EXERCISE_KIND_META[exercise.kind] ?? EXERCISE_KIND_META.liviano;
  const statLine = buildExerciseStatLine(exercise, { repeatCount, restMinutes });

  return (
    <View className="flex-row items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 dark:border-slate-700 dark:bg-surface" nativeID={idPrefix} testID={idPrefix}>
      <View className={`h-9 w-9 items-center justify-center rounded-full ${meta.bg}`} nativeID={`${idPrefix}-icon`} testID={`${idPrefix}-icon`}>
        <MaterialCommunityIcons color={meta.iconColor} name={meta.icon} size={18} />
      </View>
      <View className="flex-1" nativeID={`${idPrefix}-info`} testID={`${idPrefix}-info`}>
        <Text className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400" nativeID={`${idPrefix}-role`} testID={`${idPrefix}-role`}>
          {roleLabel}
        </Text>
        <Text className="text-sm font-semibold text-slate-900 dark:text-white" nativeID={`${idPrefix}-name`} testID={`${idPrefix}-name`}>
          {repeatCount > 1 ? `${repeatCount} × ` : ''}{exercise.name}
        </Text>
        {statLine && (
          <Text className="text-xs text-slate-500 dark:text-slate-400" nativeID={`${idPrefix}-stat`} testID={`${idPrefix}-stat`}>
            {statLine}
          </Text>
        )}
      </View>
    </View>
  );
}

// Una actividad se despliega al tocarla — pedido explícito del usuario:
// "cuando hagas click en el div del plan se desplieguen cada uno de los
// ejercicios individualmente, al estilo de cuando ves los ejercicios de
// una sesión en un gimnasio". Colapsada muestra el tipo (con su
// color/ícono, DAY_KIND_META) y, si es de entrenamiento, el nombre de la
// sesión; expandida muestra warmup/principal/vuelta a la calma como
// filas propias (ExerciseRow). Solo una actividad de entrenamiento con
// sesión resuelta tiene algo para desplegar — las demás no muestran
// chevron ni responden al toque.
function ActivityRow({ idPrefix, activity, session, exercisesById, showPosition = false }) {
  const colors = useThemeColors();
  const [expanded, setExpanded] = useState(false);
  const kindMeta = DAY_KIND_META[activity.kind] ?? DAY_KIND_META.other;
  const canExpand = activity.kind === 'training' && Boolean(session);
  const subtitle = activity.kind === 'other' ? activity.otherName : activity.kind === 'training' ? (session?.name ?? 'Sesión no encontrada') : kindMeta.label;

  const header = (
    <View className="flex-1 flex-row items-center gap-3" nativeID={`${idPrefix}-header-content`} testID={`${idPrefix}-header-content`}>
      <View className={`h-9 w-9 items-center justify-center rounded-full ${kindMeta.bg}`} nativeID={`${idPrefix}-kind-icon`} testID={`${idPrefix}-kind-icon`}>
        <MaterialCommunityIcons color={kindMeta.iconColor} name={kindMeta.icon} size={16} />
      </View>
      <View className="flex-1" nativeID={`${idPrefix}-label-group`} testID={`${idPrefix}-label-group`}>
        {showPosition ? (
          <Text className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400" nativeID={`${idPrefix}-position-label`} testID={`${idPrefix}-position-label`}>
            {`Actividad ${activity.position}`}
          </Text>
        ) : null}
        <Text className="text-xs text-slate-500 dark:text-slate-400" nativeID={`${idPrefix}-subtitle`} testID={`${idPrefix}-subtitle`}>
          {subtitle}
        </Text>
      </View>
    </View>
  );

  if (!canExpand) {
    return (
      <View className="flex-row items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-surface" nativeID={idPrefix} testID={idPrefix}>
        {header}
      </View>
    );
  }

  const orderedEntries = SESSION_ROLE_ORDER.flatMap((role) => session.exercises.filter((e) => e.role === role));

  return (
    <View className="rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-surface" nativeID={idPrefix} testID={idPrefix}>
      <Pressable
        accessibilityLabel={`${expanded ? 'Ocultar' : 'Ver'} ejercicios de la sesión${showPosition ? ` · Actividad ${activity.position}` : ''}`}
        accessibilityRole="button"
        className="flex-row items-center gap-2 px-4 py-3 active:opacity-80"
        nativeID={`${idPrefix}-toggle`}
        onPress={() => setExpanded((v) => !v)}
        testID={`${idPrefix}-toggle`}
      >
        {header}
        <MaterialCommunityIcons color={colors.onSurfaceVariant} name={expanded ? 'chevron-up' : 'chevron-down'} size={20} />
      </Pressable>

      {expanded && (
        <View className="gap-2 border-t border-slate-200 px-4 py-3 dark:border-slate-700" nativeID={`${idPrefix}-exercises`} testID={`${idPrefix}-exercises`}>
          {activity.isPresencial && (
            <View className="mb-1 flex-row items-center gap-1.5" nativeID={`${idPrefix}-presencial-summary`} testID={`${idPrefix}-presencial-summary`}>
              <MaterialCommunityIcons color={colors.onSurfaceVariant} name="map-marker-outline" size={14} />
              <Text className="text-xs text-slate-500 dark:text-slate-400" nativeID={`${idPrefix}-presencial-summary-label`} testID={`${idPrefix}-presencial-summary-label`}>
                Presencial · {activity.presencialTimeFrom}–{activity.presencialTimeTo}
                {activity.presencialLocation?.label ? ` · ${activity.presencialLocation.label}` : ''}
              </Text>
            </View>
          )}
          {orderedEntries.map((entry) => (
            <ExerciseRow
              exercise={exercisesById.get(entry.exerciseId)}
              idPrefix={`${idPrefix}-${entry.localKey}`}
              key={entry.localKey}
              repeatCount={entry.repeatCount}
              restMinutes={entry.restMinutes}
              roleLabel={SESSION_ROLE_META[entry.role].label}
            />
          ))}
        </View>
      )}
    </View>
  );
}

// Un slot de día agrupa 0..N actividades (Tarea 12, §7.3 de la spec) —
// sin actividades es un día de descanso: la etiqueta "Descanso" se
// calcula acá, al leer, nunca se guarda. Con actividades, cada una se
// despliega por separado (ActivityRow) dentro de la misma tarjeta de día.
function DayRow({ day, sessions, exercisesById }) {
  const idPrefix = `plan-detail-day-${day.sequenceNo}`;
  const restMeta = DAY_KIND_META.rest;

  return (
    <View nativeID={idPrefix} testID={idPrefix}>
      <Text className="mb-1.5 text-sm font-semibold text-slate-900 dark:text-white" nativeID={`${idPrefix}-label`} testID={`${idPrefix}-label`}>
        {`Día ${day.sequenceNo}`}
      </Text>
      {day.activities.length === 0 ? (
        <View className={`flex-row items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-900`} nativeID={`${idPrefix}-rest`} testID={`${idPrefix}-rest`}>
          <View className={`h-9 w-9 items-center justify-center rounded-full ${restMeta.bg}`} nativeID={`${idPrefix}-rest-icon`} testID={`${idPrefix}-rest-icon`}>
            <MaterialCommunityIcons color={restMeta.iconColor} name={restMeta.icon} size={16} />
          </View>
          <Text className="text-xs text-slate-500 dark:text-slate-400" nativeID={`${idPrefix}-rest-label`} testID={`${idPrefix}-rest-label`}>
            {restMeta.label}
          </Text>
        </View>
      ) : (
        <View className="gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2 dark:border-slate-700 dark:bg-slate-900" nativeID={`${idPrefix}-activities`} testID={`${idPrefix}-activities`}>
          {day.activities.map((activity) => (
            <ActivityRow
              activity={activity}
              exercisesById={exercisesById}
              idPrefix={`${idPrefix}-activity-${activity.position}`}
              key={activity.position}
              session={sessions.find((s) => s.id === activity.sessionId)}
              showPosition={day.activities.length > 1}
            />
          ))}
        </View>
      )}
    </View>
  );
}

function TrainingPlanDetailScreenContent({ planId }) {
  const router = useRouter();
  const colors = useThemeColors();
  const userId = useAuthStore((s) => s.userId);
  const activeRole = useAuthStore((s) => s.activeRole);
  const { plan, loading } = useTrainingPlan(planId);
  const { deletePlan, clonePlan } = useTrainingPlanMutations();
  // Sesiones/ejercicios son del catálogo de QUIEN CREÓ el plan
  // (plan.ownerId) — no del usuario que está mirando la pantalla, que
  // puede ser un corredor viendo un plan que no es suyo.
  const { sessions } = useSessions(plan?.ownerId);
  const { exercises } = useExercises(plan?.ownerId);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [cloning, setCloning] = useState(false);

  const queryClient = useQueryClient();
  const { refreshing, onRefresh } = usePullToRefresh(() => Promise.all([
    queryClient.invalidateQueries({ queryKey: ['training-plan', planId] }),
    plan?.ownerId ? Promise.all([
      queryClient.invalidateQueries({ queryKey: ['sessions', plan.ownerId] }),
      queryClient.invalidateQueries({ queryKey: ['exercises', plan.ownerId] }),
    ]) : Promise.resolve(),
  ]));

  if (loading) {
    return <FormScreenSkeleton idPrefix="training-plan-detail" onBack={() => router.back()} />;
  }

  if (!plan) {
    return (
      <View className="flex-1 items-center justify-center bg-paper px-6 dark:bg-ink" nativeID="training-plan-detail-not-found" testID="training-plan-detail-not-found">
        <Text className="mb-4 text-center text-sm text-slate-500 dark:text-slate-400" nativeID="training-plan-detail-not-found-label" testID="training-plan-detail-not-found-label">
          No encontramos este plan.
        </Text>
        <Pressable
          className="h-11 flex-row items-center gap-2 rounded-full bg-primary px-6 active:opacity-80"
          nativeID="training-plan-detail-not-found-back-button"
          onPress={() => router.back()}
          testID="training-plan-detail-not-found-back-button"
        >
          <Text className="text-sm font-semibold uppercase tracking-wide text-[#111518]" nativeID="training-plan-detail-not-found-back-button-label" testID="training-plan-detail-not-found-back-button-label">
            Volver
          </Text>
        </Pressable>
      </View>
    );
  }

  // Mismo criterio que canDeleteTeam en equipos — sin modelo de
  // "administra este plan" más allá de ser el dueño y estar viendo la app
  // como entrenador ahora mismo.
  const canManage = activeRole === 'trainer' && plan.ownerId === userId;
  const exercisesById = new Map(exercises.map((e) => [e.id, e]));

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
    router.push(`/training-plans/${result.plan.id}`);
  };

  const handleDelete = async () => {
    const result = await deletePlan({ ownerId: plan.ownerId, planId });
    setDeleteModalVisible(false);
    if (!result.success) {
      Toast.show({ type: 'error', text1: 'No pudimos eliminar el plan', text2: result.error });
      return;
    }
    Toast.show({ type: 'success', text1: 'Plan eliminado' });
    router.back();
  };

  return (
    <PageReveal idPrefix="training-plan-detail-screen-page-reveal">
    <ScrollView
      className="flex-1 bg-paper dark:bg-ink"
      contentContainerClassName="px-4 py-6"
      nativeID="training-plan-detail-screen-scroll"
      refreshControl={isMobile ? <RefreshControl onRefresh={onRefresh} refreshing={refreshing} tintColor={colors.primary} /> : undefined}
      showsVerticalScrollIndicator={false}
      testID="training-plan-detail-screen-scroll"
    >
      <ScreenCard nativeID="training-plan-detail-screen-container" testID="training-plan-detail-screen-container">
        <Pressable
          className="mb-6 flex-row items-center gap-1.5 self-start py-1 pr-1 hover:opacity-70 active:opacity-70"
          nativeID="training-plan-detail-back-button"
          onPress={() => router.back()}
          testID="training-plan-detail-back-button"
        >
          <MaterialCommunityIcons color={colors.onSurfaceVariant} name="arrow-left" size={18} />
          <Text className="text-sm font-medium text-slate-500 dark:text-slate-400" nativeID="training-plan-detail-back-button-label" testID="training-plan-detail-back-button-label">
            Volver
          </Text>
        </Pressable>

        <View className="mb-5 flex-row items-start justify-between gap-2" nativeID="training-plan-detail-header" testID="training-plan-detail-header">
          <View className="flex-1" nativeID="training-plan-detail-header-info" testID="training-plan-detail-header-info">
            <View className="mb-1 flex-row flex-wrap items-center gap-2" nativeID="training-plan-detail-title-row" testID="training-plan-detail-title-row">
              <Text className="text-xl text-slate-900 dark:text-white" nativeID="training-plan-detail-name" style={{ fontFamily: 'Orbitron_700Bold' }} testID="training-plan-detail-name">
                {plan.name}
              </Text>
            </View>
            <Text className="text-sm text-slate-500 dark:text-slate-400" nativeID="training-plan-detail-duration" testID="training-plan-detail-duration">
              {plan.dayCount} días
            </Text>
          </View>
        </View>

        {canManage && (
          <View className="mb-5 flex-row flex-wrap gap-2" nativeID="training-plan-detail-actions" testID="training-plan-detail-actions">
            <Pressable
              className="flex-row items-center gap-1.5 rounded-full border border-slate-200 px-4 py-2 hover:bg-slate-100 active:opacity-70 dark:border-slate-700 dark:hover:bg-slate-800"
              nativeID="training-plan-detail-edit-button"
              onPress={() => router.push(`/training-plans/${planId}/edit`)}
              testID="training-plan-detail-edit-button"
            >
              <MaterialCommunityIcons color={colors.onSurfaceVariant} name="pencil-outline" size={16} />
              <Text className="text-sm font-semibold text-slate-700 dark:text-slate-200" nativeID="training-plan-detail-edit-button-label" testID="training-plan-detail-edit-button-label">Editar</Text>
            </Pressable>
            <Pressable
              className="flex-row items-center gap-1.5 rounded-full border border-slate-200 px-4 py-2 hover:bg-slate-100 active:opacity-70 dark:border-slate-700 dark:hover:bg-slate-800 disabled:opacity-60"
              disabled={cloning}
              nativeID="training-plan-detail-clone-button"
              onPress={handleClone}
              testID="training-plan-detail-clone-button"
            >
              {cloning ? <ActivityIndicator color={colors.onSurfaceVariant} size="small" /> : <MaterialCommunityIcons color={colors.onSurfaceVariant} name="content-copy" size={16} />}
              <Text className="text-sm font-semibold text-slate-700 dark:text-slate-200" nativeID="training-plan-detail-clone-button-label" testID="training-plan-detail-clone-button-label">Clonar</Text>
            </Pressable>
            <Pressable
              className="flex-row items-center gap-1.5 rounded-full border border-red-200 px-4 py-2 hover:bg-red-50 active:opacity-70 dark:border-red-900/50 dark:hover:bg-red-900/20"
              nativeID="training-plan-detail-delete-button"
              onPress={() => setDeleteModalVisible(true)}
              testID="training-plan-detail-delete-button"
            >
              <MaterialCommunityIcons color={colors.error} name="trash-can-outline" size={16} />
              <Text className="text-sm font-semibold text-red-600 dark:text-red-400" nativeID="training-plan-detail-delete-button-label" testID="training-plan-detail-delete-button-label">Borrar</Text>
            </Pressable>
          </View>
        )}

        <SectionCard icon="information-outline" title="Sobre el plan" variant="nested">
          <Text className="text-sm leading-5 text-slate-700 dark:text-slate-200" nativeID="training-plan-detail-description" testID="training-plan-detail-description">
            {plan.description?.trim() ? plan.description : 'Sin descripción.'}
          </Text>
        </SectionCard>

        <SectionCard icon="calendar-week" title="Días del plan" variant="nested">
          <View className="gap-2" nativeID="training-plan-detail-days-list" testID="training-plan-detail-days-list">
            {densifyPlanDays(plan.dayCount, plan.days).map((day) => (
              <DayRow
                day={day}
                exercisesById={exercisesById}
                key={day.sequenceNo}
                sessions={sessions}
              />
            ))}
          </View>
        </SectionCard>
      </ScreenCard>

      <DeleteTrainingPlanModal
        onCancel={() => setDeleteModalVisible(false)}
        onConfirm={handleDelete}
        planName={plan.name}
        visible={deleteModalVisible}
      />
    </ScrollView>
    </PageReveal>
  );
}

export function TrainingPlanDetailScreen({ planId }) {
  return (
    <RequireAuth>
      <TrainingPlanDetailScreenContent planId={planId} />
    </RequireAuth>
  );
}
