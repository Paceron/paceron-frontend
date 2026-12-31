import { Text, View } from 'react-native';

const EMPTY = '—';

// Un dato de una ficha: rótulo chico y valor debajo.
export function DetailField({ label, value, idPrefix, className = 'mb-3.5' }) {
  const text = value != null && String(value).trim() ? String(value) : EMPTY;
  return (
    <View className={className} nativeID={idPrefix} testID={idPrefix}>
      <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-label`} testID={`${idPrefix}-label`}>{label}</Text>
      <Text className="mt-0.5 text-sm font-semibold leading-5 text-on-light dark:text-slate-100" nativeID={`${idPrefix}-value`} testID={`${idPrefix}-value`}>{text}</Text>
    </View>
  );
}
