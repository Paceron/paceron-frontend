import { Pressable, Text } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Button } from '../shared/button.jsx';
import { useThemeColors } from '../../theme/colors.js';

const MENU_CLASS = 'flex-row items-center gap-2 px-3 min-h-[44px] py-2 hover:bg-surface-light-3 active:opacity-70 dark:hover:bg-slate-800';
// Pill: mismo lenguaje visual que Editar/Estampar en GroupDayContentModal
// (icono+texto centrado, borde redondeado) -- a diferencia de MENU_CLASS
// (fila de dropdown, texto a la izquierda). Sin ancho propio -- el caller
// decide 2 columnas (desktop, `w-[48%]`) o 1 sola apilada (mobile/web
// angosta, `w-full`, texto largo como "Desplazar desde acá" no entraba en
// 48% de un modal angosto, 2026-11-11) vía `pillWidthClass`.

// Las 4 acciones menos frecuentes de un día del calendario de grupo --
// compartidas entre CalendarDayMenu (día vacío/descanso, dropdown anclado
// a la celda, variant 'menu') y GroupDayContentModal (día con contenido,
// modal centrado, variant 'pill' -- 2026-11-11, reemplaza el overflow
// "..." que antes las escondía: ahora se muestran todas siempre). Nunca
// se montan los dos variants a la vez, así que comparten ids sin
// pisarse -- cada caller pasa su propio `idPrefix`.
export function CalendarDayOverflowActions({ hasContent, closed, isTraining, onClear, onCancel, onSelect, onShift, idPrefix, variant = 'menu' }) {
  const colors = useThemeColors();
  const isPill = variant === 'pill';
  const rowClass = MENU_CLASS;
  const textClass = 'text-sm';

  if (isPill) {
    return (
      <>
        {hasContent && !closed ? <Button icon="trash-can-outline" idPrefix={`${idPrefix}-clear`} label="Vaciar día" level="dangerQuiet" onPress={onClear} /> : null}
        {isTraining ? <Button icon="calendar-remove-outline" idPrefix={`${idPrefix}-cancel`} label="Cancelar sesión" level="dangerQuiet" onPress={onCancel} /> : null}
        <Button icon="checkbox-marked-outline" idPrefix={`${idPrefix}-select`} label="Elegir varios días" onPress={onSelect} />
        <Button icon="arrow-right-bold-outline" idPrefix={`${idPrefix}-shift`} label="Correr días" onPress={onShift} />
      </>
    );
  }

  return (
    <>
      {hasContent && !closed && (
        <Pressable
          className={rowClass}
          nativeID={`${idPrefix}-clear`}
          onPress={onClear}
          testID={`${idPrefix}-clear`}
        >
          <MaterialCommunityIcons color={colors.error} name="trash-can-outline" size={16} />
          <Text className={`${textClass} text-rose-700 dark:text-rose-400`} nativeID={`${idPrefix}-clear-label`} testID={`${idPrefix}-clear-label`}>
            Vaciar día
          </Text>
        </Pressable>
      )}

      {isTraining && (
        <Pressable
          className={rowClass}
          nativeID={`${idPrefix}-cancel`}
          onPress={onCancel}
          testID={`${idPrefix}-cancel`}
        >
          <MaterialCommunityIcons color={colors.warn} name="calendar-remove-outline" size={16} />
          <Text className={`${textClass} text-amber-700 dark:text-amber-400`} nativeID={`${idPrefix}-cancel-label`} testID={`${idPrefix}-cancel-label`}>
            Cancelar sesión
          </Text>
        </Pressable>
      )}

      <Pressable
        className={rowClass}
        nativeID={`${idPrefix}-select`}
        onPress={onSelect}
        testID={`${idPrefix}-select`}
      >
        <MaterialCommunityIcons color={colors.onSurfaceVariant} name="checkbox-marked-outline" size={16} />
        <Text className={`${textClass} text-on-light dark:text-slate-200`} nativeID={`${idPrefix}-select-label`} testID={`${idPrefix}-select-label`}>
          Elegir varios días
        </Text>
      </Pressable>

      <Pressable
        className={rowClass}
        nativeID={`${idPrefix}-shift`}
        onPress={onShift}
        testID={`${idPrefix}-shift`}
      >
        <MaterialCommunityIcons color={colors.onSurfaceVariant} name="arrow-right-bold-outline" size={16} />
        <Text className={`${textClass} text-on-light dark:text-slate-200`} nativeID={`${idPrefix}-shift-label`} testID={`${idPrefix}-shift-label`}>
          Correr días desde acá
        </Text>
      </Pressable>
    </>
  );
}
