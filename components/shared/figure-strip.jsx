import { Pressable, Text, View } from 'react-native';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';

// Varias cifras en una sola tarjeta, separadas por líneas. `emphasis` pone la
// primera sobre el verde (una por pantalla). En angosto van de a dos.
// items: [{ id, label, value, detail, tone: 'warn', onPress }]
export function FigureStrip({ idPrefix, items, emphasis = false, className = 'mb-5' }) {
  const wide = useContentIsWide();
  const list = items.filter(Boolean);
  const columns = wide ? list.length : 2;
  // En angosto, la cifra que quedaría sola en el último renglón ocupa los dos.
  const lone = !wide && list.length % 2 === 1 ? (emphasis ? 0 : list.length - 1) : -1;
  return (
    <View className={`flex-row flex-wrap overflow-hidden rounded-2xl border border-line-light bg-surface-light dark:border-slate-800 dark:bg-surface ${className}`} nativeID={idPrefix} testID={idPrefix}>
      {list.map((item, index) => {
        const id = `${idPrefix}-${item.id}`;
        const hero = emphasis && index === 0;
        const position = lone === 0 && index > 0 ? index + 1 : index;
        const Cell = item.onPress ? Pressable : View;
        const press = item.onPress ? { accessibilityLabel: `${item.label}: ${item.value}`, accessibilityRole: 'button', onPress: item.onPress } : {};
        return (
          <Cell
            className={`min-w-0 border-line-light px-4 py-3.5 dark:border-slate-800 ${hero ? 'bg-hero' : ''} ${position % columns === 0 ? '' : 'border-l'} ${position < columns ? '' : 'border-t'} ${item.onPress ? 'hover:opacity-80 active:opacity-70' : ''}`}
            key={item.id}
            nativeID={id}
            style={{ width: index === lone ? '100%' : `${100 / columns}%` }}
            testID={id}
            {...press}
          >
            <Text className={`text-[13px] ${hero ? 'text-on-hero' : 'text-muted-light dark:text-slate-400'}`} nativeID={`${id}-label`} testID={`${id}-label`}>{item.label}</Text>
            <Text className={`mt-0.5 font-bold ${hero ? 'text-[26px] text-on-hero' : `text-xl ${item.tone === 'warn' ? 'text-amber-800 dark:text-amber-400' : 'text-on-light dark:text-white'}`}`} nativeID={`${id}-value`} numberOfLines={1} style={{ fontVariant: ['tabular-nums'] }} testID={`${id}-value`}>{item.value}</Text>
            {item.detail ? <Text className={`mt-0.5 text-xs leading-4 ${hero ? 'text-muted-hero' : 'text-muted-light dark:text-slate-400'}`} nativeID={`${id}-detail`} testID={`${id}-detail`}>{item.detail}</Text> : null}
          </Cell>
        );
      })}
    </View>
  );
}
