import { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { filterAndSortRows } from '../../utils/attendance-rows.js';
import { AttendanceGridSkeleton } from './attendance-grid-skeleton.jsx';
import { AttendanceMetricCards } from './attendance-metric-cards.jsx';
import { AttendanceRow } from './attendance-row.jsx';
import { IconTooltip } from '../shared/icon-tooltip.jsx';
import { ErrorState } from '../shared/error-state.jsx';
import { Button } from '../shared/button.jsx';

// Grilla de asistencia de la sesión elegida: las tres tarjetas de métricas, el
// buscador, el orden, la barra de guardado masivo y las filas.
//
// Es presentacional a propósito — no pide nada, no muta nada del servidor. Las
// marcas y las mutaciones viven en la pantalla; este componente solo decide qué
// se pinta. El filtro y el orden SÍ son estado local, y a propósito: son una
// vista del mismo conjunto, no un recorte de los datos — las marcas viven en un
// `Set` de user_id, así que filtrar la lista no puede perder una marca (D5).
// Primero a quién falta confirmar: es donde hay algo para hacer.
const SECTIONS = [
  { id: 'pending', title: 'Sin confirmar', has: false },
  { id: 'attended', title: 'Asistieron', has: true },
];

export function AttendanceGrid({
  rows,
  summary,
  isLoading,
  isRefetching,
  error,
  selectedIds,
  onToggle,
  onRequestDelete,
  onSave,
  onRetry,
  onRefresh,
  isSaving,
  idPrefix,
}) {
  const colors = useThemeColors();
  const [query, setQuery] = useState('');
  const [sortOrder, setSortOrder] = useState('asc');

  const visibleRows = useMemo(() => filterAndSortRows(rows, query, sortOrder), [rows, query, sortOrder]);
  const isFiltering = query.trim() !== '';

  if (isLoading) {
    return (
      <View className="rounded-2xl border border-line-light bg-surface-light p-4 dark:border-slate-800 dark:bg-surface" nativeID={`${idPrefix}-loading`} testID={`${idPrefix}-loading`}>
        <AttendanceGridSkeleton idPrefix={`${idPrefix}-loading-skeleton`} />
      </View>
    );
  }

  // El error de la grilla puede ser de permisos (403) o de sesión inválida (422)
  // — el backend usa 422 justamente para no confirmar que un id ajeno existe. El
  // mensaje es genérico a propósito: un texto por caso confirmaría al usuario que
  // la sesión existe, que es lo que el 422 evita.
  if (error) {
    return (
      <ErrorState idPrefix={`${idPrefix}-error`} message="No pudimos cargar la asistencia. Revisá que la sesión siga siendo presencial y que administrés el equipo." onRetry={onRetry} />
    );
  }

  // Grupo sin corredores: la sesión existe y no tiene a nadie. Es un estado
  // vacío real, no un error, y hay que decirlo — un "0 corredores" sin
  // explicación parece un bug.
  if (rows.length === 0) {
    return (
      <View className="rounded-2xl border border-line-light bg-surface-light px-4 py-10 dark:border-slate-800 dark:bg-surface" nativeID={`${idPrefix}-empty`} testID={`${idPrefix}-empty`}>
        <Text className="text-center text-sm text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-empty-text`} testID={`${idPrefix}-empty-text`}>
          Este grupo no tenía corredores en la fecha de la sesión.
        </Text>
      </View>
    );
  }

  const markedCount = selectedIds.size;

  return (
    <View nativeID={`${idPrefix}-root`} testID={`${idPrefix}-root`}>
      <AttendanceMetricCards idPrefix={`${idPrefix}-metrics`} summary={summary} />

      {/* Buscador y orden. El contador "N de M" va siempre visible (no solo
          mientras se escribe) porque es el que dice si el filtro está ocultando
          corredores marcados — sin eso, un filtro con 3 de 8 de los cuales 2 marcados
          deja al entrenador guardando sobre una lista que no ve completa. */}
      {/* El buscador y el botón de orden, sin etiqueta "Corredores" al lado. La
          etiqueta se veía bien en desktop pero en un teléfono angosto empujaba
          el botón de orden —el último hijo de la fila— fuera del borde, sin
          scroll horizontal que lo delatara: directamente no se veía. Y era
          redundante: el contador de abajo ya dice "N corredores" y el
          placeholder del buscador dice "Filtrar por nombre".

          `shrink-0` en el botón por si vuelve a faltar ancho: sin él, el
          buscador (flex-1) es el único que cede terreno y el orden es lo último
          que se cae del lado visible. */}
      <View className="rounded-2xl border border-line-light bg-surface-light p-4 dark:border-slate-800 dark:bg-surface" nativeID={`${idPrefix}-card`} testID={`${idPrefix}-card`}>
      <View className="flex-row items-center gap-2" nativeID={`${idPrefix}-controls`} testID={`${idPrefix}-controls`}>
        <View className="h-11 flex-1 flex-row items-center gap-2 rounded-xl border border-line-light bg-surface-light px-3 dark:border-slate-700 dark:bg-slate-800" nativeID={`${idPrefix}-search-box`} testID={`${idPrefix}-search-box`}>
          <MaterialCommunityIcons color={colors.onSurfaceVariant} name="magnify" size={18} />
          <TextInput
            accessibilityLabel={`Filtrar corredores por nombre. Se muestran ${visibleRows.length} de ${rows.length}`}
            autoCapitalize="none"
            autoCorrect={false}
            className="flex-1 text-sm text-on-light outline-none dark:text-white"
            nativeID={`${idPrefix}-search-input`}
            onChangeText={setQuery}
            placeholder="Filtrar por nombre"
            placeholderTextColor={colors.onSurfaceVariant}
            returnKeyType="search"
            testID={`${idPrefix}-search-input`}
            value={query}
          />
          {isFiltering ? (
            <IconTooltip idPrefix={`${idPrefix}-search-clear-tooltip`} label="Limpiar el filtro">
              <Pressable
                accessibilityLabel="Limpiar el filtro"
                nativeID={`${idPrefix}-search-clear`}
                onPress={() => setQuery('')}
                testID={`${idPrefix}-search-clear`}
              >
                <MaterialCommunityIcons color={colors.onSurfaceVariant} name="close-circle" size={16} />
              </Pressable>
            </IconTooltip>
          ) : null}
        </View>

        {/* Ícono + texto, y el texto dice el estado ACTUAL ("A–Z" = está de A a
            Z ahora), no una etiqueta del botón ("Ordenar"), que no diría en qué
            orden está la lista. Con un ícono solo no seCommunicaba el estado:
            el mismo ícono para los dos casos hacía imposible saber si estabas
            mirando la lista al derecho o al revés.

            Los nombres de ícono están verificados contra el glyphmap de
            MaterialCommunityIcons de la versión instalada: `sort-alpha-*` NO
            existe (renderiza el glyph de fallback, un "?"), y el nombre correcto
            es `sort-alphabetical-*`. */}
        <IconTooltip idPrefix={`${idPrefix}-sort-toggle-tooltip`} label="Ordenar la lista alfabéticamente" wrap>
          <Button
            accessibilityLabel={sortOrder === 'asc'
              ? 'Orden actual: de la A a la Z. Tocar para ordenar de la Z a la A'
              : 'Orden actual: de la Z a la A. Tocar para ordenar de la A a la Z'}
            className="shrink-0"
            icon={sortOrder === 'asc' ? 'sort-alphabetical-ascending' : 'sort-alphabetical-descending'}
            idPrefix={`${idPrefix}-sort-toggle`}
            label={sortOrder === 'asc' ? 'A–Z' : 'Z–A'}
            level="outline"
            onPress={() => setSortOrder((current) => (current === 'asc' ? 'desc' : 'asc'))}
          />
        </IconTooltip>

        {/* Refrescar va acá, al lado del buscador y del orden, y no en la card de
            la sesión: los tres son controles de la MISMA lista —filtrar, ordenar,
            recargar— y juntos se leen como una fila. En la card quedaban en otro
            bloque, con otro contexto.

            El pull-to-refresh no cubre el caso: el gesture no existe en web, y
            aun en nativo el botón es mejor porque da feedback — con el ícono
            reemplazado por un spinner y deshabilitado, así que dos toques
            seguidos no disparan dos refetches.

            `h-11` para empatar la altura con el buscador y el de orden, y
            `w-11` porque no tiene texto: solo el ícono, así que el
            `accessibilityLabel` es lo que le da nombre a los lectores de
            pantalla, y `busy` hace que "está actualizando" sea anunciable. */}
        <Button accessibilityLabel="Actualizar la asistencia de la sesión" icon="refresh" idPrefix={`${idPrefix}-refresh-button`} loading={isRefetching} onPress={onRefresh} />
      </View>

      <Text className="mt-2 text-xs text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-rows-count`} testID={`${idPrefix}-rows-count`}>
        {isFiltering
          ? `${visibleRows.length} de ${rows.length} ${rows.length === 1 ? 'corredor' : 'corredores'}`
          : `${rows.length} ${rows.length === 1 ? 'corredor' : 'corredores'}`}
      </Text>

      {visibleRows.length === 0 ? (
        <Text className="py-8 text-center text-sm text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-no-matches`} testID={`${idPrefix}-no-matches`}>
          Ningún corredor coincide con «{query.trim()}».
        </Text>
      ) : (
        <View className="mt-2" nativeID={`${idPrefix}-rows`} testID={`${idPrefix}-rows`}>
          {SECTIONS.map(({ id, title, has }) => {
            const sectionRows = visibleRows.filter((row) => (row.attendance_id != null) === has);
            if (sectionRows.length === 0) return null;
            return (
              <View className="mt-2" key={id} nativeID={`${idPrefix}-section-${id}`} testID={`${idPrefix}-section-${id}`}>
                <Text accessibilityRole="header" className="text-[13px] font-bold text-on-light dark:text-white" nativeID={`${idPrefix}-section-${id}-title`} testID={`${idPrefix}-section-${id}-title`}>{title} {sectionRows.length}</Text>
                {sectionRows.map((row, index) => (
                  <AttendanceRow first={index === 0} idPrefix={`${idPrefix}-row`} key={row.user_id} onRequestDelete={() => onRequestDelete(row)} onToggle={() => onToggle(row.user_id)} row={row} selected={selectedIds.has(String(row.user_id))} />
                ))}
              </View>
            );
          })}
        </View>
      )}
      </View>
      {markedCount > 0 ? (
        <View className="mt-3 flex-row items-center justify-between gap-3 rounded-2xl border border-line-strong-light bg-surface-light px-4 py-3 dark:border-slate-700 dark:bg-surface" nativeID={`${idPrefix}-save-bar`} testID={`${idPrefix}-save-bar`}>
          <View className="min-w-0 flex-1" nativeID={`${idPrefix}-save-bar-text-wrapper`} testID={`${idPrefix}-save-bar-text-wrapper`}>
            <Text className="text-sm font-bold text-on-light dark:text-white" nativeID={`${idPrefix}-save-bar-count`} testID={`${idPrefix}-save-bar-count`}>{markedCount === 1 ? '1 corredor marcado' : `${markedCount} corredores marcados`}</Text>
            <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-save-bar-hint`} testID={`${idPrefix}-save-bar-hint`}>Todavía no se guardó</Text>
          </View>
          <Button accessibilityLabel={`Guardar la asistencia de ${markedCount} ${markedCount === 1 ? 'corredor' : 'corredores'}`} idPrefix={`${idPrefix}-save-button`} label="Guardar asistencia" level="primary" loading={isSaving} onPress={onSave} />
        </View>
      ) : null}
    </View>
  );
}
