import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useSessions } from '../../hooks/use-sessions.js';
import { useExercises } from '../../hooks/use-exercises.js';
import { SectionCard } from '../forms/section-card.jsx';
import { InputField } from '../forms/fields.jsx';
import { IconTooltip } from '../shared/icon-tooltip.jsx';
import { DAY_KIND_META } from './exercise-kind-meta.js';
import { SessionExercisesPreview } from './session-exercises-preview.jsx';
import { CalendarDayFields } from '../team/calendar-day-fields.jsx';

// Una actividad dentro de un slot de día — misma geometría de campos que
// una asignación de calendario (CalendarDayFields, "contenido de un día
// de calendario": kind, sesión, presencial+horario+ubicación), reusada
// tal cual acá (Tarea 12, §7.3/§8.6 de la spec de
// docs/superpowers/specs/2026-11-21-multi-assignment-per-day-design.md):
// un slot de plan ahora puede tener N de estas filas, cada una con su
// `position`, y el quitar-fila vive a este nivel (no hay "quitar día",
// un día vacío ES el descanso).
function ActivityRow({ idPrefix, activity, sessions, onChangeActivity, onRemove, canRemove }) {
  const colors = useThemeColors();
  const selectedSession = sessions.find((s) => s.id === activity.sessionId);

  return (
    <View className="rounded-xl border border-line-light bg-surface-light p-3 dark:border-slate-700 dark:bg-surface" nativeID={idPrefix} testID={idPrefix}>
      <View className="mb-2 flex-row items-center justify-between" nativeID={`${idPrefix}-row-header`} testID={`${idPrefix}-row-header`}>
        <Text className="text-xs font-semibold text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-position-label`} testID={`${idPrefix}-position-label`}>
          {`Actividad ${activity.position}`}
        </Text>
        {canRemove && (
          <IconTooltip idPrefix={`${idPrefix}-remove-button-tooltip`} label="Quitar actividad">
            <Pressable
              accessibilityLabel="Quitar actividad"
              accessibilityRole="button"
              className="h-8 w-8 items-center justify-center rounded-full hover:bg-surface-light-3 active:opacity-70 dark:hover:bg-slate-800"
              nativeID={`${idPrefix}-remove-button`}
              onPress={onRemove}
              testID={`${idPrefix}-remove-button`}
            >
              <MaterialCommunityIcons color={colors.onSurfaceVariant} name="close" size={16} />
            </Pressable>
          </IconTooltip>
        )}
      </View>

      <CalendarDayFields
        idPrefix={idPrefix}
        isPresencial={activity.isPresencial}
        kind={activity.kind}
        onIsPresencialChange={(v) => onChangeActivity({ isPresencial: v })}
        onKindChange={(kind) => onChangeActivity(kind === 'training'
          ? { kind, otherName: null, sessionId: activity.sessionId }
          : { kind, otherName: activity.otherName ?? '', sessionId: null, isPresencial: false, presencialTimeFrom: '', presencialTimeTo: '', presencialLocation: null })}
        onOtherNameChange={(text) => onChangeActivity({ otherName: text })}
        onPresencialLocationChange={(v) => onChangeActivity({ presencialLocation: v })}
        onPresencialTimeFromChange={(v) => onChangeActivity({ presencialTimeFrom: v })}
        onPresencialTimeToChange={(v) => onChangeActivity({ presencialTimeTo: v })}
        onSessionIdChange={(sessionId) => onChangeActivity({ sessionId })}
        otherName={activity.otherName ?? ''}
        presencialLocation={activity.presencialLocation}
        presencialTimeFrom={activity.presencialTimeFrom ?? ''}
        presencialTimeTo={activity.presencialTimeTo ?? ''}
        sessionId={activity.sessionId ?? ''}
        sessionOptions={sessions.map((s) => ({ id: s.id, name: s.name }))}
      />
      {activity.kind === 'training' && selectedSession && <SessionExercisesPreview session={selectedSession} />}
    </View>
  );
}

// Fila por día — un slot sin actividades se rotula "Descanso"
// (DAY_KIND_META.rest, el único lugar del front donde ese concepto
// sobrevive, §7.3): nunca se guarda un `kind` de día, se calcula de
// `activities.length === 0` cada vez que se lee. Con actividades, cada
// una es un ActivityRow independiente — "Agregar actividad" apila una
// más al final del slot, nunca reemplaza. Colapsa en mobile/web angosto
// (mismo mecanismo que la DayRow de solo lectura en
// training-plan-detail-screen.jsx) para no abrumar con 7+ cards abiertas
// a la vez; en web ancho arranca expandida porque hay espacio de sobra.
function DayRow({ day, sessions, onAddActivity, onChangeActivity, onRemoveActivity }) {
  const colors = useThemeColors();
  const [expanded, setExpanded] = useState(false);
  const idPrefix = `plan-day-${day.sequenceNo}`;
  const isEmpty = day.activities.length === 0;
  const restMeta = DAY_KIND_META.rest;

  const summaryChip = isEmpty ? (
    <View className={`flex-row items-center gap-1 rounded-full px-2 py-1 ${restMeta.bg}`} nativeID={`${idPrefix}-summary-chip`} testID={`${idPrefix}-summary-chip`}>
      <MaterialCommunityIcons color={restMeta.iconColor} name={restMeta.icon} size={14} />
      <Text className={`text-xs font-semibold ${restMeta.text}`} nativeID={`${idPrefix}-summary-chip-label`} testID={`${idPrefix}-summary-chip-label`}>
        {restMeta.label}
      </Text>
    </View>
  ) : (
    <View className="flex-row items-center gap-1 rounded-full bg-primary-tint px-2 py-1 dark:bg-primary/15" nativeID={`${idPrefix}-summary-chip`} testID={`${idPrefix}-summary-chip`}>
      <Text className="text-xs font-semibold text-on-primary-tint dark:text-primary" nativeID={`${idPrefix}-summary-chip-label`} testID={`${idPrefix}-summary-chip-label`}>
        {day.activities.length === 1 ? '1 actividad' : `${day.activities.length} actividades`}
      </Text>
    </View>
  );

  return (
    <View className="rounded-xl border border-line-light bg-surface-light-2 px-3 py-2 dark:border-slate-700 dark:bg-slate-900" nativeID={idPrefix} testID={idPrefix}>
      <Pressable
        accessibilityLabel={`Día ${day.sequenceNo}, ${isEmpty ? restMeta.label : `${day.activities.length} actividades`}, ${expanded ? 'ocultar detalle' : 'ver detalle'}`}
        accessibilityRole="button"
        className="flex-row items-center gap-2 active:opacity-80"
        nativeID={`${idPrefix}-toggle`}
        onPress={() => setExpanded((v) => !v)}
        testID={`${idPrefix}-toggle`}
      >
        <Text className="flex-1 text-sm font-semibold text-on-light dark:text-white" nativeID={`${idPrefix}-label`} testID={`${idPrefix}-label`}>
          {`Día ${day.sequenceNo}`}
        </Text>
        {summaryChip}
        <MaterialCommunityIcons color={colors.onSurfaceVariant} name={expanded ? 'chevron-up' : 'chevron-down'} size={20} />
      </Pressable>

      {expanded && (
        <View className="gap-2 pt-2" nativeID={`${idPrefix}-expanded`} testID={`${idPrefix}-expanded`}>
          {isEmpty ? (
            <View className="flex-row items-center gap-2 rounded-xl border border-line-light bg-surface-light px-3 py-2.5 dark:border-slate-700 dark:bg-surface" nativeID={`${idPrefix}-rest-notice`} testID={`${idPrefix}-rest-notice`}>
              <MaterialCommunityIcons color={restMeta.iconColor} name={restMeta.icon} size={16} />
              <Text className="flex-1 text-xs text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-rest-notice-label`} testID={`${idPrefix}-rest-notice-label`}>
                Día de descanso — sin actividades cargadas.
              </Text>
            </View>
          ) : (
            <View className="gap-2" nativeID={`${idPrefix}-activities`} testID={`${idPrefix}-activities`}>
              {day.activities.map((activity) => (
                <ActivityRow
                  activity={activity}
                  canRemove
                  idPrefix={`${idPrefix}-activity-${activity.position}`}
                  key={activity.position}
                  onChangeActivity={(updates) => onChangeActivity(activity.position, updates)}
                  onRemove={() => onRemoveActivity(activity.position)}
                  sessions={sessions}
                />
              ))}
            </View>
          )}

          <Pressable
            accessibilityLabel="Agregar actividad"
            accessibilityRole="button"
            className="flex-row items-center justify-center gap-1.5 rounded-xl border border-dashed border-line-strong-light py-2.5 hover:bg-surface-light-3 active:opacity-70 dark:border-slate-600 dark:hover:bg-slate-800"
            nativeID={`${idPrefix}-add-activity-button`}
            onPress={onAddActivity}
            testID={`${idPrefix}-add-activity-button`}
          >
            <MaterialCommunityIcons color={colors.onSurfaceVariant} name="plus" size={16} />
            <Text className="text-xs font-semibold text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-add-activity-button-label`} testID={`${idPrefix}-add-activity-button-label`}>
              Agregar actividad
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

// Constructor de los días del plan. Un día es un slot de N actividades
// (Tarea 12) — "Agregar día"/"Quitar último día" cambian dayCount (y
// descartan las actividades del slot que cae afuera), "Agregar
// actividad" apila una fila más DENTRO de un día ya existente. Una
// actividad de tipo "Entrenamiento" ELIGE una sesión ya creada (catálogo
// del entrenador) en vez de armar warmup/main/cooldown de cero cada vez
// — ver enmienda 2026-08-26 de
// docs/superpowers/specs/2026-08-26-training-plans-design.md.
export function TrainingPlanFormFields({ form, autoFocusName = false }) {
  const userId = useAuthStore((s) => s.userId);
  const { sessions } = useSessions(userId);
  useExercises(userId); // precarga el cache que usa SessionExercisesPreview del picker de sesión

  return (
    <>
      <SectionCard icon="clipboard-text-outline" title="Datos del plan" variant="nested">
        <InputField autoFocus={autoFocusName} dense error={form.errors.name} label="Nombre del plan" onChange={form.setName} placeholder="Ej. Base 5K — nivel inicial" value={form.name} />
        <InputField dense hideErrorRow label="Descripción (opcional)" onChange={form.setDescription} placeholder="Para quién es, qué objetivo tiene." value={form.description} />
      </SectionCard>

      <SectionCard icon="calendar-week" title="Días del plan" variant="nested">
        {form.errors.days && (
          <View className="mb-4 rounded-xl bg-rose-50 px-4 py-3 dark:bg-rose-900/20" nativeID="plan-days-error" testID="plan-days-error">
            <Text className="text-xs text-rose-700 dark:text-rose-400" nativeID="plan-days-error-text" testID="plan-days-error-text">{form.errors.days}</Text>
          </View>
        )}

        <View className="mb-4 flex-row items-center justify-between" nativeID="plan-day-count-control" testID="plan-day-count-control">
          <InputField
            className="mb-0 w-32"
            dense
            hideErrorRow
            keyboardType="number-pad"
            label="Cantidad de días"
            onChange={(v) => form.setDayCount(Number(v) || form.days.length)}
            value={String(form.days.length)}
          />
          <View className="flex-row gap-2" nativeID="plan-day-count-buttons" testID="plan-day-count-buttons">
            <IconTooltip idPrefix="plan-day-count-remove-button-tooltip" label="Quitar último día">
              <Pressable
                accessibilityLabel="Quitar último día"
                className="h-10 w-10 items-center justify-center rounded-full border border-line-light disabled:opacity-40 dark:border-slate-700"
                disabled={form.days.length <= 2}
                nativeID="plan-day-count-remove-button"
                onPress={() => form.setDayCount(form.days.length - 1)}
                testID="plan-day-count-remove-button"
              >
                <MaterialCommunityIcons color="#94a3b8" name="minus" size={18} />
              </Pressable>
            </IconTooltip>
            <IconTooltip idPrefix="plan-day-count-add-button-tooltip" label="Agregar día">
              <Pressable
                accessibilityLabel="Agregar día"
                className="h-10 w-10 items-center justify-center rounded-full border border-line-light disabled:opacity-40 dark:border-slate-700"
                disabled={form.days.length >= 31}
                nativeID="plan-day-count-add-button"
                onPress={() => form.setDayCount(form.days.length + 1)}
                testID="plan-day-count-add-button"
              >
                <MaterialCommunityIcons color="#94a3b8" name="plus" size={18} />
              </Pressable>
            </IconTooltip>
          </View>
        </View>

        <View className="gap-2" nativeID="plan-days-list" testID="plan-days-list">
          {form.days.map((day) => (
            <DayRow
              day={day}
              key={day.sequenceNo}
              onAddActivity={() => form.addActivity(day.sequenceNo)}
              onChangeActivity={(position, updates) => form.updateActivity(day.sequenceNo, position, updates)}
              onRemoveActivity={(position) => form.removeActivity(day.sequenceNo, position)}
              sessions={sessions}
            />
          ))}
        </View>
      </SectionCard>
    </>
  );
}
