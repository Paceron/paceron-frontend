import { Text, View } from 'react-native';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { isWeb } from '../../utils/platform.js';

// Un solo lenguaje para la caja de todos los campos. El anillo es de web: en
// nativo `ring-*` usa variables CSS y agregarlo al enfocar remontaría el campo,
// así que ahí el foco cambia solo el color del borde.
const RING = {
  within: 'focus-within:ring-2 focus-within:ring-accent-deep dark:focus-within:ring-primary focus-within:border-accent-deep dark:focus-within:border-primary',
  self: 'focus:ring-2 focus:ring-accent-deep dark:focus:ring-primary focus:border-accent-deep dark:focus:border-primary',
  visible: 'focus-visible:ring-2 focus-visible:ring-accent-deep dark:focus-visible:ring-primary focus-visible:border-accent-deep dark:focus-visible:border-primary',
};
const ERROR_RING = {
  within: 'focus-within:ring-2 focus-within:ring-rose-400',
  self: 'focus:ring-2 focus:ring-rose-400',
  visible: 'focus-visible:ring-2 focus-visible:ring-rose-400',
};

// `focus` dice quién recibe el foco: un hijo de la caja (`within`), la caja
// misma (`self`, controles web) o un botón (`visible`). `focused` es para nativo.
export function fieldBoxClass({ error, disabled, touched, focused, focus = 'within' } = {}) {
  if (disabled) return 'border-line-light bg-surface-light-2 opacity-60 dark:border-slate-800 dark:bg-slate-900';
  if (error) return `border-rose-400 bg-rose-50 dark:border-rose-800 dark:bg-slate-900 ${isWeb ? ERROR_RING[focus] : ''}`;
  const border = touched || focused ? 'border-accent-deep dark:border-primary' : 'border-line-strong-light dark:border-slate-700';
  return `${border} bg-surface-light dark:bg-slate-900 ${isWeb ? RING[focus] : ''}`;
}

export function FieldLabel({ idPrefix, label, required, className }) {
  return (
    <Text className={className} nativeID={`${idPrefix}-label`} testID={`${idPrefix}-label`}>
      {label}
      {required ? (
        // Va dentro del mismo Text para que el lector anuncie "Nombre *" junto.
        <>
          {' '}
          <Text accessibilityRole="text" className="text-rose-700 dark:text-rose-400" nativeID={`${idPrefix}-required`} testID={`${idPrefix}-required`}>
            *
          </Text>
        </>
      ) : null}
    </Text>
  );
}

// Bajo el campo: error y, si no hay, ayuda. En ancho reserva su lugar, para que dos
// campos en la misma fila no se desalineen. En el teléfono van uno debajo del otro:
// ahí ocupa solo lo que dice, y una ayuda de dos líneas no se corta.
export function FieldMessage({ idPrefix, error, hint, className = 'h-5' }) {
  const wide = useContentIsWide();
  if (!wide && !error && !hint) return null;
  return (
    <View className={wide ? className : 'pt-1'} nativeID={`${idPrefix}-error-row`} testID={`${idPrefix}-error-row`}>
      {error ? (
        <Text accessibilityLiveRegion="polite" className="text-xs text-rose-700 dark:text-rose-400" nativeID={`${idPrefix}-error`} testID={`${idPrefix}-error`}>{error}</Text>
      ) : hint ? (
        <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-hint`} testID={`${idPrefix}-hint`}>{hint}</Text>
      ) : null}
    </View>
  );
}
