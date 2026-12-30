import { Text, View } from 'react-native';
import { FIELD_LABEL, InputField, TimeField } from '../forms/fields.jsx';
import { SegmentedControl } from '../shared/segmented-control.jsx';
import { ResponsiveSelectField } from '../forms/responsive-select-field.jsx';
import { LocationPicker } from '../shared/location-picker';

const KIND_OPTIONS = [
  { id: 'training', label: 'Entrenamiento' },
  { id: 'other', label: 'Otra actividad' },
];
const MODE_OPTIONS = [
  { id: 'presencial', label: 'Presencial' },
  { id: 'async', label: 'Asíncrona' },
];

// Campos de "contenido de un día de calendario" (kind, sesión,
// presencial+horario+ubicación) — extraído de group-calendar-day-screen.jsx
// para reusarlo tal cual en cada fila expandida del preview de
// stamp-plan-modal.jsx. Sin estado propio: el caller controla todo por
// props.
export function CalendarDayFields({
  idPrefix,
  kind, onKindChange,
  otherName, onOtherNameChange,
  sessionId, onSessionIdChange, sessionOptions,
  isPresencial, onIsPresencialChange,
  presencialTimeFrom, onPresencialTimeFromChange,
  presencialTimeTo, onPresencialTimeToChange,
  presencialLocation, onPresencialLocationChange,
  currentSessionInstance,
  disabled,
}) {

  return (
    <>
      <SegmentedControl className="mb-4" idPrefix={`${idPrefix}-kind`} onChange={disabled ? () => {} : onKindChange} options={KIND_OPTIONS} value={kind} />

      {kind === 'other' && (
        <InputField label="Nombre de la actividad" onChange={onOtherNameChange} disabled={disabled} placeholder="Ej. Elongación" value={otherName} />
      )}

      {kind === 'training' && (
        <>
          {currentSessionInstance && (
            <View
              className="mb-4 rounded-xl border border-line-light bg-surface-light-2 p-3 dark:border-slate-700 dark:bg-slate-900"
              nativeID={`${idPrefix}-current-session`}
              testID={`${idPrefix}-current-session`}
            >
              <Text
                className="text-xs font-semibold text-muted-light dark:text-slate-400"
                nativeID={`${idPrefix}-current-session-label`}
                testID={`${idPrefix}-current-session-label`}
              >
                Sesión asignada actualmente
              </Text>
              <Text
                className="mt-1 text-sm font-medium text-on-light dark:text-white"
                nativeID={`${idPrefix}-current-session-name`}
                testID={`${idPrefix}-current-session-name`}
              >
                {currentSessionInstance.name}
              </Text>
              {currentSessionInstance.description && (
                <Text
                  className="mt-0.5 text-xs text-muted-light dark:text-slate-400"
                  nativeID={`${idPrefix}-current-session-description`}
                  testID={`${idPrefix}-current-session-description`}
                >
                  {currentSessionInstance.description}
                </Text>
              )}
            </View>
          )}
          {currentSessionInstance ? (
            <Text className="mb-2 text-xs text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-session-hint`} testID={`${idPrefix}-session-hint`}>
              &ldquo;Mantener sesión actual&rdquo; no toca el contenido guardado. Elegir cualquier otra sesión reemplaza la actual por una copia congelada nueva.
            </Text>
          ) : (
            <Text className="mb-2 text-xs text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-session-hint`} testID={`${idPrefix}-session-hint`}>
              Se guarda una copia de la sesión: si después la cambiás en el catálogo, este día no cambia.
            </Text>
          )}
          <ResponsiveSelectField disabled={disabled} label="Sesión del catálogo" onChange={onSessionIdChange} options={sessionOptions} placeholder="Elegí una sesión" value={sessionId} />
        </>
      )}

      {/* Horario desacoplado de `kind`/presencialidad (§7.2 de la spec,
          Tarea 15) -- la modalidad y los dos TimeField ya NO dependen de
          `kind === 'training'`: cualquier actividad (incluida `other`) puede
          tener un encuentro presencial, y cualquiera puede tener un horario
          puramente informativo sin ser presencial. `LocationPicker` sigue
          gateado por `isPresencial` -- una ubicación sin presencialidad no
          tiene sentido (el backend la exige junto con ambos horarios). */}
      <Text className={FIELD_LABEL} nativeID={`${idPrefix}-mode-label`} testID={`${idPrefix}-mode-label`}>Modalidad</Text>
      <SegmentedControl className="mb-4" idPrefix={`${idPrefix}-mode`} onChange={disabled ? () => {} : (mode) => onIsPresencialChange(mode === 'presencial')} options={MODE_OPTIONS} value={isPresencial ? 'presencial' : 'async'} />
      <View className="flex-row gap-3" nativeID={`${idPrefix}-time-row`} testID={`${idPrefix}-time-row`}>
        <View className="flex-1" nativeID={`${idPrefix}-time-from-wrapper`} testID={`${idPrefix}-time-from-wrapper`}>
          <TimeField
            className="mb-2"
            disabled={disabled}
            hideErrorRow
            label={isPresencial ? 'Hora desde' : 'Hora desde (opcional)'}
            onChange={onPresencialTimeFromChange}
            value={presencialTimeFrom}
          />
        </View>
        <View className="flex-1" nativeID={`${idPrefix}-time-to-wrapper`} testID={`${idPrefix}-time-to-wrapper`}>
          <TimeField
            className="mb-2"
            disabled={disabled}
            hideErrorRow
            label={isPresencial ? 'Hora hasta' : 'Hora hasta (opcional)'}
            onChange={onPresencialTimeToChange}
            value={presencialTimeTo}
          />
        </View>
      </View>
      {isPresencial && (
        <View className={`mb-5 ${disabled ? 'opacity-60' : ''}`} nativeID={`${idPrefix}-location-wrapper`} pointerEvents={disabled ? 'none' : 'auto'} testID={`${idPrefix}-location-wrapper`}>
          <LocationPicker onChange={onPresencialLocationChange} value={presencialLocation} />
        </View>
      )}
    </>
  );
}
