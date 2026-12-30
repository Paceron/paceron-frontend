import { Pressable, Text } from 'react-native';

// Renglón al pie de un formulario de ingreso: una pregunta y a dónde lleva.
export function AuthLink({ idPrefix, question, action, onPress, disabled = false, className = '' }) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityState={{ disabled }}
      className={`min-h-[44px] flex-row items-center justify-center gap-x-1.5 rounded-lg px-3 hover:bg-surface-light-3 active:opacity-70 dark:hover:bg-surface-2 ${className}`}
      disabled={disabled}
      nativeID={`${idPrefix}-button`}
      onPress={onPress}
      testID={`${idPrefix}-button`}
    >
      {question ? <Text className="text-sm text-muted-light dark:text-slate-300" nativeID={`${idPrefix}-label`} testID={`${idPrefix}-label`}>{question}</Text> : null}
      {action ? <Text className="text-sm font-bold text-accent-deep dark:text-primary" nativeID={`${idPrefix}-emphasis`} testID={`${idPrefix}-emphasis`}>{action}</Text> : null}
    </Pressable>
  );
}
