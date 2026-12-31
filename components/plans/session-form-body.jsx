import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import Animated, { Easing, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { ScrollView as GestureScrollView } from 'react-native-gesture-handler';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { isWeb } from '../../utils/platform.js';
import { InputField } from '../forms/fields.jsx';
import { ResponsiveSelectField } from '../forms/responsive-select-field.jsx';
import { SESSION_ROLE_ORDER, SESSION_ROLE_META, WARMCOOL_KINDS } from './exercise-kind-meta.js';
import {
  useSessionDropTarget, useSessionAutoScrollTarget,
  ReorderProvider, ReorderableRow, ReorderTailGap, RowDragHandle, SessionEmptyDropHighlight,
} from './session-drag-and-drop.jsx';
import { SessionExercisePanel } from './session-exercise-panel.jsx';
import { IconTooltip } from '../shared/icon-tooltip.jsx';
import { IconButton } from '../shared/icon-button.jsx';
import { useThemeColors } from '../../theme/colors.js';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { fieldBoxClass } from '../forms/field-parts.jsx';

const SESSION_ROLE_OPTIONS = SESSION_ROLE_ORDER.map((role) => ({ id: role, name: SESSION_ROLE_META[role].label }));

function CompactNumberPill({ idPrefix, icon, suffix, value, onChange, accessibilityLabel, fallback = 0 }) {
  const colors = useThemeColors();
  const [draft, setDraft] = useState(String(value ?? ''));
  const focusedRef = useRef(false);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focusedRef.current) setDraft(String(value ?? ''));
  }, [value]);

  const handleChange = (text) => {
    const digits = text.replace(/[^0-9]/g, '');
    setDraft(digits);
    if (digits !== '') onChange(digits);
  };

  const handleBlur = () => {
    focusedRef.current = false;
    setFocused(false);
    const minimum = fallback === 0 ? 0 : 1;
    const next = draft === '' ? fallback : Math.max(minimum, Number(draft) || fallback);
    setDraft(String(next));
    onChange(String(next));
  };

  return (
    <View className={`h-11 flex-row items-center gap-1 rounded-xl border px-2.5 ${fieldBoxClass({ focused })}`} nativeID={idPrefix} testID={idPrefix}>
      <MaterialCommunityIcons color={colors.onSurfaceVariant} name={icon} size={14} />
      <TextInput
        accessibilityLabel={accessibilityLabel}
        className="h-full w-8 text-center text-xs text-on-light outline-none dark:text-white"
        keyboardType="number-pad"
        nativeID={`${idPrefix}-input`}
        onBlur={handleBlur}
        onChangeText={handleChange}
        onFocus={() => { focusedRef.current = true; setFocused(true); }}
        testID={`${idPrefix}-input`}
        value={draft}
      />
      <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-suffix`} testID={`${idPrefix}-suffix`}>{suffix}</Text>
    </View>
  );
}

// Las tres etapas de una sesión. Con el formulario vacío solo las nombra: avisar
// que falta algo recién tiene sentido cuando ya se empezó a armar.
export function SessionRoleCoverage({ exercises, idPrefix = 'session-role-coverage' }) {
  const colors = useThemeColors();
  const started = exercises.some((entry) => entry.exerciseId);
  return (
    <View className="mb-2 flex-row flex-wrap gap-1.5" nativeID={idPrefix} testID={idPrefix}>
      {SESSION_ROLE_ORDER.map((role) => {
        const complete = exercises.some((entry) => entry.role === role && entry.exerciseId);
        const missing = started && !complete;
        return (
          <View
            className={`flex-row items-center gap-1 rounded-full px-2 py-1 ${missing ? 'bg-amber-100 dark:bg-amber-900/30' : ''}`}
            key={role}
            nativeID={`${idPrefix}-${role}`}
            testID={`${idPrefix}-${role}`}
          >
            <MaterialCommunityIcons color={complete ? colors.ok : missing ? colors.warn : colors.onSurfaceVariant} name={complete ? 'check-circle-outline' : missing ? 'alert-circle-outline' : 'circle-outline'} size={12} />
            <Text className={`text-[11px] font-semibold ${missing ? 'text-amber-700 dark:text-amber-300' : 'text-muted-light dark:text-slate-400'}`} nativeID={`${idPrefix}-${role}-label`} testID={`${idPrefix}-${role}-label`}>
              {missing ? `Falta ${SESSION_ROLE_META[role].label.toLowerCase()}` : role === 'main' ? 'Principal' : SESSION_ROLE_META[role].label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export function SessionExerciseRow({ idPrefix, entry, index, catalogExercises, catalogLoading = false, onChangeExercise, onChangeRole, onRemove }) {
  const colors = useThemeColors();
  const wide = useContentIsWide();
  const [isSeries, setIsSeries] = useState(entry.repeatCount > 1);
  const [removing, setRemoving] = useState(false);
  const reduceMotion = useReducedMotion();
  const exitProgress = useSharedValue(0);
  const roleOptions = entry.role === 'main' ? catalogExercises : catalogExercises.filter((e) => WARMCOOL_KINDS.includes(e.kind));

  const exitStyle = useAnimatedStyle(() => ({
    opacity: 1 - exitProgress.value,
    transform: [
      { translateX: exitProgress.value * 14 },
      { scale: 1 - exitProgress.value * 0.02 },
    ],
  }));

  const handleRemove = () => {
    if (removing) return;
    if (reduceMotion) {
      onRemove(entry.localKey);
      return;
    }
    setRemoving(true);
    exitProgress.value = withTiming(1, {
      duration: 160,
      easing: Easing.out(Easing.cubic),
    }, (finished) => {
      if (finished) runOnJS(onRemove)(entry.localKey);
    });
  };

  const handleToggleSeries = () => {
    const next = !isSeries;
    setIsSeries(next);
    if (!next) onChangeExercise(entry.localKey, { repeatCount: 1, restMinutes: 0 });
  };

  return (
    <Animated.View nativeID={`${idPrefix}-exit`} pointerEvents={removing ? 'none' : 'auto'} style={exitStyle} testID={`${idPrefix}-exit`}>
    <View className="mx-1 gap-2 rounded-xl border border-line-light bg-surface-light px-3 py-2.5 dark:border-slate-700 dark:bg-surface" nativeID={idPrefix} testID={idPrefix}>
      <View className={`flex-row items-center gap-2 ${wide ? '' : 'flex-wrap'}`} nativeID={`${idPrefix}-fields`} testID={`${idPrefix}-fields`}>
        <View className={wide ? 'w-48' : 'min-w-0 flex-1'} nativeID={`${idPrefix}-role-select-wrapper`} testID={`${idPrefix}-role-select-wrapper`}>
          <ResponsiveSelectField
            className="mb-0"
            dense
            hideErrorRow
            hideLabel
            label="Rol"
            onChange={(role) => onChangeRole(entry.localKey, role)}
            options={SESSION_ROLE_OPTIONS}
            required
            showPlaceholderOption={false}
            value={entry.role}
          />
        </View>
        <View className={wide ? 'min-w-0 flex-1' : 'order-last w-full'} nativeID={`${idPrefix}-select-wrapper`} testID={`${idPrefix}-select-wrapper`}>
          <ResponsiveSelectField
            className="mb-0"
            dense
            hideErrorRow
            hideLabel
            label={`Ejercicio ${index + 1}`}
            disabled={catalogLoading}
            loading={catalogLoading}
            onChange={(exerciseId) => onChangeExercise(entry.localKey, { exerciseId })}
            options={roleOptions.map((e) => ({ id: e.id, name: e.name }))}
            placeholder={catalogLoading ? 'Cargando ejercicios…' : roleOptions.length ? 'Elegí un ejercicio' : 'Todavía no hay ejercicios de este tipo'}
            required
            value={entry.exerciseId}
          />
        </View>
        <IconTooltip idPrefix={`${idPrefix}-remove-button-tooltip`} label="Quitar ejercicio">
          <IconButton
            disabled={removing}
            icon="trash-can-outline"
            idPrefix={`${idPrefix}-remove-button`}
            label="Quitar ejercicio"
            onPress={handleRemove}
            size={40}
          />
        </IconTooltip>
      </View>

      <View className="flex-row flex-wrap items-center gap-2" nativeID={`${idPrefix}-series-row`} testID={`${idPrefix}-series-row`}>
        <RowDragHandle>
          <View
            accessibilityHint="Mantené presionado y arrastrá para cambiar el orden"
            accessibilityLabel="Arrastrar ejercicio"
            accessibilityRole="button"
            className="h-10 w-10 items-center justify-center rounded-xl active:opacity-70"
            nativeID={`${idPrefix}-drag-handle`}
            testID={`${idPrefix}-drag-handle`}
          >
            <MaterialCommunityIcons color={colors.onSurfaceVariant} name="drag-vertical" size={18} />
          </View>
        </RowDragHandle>
        <Pressable
          accessibilityLabel="Marcar como serie repetida"
          accessibilityRole="checkbox"
          accessibilityState={{ checked: isSeries }}
          className="min-h-[44px] flex-row items-center gap-1.5 rounded-xl px-2"
          nativeID={`${idPrefix}-series-toggle`}
          onPress={handleToggleSeries}
          testID={`${idPrefix}-series-toggle`}
        >
          <MaterialCommunityIcons color={isSeries ? colors.accent : colors.onSurfaceVariant} name="repeat-variant" size={16} />
          <Text className={`text-xs font-semibold ${isSeries ? 'text-on-primary-tint dark:text-primary' : 'text-muted-light dark:text-slate-400'}`} nativeID={`${idPrefix}-series-toggle-label`} testID={`${idPrefix}-series-toggle-label`}>
            Serie repetida
          </Text>
        </Pressable>

        {isSeries && (
          <>
            <CompactNumberPill
              accessibilityLabel="Repeticiones"
              icon="repeat-variant"
              idPrefix={`${idPrefix}-repeat-count`}
              onChange={(v) => onChangeExercise(entry.localKey, { repeatCount: Number(v) || 1 })}
              fallback={1}
              suffix="×"
              value={String(entry.repeatCount)}
            />
            <CompactNumberPill
              accessibilityLabel="Descanso en minutos"
              icon="timer-outline"
              idPrefix={`${idPrefix}-rest-minutes`}
              onChange={(v) => onChangeExercise(entry.localKey, { restMinutes: Number(v) || 0 })}
              fallback={0}
              suffix="min"
              value={String(entry.restMinutes)}
            />
          </>
        )}
      </View>
    </View>
    </Animated.View>
  );
}

// refreshControl (opcional): solo edit-session-screen.jsx lo pasa -- los
// otros 2 call sites (create-session-screen.jsx, create-session-modal.jsx)
// son formularios de alta, sin nada que refrescar, quedan sin tocar
// (undefined, mismo comportamiento de siempre).
export function SessionFormBody({ name, onSetName, nameError, description, onSetDescription, exercises, catalogExercises, catalogLoading = false, onChangeExercise, onChangeRole, onRemove, onReorder, onExerciseDropped, error, exercisesError, visible, refreshControl }) {
  const dropTargetRef = useSessionDropTarget();
  const { autoScrollRef, onListScroll, onContentSizeChange, onListLayout } = useSessionAutoScrollTarget();

  const wide = useContentIsWide();
  const CARD = 'rounded-2xl border border-line-light bg-surface-light p-4 dark:border-slate-800 dark:bg-surface';

  const fields = (
    <View className={CARD} nativeID="session-form-body-fields" testID="session-form-body-fields">
      <InputField autoFocus={!isWeb && visible} error={nameError} label="Nombre" onChange={onSetName} placeholder="Ej. Series de velocidad" required value={name} />
      <InputField className="mb-0" hideErrorRow label="Descripción (opcional)" multiline={!wide} numberOfLines={2} onChange={onSetDescription} value={description} />
    </View>
  );
  const exerciseList = (
    <View className={`${CARD} ${wide ? 'min-h-0 flex-1' : ''}`} nativeID="session-form-body-exercises" testID="session-form-body-exercises">
      <Text accessibilityRole="header" className="text-base font-bold text-on-light dark:text-white" nativeID="session-form-body-exercises-header-label" testID="session-form-body-exercises-header-label">Ejercicios</Text>
      <Text className="mb-2 mt-0.5 text-[13px] text-muted-light dark:text-slate-400" nativeID="session-form-body-drop-hint" testID="session-form-body-drop-hint">
        {isWeb ? 'Tocá uno del catálogo para sumarlo o arrastralo a su lugar.' : 'Tocá uno del catálogo para sumarlo, o mantenelo presionado y arrastralo.'}
      </Text>

      <SessionRoleCoverage exercises={exercises} />

      <View className={wide ? 'min-h-0 flex-1' : ''} nativeID="session-form-body-exercises-drop-zone" ref={dropTargetRef} testID="session-form-body-exercises-drop-zone">
        <View className={`${wide ? 'min-h-[260px] flex-1' : 'h-[320px]'} rounded-xl border border-dashed bg-surface-light-2 dark:bg-slate-950/50 ${exercisesError ? 'border-rose-400 dark:border-rose-700' : 'border-line-strong-light dark:border-slate-600'}`} nativeID="session-form-body-exercises-list" testID="session-form-body-exercises-list">
          <ReorderProvider>
            <GestureScrollView
              contentContainerClassName="p-3 pb-5"
              nativeID="session-form-body-exercises-scroll"
              onContentSizeChange={onContentSizeChange}
              onLayout={onListLayout}
              onScroll={onListScroll}
              ref={autoScrollRef}
              scrollEventThrottle={16}
              testID="session-form-body-exercises-scroll"
            >
              {exercises.length === 0 ? (
                <Text className="p-2 text-xs text-muted-light dark:text-slate-400" nativeID="session-form-body-exercises-empty" testID="session-form-body-exercises-empty">
                  Todavía no agregaste ejercicios.
                </Text>
              ) : exercises.map((entry, index) => (
                <ReorderableRow index={index} itemCount={exercises.length} key={entry.localKey} onReorder={onReorder}>
                  <SessionExerciseRow
                    catalogExercises={catalogExercises}
                    catalogLoading={catalogLoading}
                    entry={entry}
                    idPrefix={`session-form-body-exercise-row-${entry.localKey}`}
                    index={index}
                    onChangeExercise={onChangeExercise}
                    onChangeRole={onChangeRole}
                    onRemove={onRemove}
                  />
                </ReorderableRow>
              ))}
              <ReorderTailGap />
            </GestureScrollView>
          </ReorderProvider>
          {exercises.length === 0 ? <SessionEmptyDropHighlight /> : null}
        </View>

        {error && (
          <Text className="mb-3 mt-2 text-xs text-rose-700 dark:text-rose-400" nativeID="session-form-body-error" testID="session-form-body-error">{error}</Text>
        )}
      </View>
    </View>
  );

  // En ancho no scrollea la página: la lista y el catálogo tienen su propio
  // scroll, uno al lado del otro, para poder arrastrar de uno a otro.
  if (wide) {
    return (
      <View className="min-h-0 flex-1 flex-row gap-5 pb-4" nativeID="session-form-body" testID="session-form-body">
        <View className="min-w-0 flex-1 gap-4" nativeID="session-form-body-main" testID="session-form-body-main">
          {fields}
          {exerciseList}
        </View>
        <View className={`${CARD} w-[330px]`} nativeID="session-form-body-catalog" testID="session-form-body-catalog">
          <SessionExercisePanel onExerciseAdded={onExerciseDropped} />
        </View>
      </View>
    );
  }

  return (
    <ScrollView className="flex-1" contentContainerClassName="gap-4 pb-2" nativeID="session-form-body-scroll" refreshControl={refreshControl} testID="session-form-body-scroll">
      {fields}
      <View className={CARD} nativeID="session-form-body-catalog" testID="session-form-body-catalog"><SessionExercisePanel horizontal onExerciseAdded={onExerciseDropped} /></View>
      {exerciseList}
    </ScrollView>
  );
}
