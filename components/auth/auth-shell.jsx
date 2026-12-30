import { createContext, useContext, useEffect } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { useLeaveTransition } from '../../hooks/use-leave-transition.js';
import { PaceronBrand } from '../brand/paceron-brand.jsx';
import { ScreenBackButton } from '../shared/screen-back-button.jsx';
import { TrackField } from '../shared/track-field.jsx';
import { ThemeToggle } from '../theme/theme-toggle.jsx';

const ORBITRON = { fontFamily: 'Orbitron_700Bold' };
const OUT = Easing.out(Easing.exp);
const LeaveContext = createContext((action) => action());

// Para irse de una pantalla de ingreso con la salida animada: `leave(() => router.push(...))`.
export const useAuthLeave = () => useContext(LeaveContext);

function Enter({ children, delay = 0, x = 0, y = 0, id, style }) {
  const reducedMotion = useReducedMotion();
  const p = useSharedValue(reducedMotion ? 1 : 0);
  useEffect(() => {
    if (!reducedMotion) p.value = withDelay(delay, withTiming(1, { duration: 560, easing: OUT }));
  }, [delay, p, reducedMotion]);
  const animated = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ translateX: (1 - p.value) * x }, { translateY: (1 - p.value) * y }] }));
  return <Animated.View nativeID={id} style={[style, animated]} testID={id}>{children}</Animated.View>;
}

// Marco de ingreso, registro y recuperación. En ancho, la pista de la portada a
// la izquierda y el formulario a la derecha; en el teléfono, una franja arriba.
// `aside` es la frase del panel; `maxWidth`, el ancho del formulario.
export function AuthShell({ title, subtitle, aside, maxWidth = 420, onBack, children }) {
  const router = useRouter();
  const wide = useContentIsWide();
  const { width, height } = useWindowDimensions();
  const { leave, style: leaveStyle } = useLeaveTransition();
  const goBack = onBack ?? (() => leave(() => (router.canGoBack() ? router.back() : router.replace('/'))));
  const panelWidth = Math.round(Math.min(640, width * 0.44));

  const heading = (
    <Enter id="auth-shell-heading" y={18}>
      <Text accessibilityRole="header" className="text-[28px] leading-9 text-on-light dark:text-white" nativeID="auth-shell-title" style={ORBITRON} testID="auth-shell-title">{title}</Text>
      {subtitle ? <Text className="mt-2 text-[15px] leading-[22px] text-muted-light dark:text-slate-300" nativeID="auth-shell-subtitle" testID="auth-shell-subtitle">{subtitle}</Text> : null}
    </Enter>
  );

  const form = (
    <KeyboardAwareScrollView
      contentContainerStyle={{ flexGrow: 1 }}
      enableOnAndroid
      extraScrollHeight={24}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <Animated.View nativeID="auth-shell-form" style={[{ alignSelf: 'center', flexGrow: 1, justifyContent: wide ? 'center' : 'flex-start', maxWidth: maxWidth + 40, paddingHorizontal: 20, paddingVertical: wide ? 32 : 24, width: '100%' }, leaveStyle]} testID="auth-shell-form">
        <ScreenBackButton className="mb-4" idPrefix="auth-shell-back" label="Volver" onPress={goBack} />
        {heading}
        <Enter delay={110} id="auth-shell-body" style={{ marginTop: 28 }} y={26}>{children}</Enter>
      </Animated.View>
    </KeyboardAwareScrollView>
  );

  return (
    <LeaveContext.Provider value={leave}>
      <StatusBar style={wide ? 'auto' : 'light'} />
      {wide ? (
        <View className="flex-1 flex-row bg-paper dark:bg-ink" nativeID="auth-shell" testID="auth-shell">
          <View className="overflow-hidden bg-hero" nativeID="auth-shell-panel" style={{ width: panelWidth }} testID="auth-shell-panel">
            <TrackField height={420} id="auth-shell-track" rotate={-24} style={{ left: panelWidth * 0.12, top: height * 0.5 - 290 }} width={640} />
            <Enter id="auth-shell-panel-content" style={{ flex: 1, justifyContent: 'space-between', padding: 36 }} x={-24}>
              <PaceronBrand onDark size={24} />
              <Text className="max-w-[420px] text-[30px] leading-10 text-on-hero" nativeID="auth-shell-aside" style={ORBITRON} testID="auth-shell-aside">{aside}</Text>
            </Enter>
          </View>
          <View className="min-w-0 flex-1" nativeID="auth-shell-main" testID="auth-shell-main">
            <View className="absolute right-5 top-4 z-header" nativeID="auth-shell-theme" testID="auth-shell-theme"><ThemeToggle /></View>
            {form}
          </View>
        </View>
      ) : (
        <SafeAreaView className="flex-1 bg-hero" edges={['top']} nativeID="auth-shell" testID="auth-shell">
          <View className="h-[132px] overflow-hidden" nativeID="auth-shell-panel" testID="auth-shell-panel">
            <TrackField height={250} id="auth-shell-track" rotate={-14} style={{ left: 40, top: -46 }} width={560} />
            <View className="flex-row items-center justify-between px-5 pt-3" nativeID="auth-shell-bar" testID="auth-shell-bar">
              <PaceronBrand onDark size={20} />
              <ThemeToggle tone="side" />
            </View>
          </View>
          <View className="-mt-6 flex-1 overflow-hidden rounded-t-[24px] bg-paper dark:bg-ink" nativeID="auth-shell-main" testID="auth-shell-main">{form}</View>
        </SafeAreaView>
      )}
    </LeaveContext.Provider>
  );
}
