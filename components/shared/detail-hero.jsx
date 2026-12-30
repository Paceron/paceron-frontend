import { Text, View } from 'react-native';

// Cabecera verde de un detalle: título, una frase, acciones (niveles `onHero`) y
// las cifras que lo resumen. Va una sola por pantalla (DESIGN.md).
export function DetailHero({ idPrefix, title, subtitle = null, actions = null, figures = [], aside = null, children = null, rounded = 'rounded-t-2xl' }) {
  const shown = figures.filter((f) => f && f.value != null);
  return (
    <View className={`gap-4 bg-hero px-5 pb-5 pt-4 ${rounded}`} nativeID={`${idPrefix}-hero`} testID={`${idPrefix}-hero`}>
      <View className="flex-row items-start justify-between gap-5" nativeID={`${idPrefix}-hero-top`} testID={`${idPrefix}-hero-top`}>
        <View className="min-w-0 flex-1" nativeID={`${idPrefix}-hero-text`} testID={`${idPrefix}-hero-text`}>
          <Text accessibilityRole="header" className="text-[22px] font-bold leading-7 text-on-hero" nativeID={`${idPrefix}-hero-title`} testID={`${idPrefix}-hero-title`}>{title}</Text>
          {subtitle ? <Text className="mt-1 text-[13px] leading-[18px] text-muted-hero" nativeID={`${idPrefix}-hero-subtitle`} testID={`${idPrefix}-hero-subtitle`}>{subtitle}</Text> : null}
        </View>
        {aside}
      </View>
      {actions ? <View className="flex-row flex-wrap gap-2" nativeID={`${idPrefix}-hero-actions`} testID={`${idPrefix}-hero-actions`}>{actions}</View> : null}
      {children}
      {shown.length ? (
        <View className="flex-row flex-wrap gap-x-5 gap-y-2 border-t border-line-hero pt-3.5" nativeID={`${idPrefix}-hero-figures`} testID={`${idPrefix}-hero-figures`}>
          {shown.map((f) => (
            <Text className="text-[13px] text-on-hero" key={f.id} nativeID={`${idPrefix}-hero-figure-${f.id}`} testID={`${idPrefix}-hero-figure-${f.id}`}>
              <Text className="text-lg font-bold" nativeID={`${idPrefix}-hero-figure-${f.id}-value`} testID={`${idPrefix}-hero-figure-${f.id}-value`}>{f.value}</Text> {f.label}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

// El cuerpo que cuelga de la cabecera.
export function DetailBody({ idPrefix, children, className = '' }) {
  return (
    <View className={`rounded-b-2xl border border-t-0 border-line-light bg-surface-light px-5 pb-5 pt-4 dark:border-slate-800 dark:bg-surface ${className}`} nativeID={`${idPrefix}-body`} testID={`${idPrefix}-body`}>
      {children}
    </View>
  );
}
