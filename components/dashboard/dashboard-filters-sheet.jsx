import { useEffect } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';

export function DashboardFiltersSheet({ visible, onClose, children, footer = null, id = 'dashboard-filters-sheet' }) {
  const colors = useThemeColors();
  const reducedMotion = useReducedMotion();
  // El velo aparece con el fade del Modal; solo la hoja sube.
  const offset = useSharedValue(0);
  useEffect(() => {
    if (!visible || reducedMotion) {
      offset.value = 0;
      return;
    }
    offset.value = 1;
    offset.value = withTiming(0, { duration: 260, easing: Easing.out(Easing.cubic) });
  }, [offset, reducedMotion, visible]);
  const slideStyle = useAnimatedStyle(() => ({ transform: [{ translateY: offset.value * 80 }] }));

  return (
    <Modal
      animationType={reducedMotion ? 'none' : 'fade'}
      accessibilityViewIsModal
      nativeID={`${id}-modal`}
      onRequestClose={onClose}
      statusBarTranslucent
      testID={`${id}-modal`}
      transparent
      visible={visible}
    >
      <View className="flex-1 justify-end" nativeID={`${id}-root`} style={{ backgroundColor: 'rgba(0, 0, 0, 0.48)' }} testID={`${id}-root`}>
        <Pressable
          accessibilityLabel="Cerrar filtros"
          accessibilityRole="button"
          className="absolute inset-0"
          nativeID={`${id}-backdrop`}
          onPress={onClose}
          testID={`${id}-backdrop`}
        />
        <Animated.View nativeID={`${id}-slide`} style={[{ maxHeight: '92%' }, slideStyle]} testID={`${id}-slide`}>
        <SafeAreaView
          className="shrink overflow-hidden rounded-t-3xl border border-line-light bg-surface-light dark:border-slate-700 dark:bg-surface"
          edges={['bottom']}
          nativeID={`${id}-sheet`}
          testID={`${id}-sheet`}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            className="shrink"
            nativeID={`${id}-keyboard-avoiding`}
            testID={`${id}-keyboard-avoiding`}
          >
            <View className="items-center pb-2 pt-3" nativeID={`${id}-handle-slot`} testID={`${id}-handle-slot`}>
              <View className="h-1 w-10 rounded-full bg-surface-light-3 dark:bg-slate-600" nativeID={`${id}-handle`} testID={`${id}-handle`} />
            </View>
            <View className="flex-row items-center justify-between border-b border-line-light px-4 pb-3 dark:border-slate-700" nativeID={`${id}-header`} testID={`${id}-header`}>
              <View className="flex-row items-center gap-2" nativeID={`${id}-title-row`} testID={`${id}-title-row`}>
                <MaterialCommunityIcons color={colors.accent} name="filter-variant" size={19} />
                <Text className="text-base font-bold text-on-light dark:text-white" nativeID={`${id}-title`} testID={`${id}-title`}>
                  Filtros de rendimiento
                </Text>
              </View>
              <Pressable
                accessibilityLabel="Cerrar filtros"
                accessibilityRole="button"
                className="h-11 w-11 items-center justify-center rounded-full active:bg-surface-light-3 dark:active:bg-slate-800"
                hitSlop={4}
                nativeID={`${id}-close`}
                onPress={onClose}
                testID={`${id}-close`}
              >
                <MaterialCommunityIcons color={colors.onSurfaceVariant} name="close" size={20} />
              </Pressable>
            </View>
            <ScrollView
              className="shrink"
              contentContainerClassName="px-4 pb-5 pt-4"
              keyboardShouldPersistTaps="handled"
              nativeID={`${id}-scroll`}
              showsVerticalScrollIndicator
              testID={`${id}-scroll`}
            >
              {children}
            </ScrollView>
            {footer ? (
              <View className="border-t border-line-light px-4 py-3 dark:border-slate-700" nativeID={`${id}-footer`} testID={`${id}-footer`}>
                {footer}
              </View>
            ) : null}
          </KeyboardAvoidingView>
        </SafeAreaView>
        </Animated.View>
      </View>
    </Modal>
  );
}
