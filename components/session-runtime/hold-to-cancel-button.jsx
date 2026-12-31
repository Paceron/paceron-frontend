import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useThemeColors } from '../../theme/colors.js';
import { isWeb } from '../../utils/platform.js';

const HINT_MS = 1600;

// Cancelar pide mantener apretado: el botón se va llenando y al completarse
// abre la confirmación. Un toque corto no hace nada, y lo dice. En web alcanza
// con un clic, porque confirma igual.
export function HoldToCancelButton({ onTrigger, disabled = false, idPrefix, holdMs = 1200, label = 'Cancelar', className = '' }) {
  const colors = useThemeColors();
  const [holding, setHolding] = useState(false);
  const [hint, setHint] = useState(false);
  const [width, setWidth] = useState(0);
  const progress = useSharedValue(0);
  const timerRef = useRef(null);
  const hintRef = useRef(null);

  useEffect(() => () => { clearTimeout(timerRef.current); clearTimeout(hintRef.current); }, []);

  const stopHold = () => {
    clearTimeout(timerRef.current);
    timerRef.current = null;
    progress.value = withTiming(0, { duration: 160 });
    setHolding(false);
  };

  const releaseEarly = () => {
    if (!timerRef.current) return;
    stopHold();
    setHint(true);
    clearTimeout(hintRef.current);
    hintRef.current = setTimeout(() => setHint(false), HINT_MS);
  };

  const startHold = () => {
    if (disabled) return;
    setHolding(true);
    progress.value = 0;
    progress.value = withTiming(1, { duration: holdMs, easing: Easing.linear });
    timerRef.current = setTimeout(() => {
      stopHold();
      onTrigger();
    }, holdMs);
  };

  const fillStyle = useAnimatedStyle(() => ({ transform: [{ translateX: (progress.value - 1) * width }] }));

  return (
    <Pressable
      accessibilityActions={[{ name: 'activate' }]}
      accessibilityHint="Mantené apretado para cancelar"
      accessibilityLabel={label}
      accessibilityRole="button"
      className={`min-h-12 flex-row items-center justify-center gap-2 overflow-hidden rounded-xl bg-[rgba(40,48,36,0.08)] px-3 dark:bg-[rgba(203,213,225,0.12)] ${disabled ? 'opacity-50' : ''} ${className}`}
      disabled={disabled}
      nativeID={`${idPrefix}-cancel-button`}
      onAccessibilityAction={onTrigger}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      onPress={isWeb ? onTrigger : undefined}
      onPressIn={isWeb ? undefined : startHold}
      onPressOut={isWeb ? undefined : releaseEarly}
      testID={`${idPrefix}-cancel-button`}
    >
      <Animated.View nativeID={`${idPrefix}-cancel-progress`} pointerEvents="none" style={[{ backgroundColor: 'rgba(225, 29, 72, 0.28)', bottom: 0, left: 0, position: 'absolute', top: 0, width }, fillStyle]} testID={`${idPrefix}-cancel-progress`} />
      <MaterialCommunityIcons color={colors.error} name={isWeb ? 'stop-circle-outline' : 'gesture-tap-hold'} size={18} />
      <View className="shrink" nativeID={`${idPrefix}-cancel-button-text`} testID={`${idPrefix}-cancel-button-text`}>
        <Text className="text-sm font-bold text-rose-700 dark:text-rose-400" nativeID={`${idPrefix}-cancel-button-label`} numberOfLines={1} testID={`${idPrefix}-cancel-button-label`}>
          {holding ? 'Seguí apretando' : hint ? 'Mantené apretado' : label}
        </Text>
      </View>
    </Pressable>
  );
}
