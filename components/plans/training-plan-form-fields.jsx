import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useSessions } from '../../hooks/use-sessions.js';
import { useExercises } from '../../hooks/use-exercises.js';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { planDayTone } from '../../utils/catalog-usage.js';
import { IconButton } from '../shared/icon-button.jsx';
import { SectionCard } from '../forms/section-card.jsx';
import { InputField } from '../forms/fields.jsx';
import { IconTooltip } from '../shared/icon-tooltip.jsx';
import { SessionExercisesPreview } from './session-exercises-preview.jsx';
import { CalendarDayFields } from '../team/calendar-day-fields.jsx';
import { Button } from '../shared/button.jsx';
import { ConfirmDestructiveModal } from '../shared/confirm-destructive-modal.jsx';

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
              className="h-11 w-11 items-center justify-center rounded-xl hover:bg-surface-light-3 active:opacity-70 dark:hover:bg-slate-800"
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

// El día elegido, con sus actividades. Sin actividades es descanso: no se guarda
// un tipo de día, se lee de que la lista está vacía.
function DayEditor({ day, sessions, onAddActivity, onChangeActivity, onRemoveActivity }) {
  const id = `plan-day-${day.sequenceNo}`;
  return (
    <View nativeID={id} testID={id}>
      <View className="mb-3 flex-row items-center justify-between gap-3" nativeID={`${id}-header`} testID={`${id}-header`}>
        <Text accessibilityRole="header" className="text-lg font-bold text-on-light dark:text-white" nativeID={`${id}-label`} testID={`${id}-label`}>Día {day.sequenceNo}</Text>
        <Button icon="plus" idPrefix={`${id}-add-activity-button`} label="Agregar actividad" level="tonal" onPress={onAddActivity} />
      </View>
      {day.activities.length === 0 ? <Text className="py-3 text-sm text-muted-light dark:text-slate-400" nativeID={`${id}-rest`} testID={`${id}-rest`}>Sin actividades: queda como descanso.</Text> : null}
      <View className="gap-4" nativeID={`${id}-activities`} testID={`${id}-activities`}>
        {day.activities.map((activity) => (
          <ActivityRow
            activity={activity}
            canRemove
            idPrefix={`${id}-activity-${activity.position}`}
            key={activity.position}
            onChangeActivity={(updates) => onChangeActivity(activity.position, updates)}
            onRemove={() => onRemoveActivity(activity.position)}
            sessions={sessions}
          />
        ))}
      </View>
    </View>
  );
}

const TONE = {
  presencial: 'border-transparent bg-tonal dark:bg-tonal-dark',
  async: 'border-dashed border-accent-deep dark:border-primary',
  rest: 'border-line-light dark:border-slate-700',
};

// En el teléfono, una semana por renglón.
function DayPicker({ days, value, onChange, invalid = [] }) {
  const colors = useThemeColors();
  const wide = useContentIsWide();
  return (
    <View className="mb-4 flex-row flex-wrap gap-1.5 border-b border-line-light pb-4 dark:border-slate-800" nativeID="plan-day-picker" testID="plan-day-picker">
      {days.map((day) => {
        const selected = day.sequenceNo === value;
        const id = `plan-day-picker-${day.sequenceNo}`;
        return (
          <Pressable accessibilityLabel={`Día ${day.sequenceNo}, ${day.activities.length ? `${day.activities.length} ${day.activities.length === 1 ? 'actividad' : 'actividades'}` : 'descanso'}${invalid.includes(day.sequenceNo) ? ', falta completar' : ''}`} accessibilityRole="button" accessibilityState={{ selected }} className={`h-11 items-center justify-center rounded-xl border hover:opacity-80 active:opacity-70 ${invalid.includes(day.sequenceNo) ? 'border-rose-500 bg-rose-50 dark:border-rose-500 dark:bg-rose-950' : TONE[planDayTone(day)]}`} key={day.sequenceNo} nativeID={id} onPress={() => onChange(day.sequenceNo)} style={[{ width: wide ? 44 : '12.2%' }, selected ? { borderColor: colors.accent, borderStyle: 'solid', borderWidth: 2 } : null]} testID={id}>
            <Text className="text-sm font-bold text-on-light dark:text-white" nativeID={`${id}-label`} testID={`${id}-label`}>{day.sequenceNo}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function PlanSoFar({ days, sessions, onSelect }) {
  const nameOf = (activity) => (activity.kind === 'training' ? (sessions.find((s) => String(s.id) === String(activity.sessionId))?.name ?? 'Falta elegir la sesión') : (activity.otherName || 'Falta el nombre'));
  return (
    <SectionCard scope="plan-so-far" title="El plan hasta ahora">
      {days.map((day, index) => (
        <Pressable accessibilityRole="button" className={`min-h-[40px] flex-row items-center gap-3 hover:opacity-80 active:opacity-70 ${index ? 'border-t border-line-light dark:border-slate-800' : ''}`} key={day.sequenceNo} nativeID={`plan-so-far-${day.sequenceNo}`} onPress={() => onSelect(day.sequenceNo)} testID={`plan-so-far-${day.sequenceNo}`}>
          <Text className="w-12 text-[13px] font-semibold text-on-light dark:text-white" nativeID={`plan-so-far-${day.sequenceNo}-day`} testID={`plan-so-far-${day.sequenceNo}-day`}>Día {day.sequenceNo}</Text>
          <Text className={`min-w-0 flex-1 py-2 text-[13px] ${day.activities.length ? 'font-semibold text-on-light dark:text-slate-100' : 'text-muted-light dark:text-slate-400'}`} nativeID={`plan-so-far-${day.sequenceNo}-text`} testID={`plan-so-far-${day.sequenceNo}-text`}>{day.activities.length ? day.activities.map(nameOf).join(', ') : 'Descanso'}</Text>
        </Pressable>
      ))}
    </SectionCard>
  );
}

// Lo tipeado es un borrador hasta salir del campo: aplicarlo tecla a tecla no
// deja escribir "14". Si achicar descarta días con actividades, se confirma.
function DayCount({ days, onChange }) {
  const count = days.length;
  const [draft, setDraft] = useState(String(count));
  const [pending, setPending] = useState(null);

  useEffect(() => { setDraft(String(count)); }, [count]);

  const apply = (next) => {
    const clamped = Math.max(2, Math.min(31, next));
    if (days.slice(clamped).some((d) => d.activities.length)) {
      setPending(clamped);
      return;
    }
    setDraft(String(clamped));
    onChange(clamped);
  };
  const commit = () => apply(Number(draft) || count);
  const cancel = () => { setPending(null); setDraft(String(count)); };
  const confirm = () => { onChange(pending); setPending(null); };

  return (
    <>
      <View className="flex-row items-center justify-between gap-3" nativeID="plan-day-count" testID="plan-day-count">
      <Text className="text-[13px] font-bold text-on-light dark:text-slate-200" nativeID="plan-day-count-label" testID="plan-day-count-label">Cantidad de días</Text>
      <View className="flex-row items-center gap-1 rounded-xl bg-surface-light-3 p-1 dark:bg-surface-2" nativeID="plan-day-count-control" testID="plan-day-count-control">
        <IconButton disabled={count <= 2} icon="minus" idPrefix="plan-day-count-remove-button" label="Quitar último día" onPress={() => apply(count - 1)} size={40} />
        <View className="w-14" nativeID="plan-day-count-input" testID="plan-day-count-input">
          <InputField className="mb-0" dense hideErrorRow hideLabel keyboardType="number-pad" label="Cantidad de días" onBlur={commit} onChange={(v) => setDraft(v.replace(/[^0-9]/g, '').slice(0, 2))} onSubmitEditing={commit} value={draft} />
        </View>
        <IconButton disabled={count >= 31} icon="plus" idPrefix="plan-day-count-add-button" label="Agregar día" onPress={() => apply(count + 1)} size={40} />
      </View>
      </View>
      <ConfirmDestructiveModal
        confirmLabel="Quitar días"
        description={`Los días después del ${pending} tienen actividades cargadas y se van a perder.`}
        idPrefix="plan-day-count-confirm"
        onCancel={cancel}
        onConfirm={confirm}
        title="Quitar días del plan"
        visible={pending !== null}
      />
    </>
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

  const wide = useContentIsWide();
  const [selected, setSelected] = useState(1);
  const count = form.days.length;
  const day = form.days.find((d) => d.sequenceNo === selected) ?? form.days[count - 1];

  return (
    <View className={wide ? 'flex-row items-start gap-5' : ''} nativeID="plan-form-columns" testID="plan-form-columns">
      <View className={wide ? 'min-w-0 flex-1' : ''} nativeID="plan-form-main" testID="plan-form-main">
        <SectionCard scope="plan-form-data" title="Datos del plan">
          <InputField autoFocus={autoFocusName} error={form.errors.name} label="Nombre del plan" onChange={form.setName} placeholder="Ej. Base 5K, nivel inicial" required value={form.name} />
          <InputField hideErrorRow label="Descripción (opcional)" onChange={form.setDescription} placeholder="Para quién es, qué objetivo tiene." value={form.description} />
          <DayCount days={form.days} onChange={form.setDayCount} />
        </SectionCard>

        <SectionCard scope="plan-form-days" title="Días">
          {form.errors.days ? <Text className="mb-3 text-[13px] font-semibold text-rose-700 dark:text-rose-400" nativeID="plan-days-error" testID="plan-days-error">{form.errors.days}</Text> : null}
          <DayPicker days={form.days} invalid={form.errors.dayNumbers} onChange={setSelected} value={day.sequenceNo} />
          <DayEditor
            day={day}
            key={day.sequenceNo}
            onAddActivity={() => form.addActivity(day.sequenceNo)}
            onChangeActivity={(position, updates) => form.updateActivity(day.sequenceNo, position, updates)}
            onRemoveActivity={(position) => form.removeActivity(day.sequenceNo, position)}
            sessions={sessions}
          />
        </SectionCard>
      </View>
      {wide ? <View className="w-[320px]" nativeID="plan-form-aside" testID="plan-form-aside"><PlanSoFar days={form.days} onSelect={setSelected} sessions={sessions} /></View> : null}
    </View>
  );
}
