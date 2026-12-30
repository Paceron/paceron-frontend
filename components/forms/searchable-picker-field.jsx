import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  findNodeHandle,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { FIELD_LABEL } from './fields.jsx';
import { useThemeColors } from '../../theme/colors.js';
import { IconTooltip } from '../shared/icon-tooltip.jsx';
import { filterByName } from '../../utils/attendance-filter.js';
import { dedupeById, isSameId } from '../../utils/id-match.js';
import { isAndroid, isWeb } from '../../utils/platform.js';

// Campo de formulario para elegir un valor de una lista BUSCABLE: el trigger
// se ve igual que un select del repo (misma geometría que el trigger de
// PickerField, misma etiqueta) y al apretarlo se abre un Modal con un
// TextInput de filtro arriba y la lista filtrada abajo.
//
// Por qué no `ResponsiveSelectField`: en web el `<select>` nativo no tiene
// dónde escribir para filtrar, y en mobile el `PickerField` es una lista
// pelada — con decenas de opciones que se distinguen por un dato secundario
// (fecha, conteo) y no solo por el nombre, hay que poder escribir para llegar.
// Ver D1 de openspec/changes/gestion-asistencia-entrenador/design.md.
//
// Un solo archivo, sin split `.web.jsx`: el árbol es idéntico en las dos
// plataformas y las únicas decisiones por plataforma son el `behavior` del
// KeyboardAvoidingView y el autofocus del input (comentadas abajo).
export function SearchablePickerField({
  label,
  value,
  options,
  onChange,
  idPrefix,
  placeholder = 'Elegir',
  emptyOptionLabel,
  disabled = false,
  loading = false,
  emptyMessage = 'Sin coincidencias',
  renderOptionMeta,
  // Margen vertical, mismo criterio que SelectField/PickerField/InputField
  // (`className ?? (dense ? 'mb-3' : 'mb-5')`). Sin esto los tres pickers del
  // panel de cascada quedaban pegados uno contra otro y el call site tenía que
  // envolver cada uno en su propio View para separarlos.
  className,
  dense = false,
  hideLabel = false,
}) {
  const colors = useThemeColors();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const triggerRef = useRef(null);
  // `true` solo mientras el modal está abierto; lo consume el efecto de
  // devolver el foco, para no correr en el mount.
  const wasOpenRef = useRef(false);

  // `options` puede llegar sin resolver mientras el caller carga, y hay dos
  // basura que hay quesacarle ANTES de tocar nada: las opciones sin `id` (no son
  // elegibles — al tocarlas `onChange(undefined)` no cambiaría nada y el modal
  // cerraría en silencio) y las repetidas por id normalizado (si `options`
  // mezclara 42 y '42', las dos filas quedarían marcadas a la vez y sus nativeID
  // se pisarían). Ver dedupeById, que tiene test.
  const items = useMemo(() => dedupeById(Array.isArray(options) ? options : []), [options]);

  // 'name' explícito aunque sea el default: deja dicho en el call site que el
  // filtro es por nombre y no por otro campo. La normalización de acentos y
  // mayúsculas vive en filterByName (ya testeada) — no se reimplementa.
  const filtered = useMemo(() => filterByName(items, query, 'name'), [items, query]);
  const hasEmptyOption = Boolean(emptyOptionLabel);
  const resultCount = filtered.length + (hasEmptyOption ? 1 : 0);

  const selected = items.find((option) => isSameId(option.id, value));

  // Hay valor elegido pero no aparece en la lista. Pasa en los dos casos que el
  // spec hace de primera clase:
  //   - la lista todavía está cargando (el deep link arranca con la sesión ya
  //     elegida y sin opciones en pantalla durante el fetch), y
  //   - la sesión no existe o no es del equipo (deep link inválido).
  // Caer al placeholder en cualquiera de los dos mentiría: en el segundo, la
  // pantalla muestra "Elegir" al lado del error de "esa sesión no existe". Se
  // muestra el id crudo con la tipografía de un valor presente, que es el mismo
  // criterio del DateField hermano (`{value || 'DD/MM/AAAA'}`: nunca cae al
  // placeholder si hay valor).
  const hasValue = value !== null && value !== undefined && value !== '';
  const triggerText = selected ? selected.name : hasValue ? String(value) : placeholder;

  // `loading` también deshabilita el trigger, no solo muestra el spinner: con
  // la carga en curso la lista todavía no existe y el modal se abriría vacío.
  const triggerDisabled = disabled || loading;

  const openPicker = () => {
    wasOpenRef.current = true;
    // El filtro se limpia al abrir, no al cerrar: si el modal queda montado
    // (visible=false) el estado viejo se vería apenas se reabre.
    setQuery('');
    setOpen(true);
  };

  // Único embudo de cierre: entran por acá el backdrop, el `onRequestClose`
  // (botón de atrás de Android) y el Escape de react-native-web. Baja el
  // teclado a propósito porque en Android el teclado puede sobrevivir al
  // cierre del modal (se desmonta el TextInput, no siempre la ventana del
  // teclado) y dejarlo tapando la pantalla hace parecer que el modal no cerró.
  const closePicker = () => {
    Keyboard.dismiss();
    setOpen(false);
  };

  // Devuelve el foco al trigger al cerrar. El trigger es el ÚNICO camino para
  // reabrir el selector, así que si el foco se pierde el usuario de lector de
  // pantalla queda varado en nativo: al cerrar un Modal en iOS el foco no vuelve
  // solo al elemento que lo abrió, y cae arriba de la pantalla. En web no hace
  // falta (el ModalFocusTrap de react-native-web restaura el elemento previo).
  // Va en un efecto y no dentro de closePicker porque setAccessibilityFocus
  // necesita el nodo ya montado del trigger, que existe siempre, pero recién
  // después del render que cierra el modal.
  useEffect(() => {
    // Solo nativo, y no por gusto: `findNodeHandle` **tira** en
    // react-native-web ("findNodeHandle is not supported on web"), así que
    // llamarlo sin este early return rompe la pantalla en web. Y en web el
    // problema que arregla este efecto ni existe — el `ModalFocusTrap` de
    // react-native-web ya devuelve el foco al elemento previo al cerrar, que
    // era el motivo por el que se añadió.
    if (isWeb) return;
    // Y solo cuando el modal *se acaba de cerrar*, no en el primer render: sin
    // este booleano el efecto corría en el mount (donde `open` ya es false) y
    // pedía el foco de un nodo que recién se estaba montando, tres veces seguidas
    // —una por cada picker de la pantalla. Se comparan renders consecutivos
    // porque el estado que importa es "antes estaba abierto, ahora no".
    if (open || !wasOpenRef.current || !triggerRef.current) return;
    wasOpenRef.current = false;
    AccessibilityInfo.setAccessibilityFocus(findNodeHandle(triggerRef.current));
  }, [open]);

  const chooseOption = (option) => {
    // Se devuelve el id de la opción, nunca el del `value`: el caller siempre
    // recibe el tipo que trae la lista de opciones (ver isSameId).
    onChange(option.id);
    closePicker();
  };

  const chooseEmptyOption = () => {
    onChange('');
    closePicker();
  };

  return (
    <>
      <View className={className ?? (dense ? 'mb-3' : 'mb-5')} nativeID={idPrefix} testID={idPrefix}>
        {!hideLabel && (
          <Text className={FIELD_LABEL} nativeID={`${idPrefix}-label`} testID={`${idPrefix}-label`}>
            {label}
          </Text>
        )}
        <Pressable
          accessibilityLabel={`${label}: ${triggerText}`}
          accessibilityRole="combobox"
          // `aria-expanded` es el alias plano de accessibilityState.expanded.
          // Se pasa por lo mismo que `aria-selected` en las opciones: la
          // accessibilityState no la implementa (ver comentario abajo).
          accessibilityState={{ busy: loading, disabled: triggerDisabled, expanded: open }}
          aria-controls={`${idPrefix}-modal-list`}
          aria-expanded={open}
          className={`h-12 flex-row items-center gap-2 rounded-xl border px-4 hover:bg-slate-100 active:opacity-70 dark:hover:bg-slate-800 ${
            disabled
              ? 'border-line-light bg-surface-light-2 dark:border-slate-800 dark:bg-slate-900'
              : 'border-line-light bg-surface-light dark:border-slate-700 dark:bg-slate-900'
          }`}
          disabled={triggerDisabled}
          nativeID={`${idPrefix}-trigger`}
          onPress={openPicker}
          ref={triggerRef}
          testID={`${idPrefix}-trigger`}
        >
          <Text
            className={`flex-1 text-sm ${selected || hasValue ? 'text-on-light dark:text-white' : 'text-muted-light dark:text-slate-400'}`}
            nativeID={`${idPrefix}-trigger-value`}
            numberOfLines={1}
            testID={`${idPrefix}-trigger-value`}
          >
            {triggerText}
          </Text>
          {loading ? (
            <ActivityIndicator color={colors.onSurfaceVariant} size="small" />
          ) : (
            <MaterialCommunityIcons color={colors.onSurfaceVariant} name="chevron-down" size={20} />
          )}
        </Pressable>
      </View>

      <Modal
        animationType="fade"
        // El diálogo no tenía nombre accesible: en web react-native-web arma un
        // View con role="dialog" + aria-modal, pero sin aria-labelledby el lector
        // de pantalla anuncia "dialog" a secas. El título ya existe con id más
        // abajo (y en web `nativeID` es el atributo `id` del DOM), así que se
        // asocia por id. RN 0.81 parsea `aria-labelledby` a
        // accessibilityLabelledBy, así que funciona en las dos plataformas.
        aria-labelledby={`${idPrefix}-modal-title`}
        nativeID={`${idPrefix}-modal`}
        onRequestClose={closePicker}
        testID={`${idPrefix}-modal`}
        transparent
        visible={open}
      >
        {/* `behavior` en undefined deja el KeyboardAvoidingView como un View
          pelado (el default de RN) — que es lo que corresponde en Android: el
          `adjustResize` default de Expo YA encogió la ventana, y un
          `behavior="height"` ahí la encogería una segunda vez. En iOS la
          ventana no se reacomoda sola y hace falta el `padding` de verdad. En
          web el KeyboardAvoidingView de react-native-web es un View que
          descarta `behavior` (verificado en su dist): sobra un View, no
          molesta. */}
        <KeyboardAvoidingView
          behavior={isAndroid ? undefined : 'padding'}
          nativeID={`${idPrefix}-modal-keyboard-avoiding`}
          style={{ flex: 1 }}
          testID={`${idPrefix}-modal-keyboard-avoiding`}
        >
          {/* Backdrop y card HERMANOS: un card hijo del backdrop rompe el
            scroll del ScrollView en Android (CLAUDE.md, "Modales"). */}
          <View
            className="flex-1 items-center justify-center bg-black/50 px-4"
            nativeID={`${idPrefix}-modal-container`}
            testID={`${idPrefix}-modal-container`}
          >
            <Pressable
              className="absolute inset-0"
              nativeID={`${idPrefix}-modal-backdrop`}
              onPress={closePicker}
              testID={`${idPrefix}-modal-backdrop`}
            />
            <View
              className="max-h-[85%] w-full max-w-lg rounded-2xl border border-line-light bg-surface-light p-4 shadow-xl dark:border-slate-700 dark:bg-surface"
              nativeID={`${idPrefix}-modal-card`}
              testID={`${idPrefix}-modal-card`}
            >
              <View className="mb-2 flex-row items-center" nativeID={`${idPrefix}-modal-header`} testID={`${idPrefix}-modal-header`}>
                <Text
                  className="flex-1 text-base font-bold text-on-light dark:text-white"
                  nativeID={`${idPrefix}-modal-title`}
                  numberOfLines={1}
                  testID={`${idPrefix}-modal-title`}
                >
                  {label}
                </Text>
                {/* Cierre explícito: en iOS no hay botón de atrás, y con el
                  teclado abierto el backdrop puede quedar fuera de la vista. */}
                <Pressable
                  accessibilityLabel="Cerrar"
                  className="h-11 w-11 items-center justify-center rounded-xl active:opacity-70 hover:bg-surface-light-3 dark:hover:bg-slate-800"
                  nativeID={`${idPrefix}-modal-close-button`}
                  onPress={closePicker}
                  testID={`${idPrefix}-modal-close-button`}
                >
                  <MaterialCommunityIcons color={colors.onSurfaceVariant} name="close" size={20} />
                </Pressable>
              </View>

              <View
                className="mb-3 h-11 flex-row items-center gap-2 rounded-xl border border-line-light bg-surface-light-2 px-3 dark:border-slate-700 dark:bg-slate-900"
                nativeID={`${idPrefix}-modal-search-box`}
                testID={`${idPrefix}-modal-search-box`}
              >
                <MaterialCommunityIcons color={colors.onSurfaceVariant} name="magnify" size={18} />
                <TextInput
                  // Sin esto el único nombre accesible del input sería el
                  // placeholder, y en iOS VoiceOver lee el placeholder como
                  // *valor*, no como nombre — el campo quedaría sin nombre. En
                  // web el placeholder sí calcula el nombre, pero es un nombre
                  // débil que desaparece apenas se empieza a escribir.
                  accessibilityLabel={`Filtrar ${label}`}
                  // Autofocus SOLO en web: abrir el modal con el teclado ya
                  // tapado tapa la lista, que es justo lo que hay que mirar.
                  // En nativo el foco se pide tocando el input.
                  autoFocus={isWeb}
                  // En iOS el autocorrect del teclado "corrige" lo que se está
                  // escribiendo y rompe el filtro a media palabra; en Android
                  // no hace falta pero no estorba.
                  autoCapitalize="none"
                  autoCorrect={false}
                  className="flex-1 text-sm text-on-light outline-none focus-visible:ring-2 focus-visible:ring-primary dark:text-white"
                  nativeID={`${idPrefix}-modal-search-input`}
                  onChangeText={setQuery}
                  // El filtro ya está aplicado en vivo: la tecla de buscar
                  // sirve para bajar el teclado y ver el resultado completo.
                  onSubmitEditing={Keyboard.dismiss}
                  placeholder="Escribí para filtrar"
                  placeholderTextColor={colors.onSurfaceVariant}
                  returnKeyType="search"
                  testID={`${idPrefix}-modal-search-input`}
                  value={query}
                />
                {query ? (
                  <IconTooltip idPrefix={`${idPrefix}-modal-search-clear-button-tooltip`} label="Limpiar filtro">
                    <Pressable
                      accessibilityLabel="Limpiar filtro"
                      nativeID={`${idPrefix}-modal-search-clear-button`}
                      onPress={() => setQuery('')}
                      testID={`${idPrefix}-modal-search-clear-button`}
                    >
                      <MaterialCommunityIcons color={colors.onSurfaceVariant} name="close-circle" size={16} />
                    </Pressable>
                  </IconTooltip>
                ) : null}
              </View>

              {/* Contador de resultados. El filtro es en vivo, así que sin esto
                un usuario de lector de pantalla tipea "sur", la lista muta, y no
                se entera de nada: ni de que filtró, ni cuántos hay, ni de que
                la lista quedó vacía — y "sin coincidencias" es justamente un
                estado que hay que poder percibir. Va con accessibilityLiveRegion
                y SIEMPRE en el árbol (no condicional): si el nodo aparece ya
                renderizado, el lector no lo detecta como cambio. */}
              <Text
                accessibilityLiveRegion="polite"
                className="mb-2 text-xs text-muted-light dark:text-slate-400"
                nativeID={`${idPrefix}-modal-results-count`}
                testID={`${idPrefix}-modal-results-count`}
              >
                {loading
                  ? 'Buscando opciones'
                  : resultCount === 0
                    ? query
                      ? 'Sin coincidencias'
                      : 'Sin opciones para elegir'
                    : `${resultCount} ${resultCount === 1 ? 'opción' : 'opciones'}`}
              </Text>

              {/* keyboardShouldPersistTaps="handled" es LA pieza que hace que
                el primer toque sobre una opción la elija en vez de solo bajar
                el teclado: en Android el default del ScrollView es "never", y
                ese toque se lo come el teclado. Con "handled" el toque sigue
                hasta el Pressable de la fila y el teclado se queda.
                keyboardDismissMode="on-drag" complementa: al arrastrar la
                lista para scrollear, el teclado se baja y la lista recupera su
                alto completo. Es el mismo par que usan los forms con TextInput
                del repo (edit-profile-screen, auth-card-shell).
                flex-shrink para que la lista ceda cuando el teclado encoge el
                espacio y no quede cortada abajo — esto es efectivo en nativo; en
                web el ScrollView tiene overflow:auto con max-h-72 como tope
                duro, así que nunca crece y el flex-shrink no llega a actuar. */}
              <ScrollView
                className="max-h-72 flex-shrink"
                keyboardDismissMode="on-drag"
                keyboardShouldPersistTaps="handled"
                nativeID={`${idPrefix}-modal-list-scroll`}
                testID={`${idPrefix}-modal-list-scroll`}
              >
                {loading ? (
                  <View
                    className="items-center justify-center py-8"
                    nativeID={`${idPrefix}-modal-loading`}
                    testID={`${idPrefix}-modal-loading`}
                  >
                    <ActivityIndicator color={colors.accent} />
                  </View>
                ) : filtered.length === 0 && !hasEmptyOption ? (
                  <Text
                    className="py-8 text-center text-sm text-muted-light dark:text-slate-400"
                    nativeID={`${idPrefix}-modal-empty`}
                    testID={`${idPrefix}-modal-empty`}
                  >
                    {/* Dos vacíos distintos y dos mensajes distintos: con
                      filtro escrito es "no encontré", sin filtro es "no hay
                      nada para elegir" (el call site de la cascada explica
                      además por qué, con su propio mensaje). */}
                    {query ? emptyMessage : 'Sin opciones disponibles'}
                  </Text>
                ) : (
                  // `role` crudo y NO `accessibilityRole`: en Android,
                  // `accessibilityRole` pasa por un switch que TIRA
                  // IllegalArgumentException ("Invalid accessibility role
                  // value") para todo valor fuera de la lista de TalkBack, y
                  // `listbox` no está en ella. El prop `role` crudo va por otro
                  // camino — `BaseViewManager.setRole` → `Role.fromValue`, que
                  // devuelve null y lo ignora — así que en nativo no rompe y en
                  // web sigue llegando al DOM.
                  //
                  // Esto no era un warning: crasheó la app entera al abrir la
                  // cascada en Android, sin pantalla roja, un FATAL EXCEPTION
                  // nativo. Los tipos NO lostrateban: el union
                  // `AccessibilityRole` cierra en `| string`, así que `listbox`
                  // compila limpio y revienta en runtime.
                  <View
                    className="gap-1.5"
                    nativeID={`${idPrefix}-modal-list`}
                    role="listbox"
                    testID={`${idPrefix}-modal-list`}
                  >
                    {hasEmptyOption ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ selected: !hasValue }}
                        aria-selected={!hasValue}
                        className={`flex-row items-center gap-2 rounded-xl border px-3 py-2.5 hover:bg-slate-100 active:opacity-70 dark:hover:bg-slate-800 ${
                          !hasValue
                            ? 'border-accent-deep dark:border-primary bg-primary/10'
                            : 'border-line-light bg-surface-light dark:border-slate-700 dark:bg-slate-900'
                        }`}
                        key={`${idPrefix}-empty-option`}
                        nativeID={`${idPrefix}-modal-empty-option`}
                        onPress={chooseEmptyOption}
                        role="option"
                        testID={`${idPrefix}-modal-empty-option`}
                      >
                        <Text
                          className="flex-1 text-sm font-semibold text-on-light dark:text-white"
                          nativeID={`${idPrefix}-modal-empty-option-label`}
                          testID={`${idPrefix}-modal-empty-option-label`}
                        >
                          {emptyOptionLabel}
                        </Text>
                        {!hasValue ? <MaterialCommunityIcons color={colors.accent} name="check-circle" size={18} /> : null}
                      </Pressable>
                    ) : null}
                    {filtered.map((option) => {
                      const optionIds = `${idPrefix}-modal-option-${optionSlug(option.id)}`;
                      const isSelected = isSameId(option.id, value);
                      const meta = renderOptionMeta?.(option);

                      return (
                        <Pressable
                          // Los DOS roles, y no es redundancia: `option` es lo
                          // correcto para `aria-selected` en el DOM de web (ARIA
                          // 1.2 no lo permite sobre `button`, que es lo que
                          // marca axe con aria-allowed-attr), pero en Android
                          // `option` NO está en la lista de TalkBack y crashea.
                          // Entonces: `accessibilityRole` queda en `button`
                          // (válido en nativo, con `accessibilityState.selected`
                          // para que TalkBack anuncie la selección) y el `role`
                          // crudo lleva la semántica correcta a web, donde
                          // react-native-web prioriza `role` sobre
                          // `accessibilityRole` (createDOMProps/index.js:654).
                          accessibilityRole="button"
                          role="option"
                          // react-native-web 0.21 no implementa
                          // `accessibilityState` (no aparece en su dist): en web
                          // el estado hay que pasarlo con el alias plano
                          // `aria-selected`, que RN 0.81 normaliza al mismo
                          // accessibilityState en nativo (View.js) — o sea que
                          // los dos hacen falta y no se contradicen.
                          accessibilityState={{ selected: isSelected }}
                          aria-selected={isSelected}
                          // Con metadata la fila tiene dos líneas y el check
                          // tiene que ir arriba; sin ella, items-center como en
                          // athlete-picker-modal, que si no deja el check
                          // desalineado del nombre.
                          className={`flex-row gap-2 rounded-xl border px-3 py-2.5 hover:bg-slate-100 active:opacity-70 dark:hover:bg-slate-800 ${
                            meta ? 'items-start' : 'items-center'
                          } ${
                            isSelected
                              ? 'border-accent-deep dark:border-primary bg-primary/10'
                              : 'border-line-light bg-surface-light dark:border-slate-700 dark:bg-slate-900'
                          }`}
                          // key por el id de la opción (no por su slug): el slug
                          // no es inyectivo, dos ids distintos podrían
                          // colisionar y React no avisaría de una key repetida
                          // que sí coincide.
                          key={option.id}
                          nativeID={optionIds}
                          onPress={() => chooseOption(option)}
                          testID={optionIds}
                        >
                          <View className="flex-1" nativeID={`${optionIds}-text`} testID={`${optionIds}-text`}>
                            <Text
                              className="text-sm font-semibold text-on-light dark:text-white"
                              nativeID={`${optionIds}-label`}
                              numberOfLines={2}
                              testID={`${optionIds}-label`}
                            >
                              {option.name}
                            </Text>
                            {meta ? (
                              <View className="mt-0.5" nativeID={`${optionIds}-meta`} testID={`${optionIds}-meta`}>
                                {meta}
                              </View>
                            ) : null}
                          </View>
                          {isSelected ? <MaterialCommunityIcons color={colors.accent} name="check-circle" size={18} /> : null}
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </ScrollView>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

// El `slugify` de fields.jsx no está exportado y ese archivo no se toca (el
// componente es aditivo), así que se replica la normalización mínima: el id
// de cada opción tiene que ser único y válido como atributo `id` del DOM, que
// es lo que `nativeID` se convierte en react-native-web (CLAUDE.md,
// "Identificadores de componentes"). Un id crudo con espacios o acentos rompe
// los selectores con los que se inspecciona el preview. Es solo para el id:
// la búsqueda de la opción seleccionada nunca pasa por acá.
//
// Ojo: el slug NO es inyectivo ("Club Sur" y "club-sur" colisionan), así que en
// teoría dos nativeID podrían repetirse. Con los ids numéricos de sesión/equipo
///grupo de este dominio no se da, y la alternativa (exportar `slugify` de
// fields.jsx y tocar ese archivo) no compensa el diff. `fields.jsx#slugify`
// tiene la misma propiedad y el repo la acepta.
function optionSlug(id) {
  return (
    String(id ?? '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'opcion'
  );
}
