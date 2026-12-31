import { useEffect } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { useLeaveTransition } from '../../hooks/use-leave-transition.js';
import { PaceronBrand } from '../brand/paceron-brand.jsx';
import { Button } from '../shared/button.jsx';
import { TrackField } from '../shared/track-field.jsx';
import { ThemeToggle } from '../theme/theme-toggle.jsx';
import { CLOSING_CONTENT, HERO_CONTENT, RUNNER_CONTENT, SCENES, SOON_CONTENT, TRAINER_CONTENT } from './landing-content.js';
import { AttendanceScene, ComplianceScene, LiveReadout, PaymentsScene, RouteScene, WeekScene } from './landing/scenes.jsx';
import { LandingScrollProvider, Pop, Stage } from './landing/stage.jsx';

const ID = 'landing';
const WRAP = { alignSelf: 'center', maxWidth: 1180, width: '100%' };
const ORBITRON = { fontFamily: 'Orbitron_700Bold' };

function Actions({ id, wide, onRegister, onLogin }) {
  return (
    <View className={wide ? 'flex-row gap-3' : 'w-full gap-3'} nativeID={`${id}-actions`} testID={`${id}-actions`}>
      <Button className={wide ? 'px-8' : ''} idPrefix={`${id}-primary-cta`} label={HERO_CONTENT.primaryCta} level="primary" onPress={onRegister} size="lg" />
      <Button className={wide ? 'px-8' : ''} idPrefix={`${id}-secondary-cta`} label={HERO_CONTENT.secondaryCta} level="onHero" onPress={onLogin} size="lg" />
    </View>
  );
}

function Hero({ wide, width, height, ...actions }) {
  const id = `${ID}-hero`;
  const heroHeight = wide ? Math.max(600, Math.min(780, height)) : undefined;
  const track = wide
    ? { height: 470, rotate: -16, style: { left: width * 0.5 - 40, top: heroHeight / 2 - 250 }, width: Math.max(780, width * 0.6) }
    : { height: 300, rotate: -16, style: { left: -30, top: 40 }, width: 640 };
  return (
    <View className="overflow-hidden bg-hero" nativeID={id} style={{ height: heroHeight }} testID={id}>
      {wide ? <TrackField id={`${id}-track`} {...track} /> : null}
      <View className={`flex-1 px-5 ${wide ? 'pb-12 pt-5' : 'pb-9 pt-3'}`} nativeID={`${id}-content`} style={WRAP} testID={`${id}-content`}>
        <View className="flex-row items-center justify-between" nativeID={`${id}-bar`} testID={`${id}-bar`}>
          <PaceronBrand onDark size={wide ? 24 : 20} />
          <ThemeToggle tone="side" />
        </View>
        <View className={wide ? 'flex-1 flex-row items-center justify-between gap-10' : 'mt-9'} nativeID={`${id}-body`} testID={`${id}-body`}>
          <View className={wide ? 'w-[560px]' : ''} nativeID={`${id}-copy`} testID={`${id}-copy`}>
            <Pop id={`${ID}-title-pop`} y={28}>
              <Text accessibilityRole="header" className={`text-on-hero ${wide ? 'text-[46px] leading-[56px]' : 'text-[31px] leading-[39px]'}`} nativeID={`${ID}-title`} style={ORBITRON} testID={`${ID}-title`}>{HERO_CONTENT.title}</Text>
            </Pop>
            <Pop delay={140} id={`${ID}-description-pop`} y={24}>
              <Text className={`mt-5 text-on-hero ${wide ? 'max-w-[500px] text-lg leading-7' : 'text-base leading-6'}`} nativeID={`${ID}-description`} testID={`${ID}-description`}>{HERO_CONTENT.description}</Text>
            </Pop>
            <Pop delay={260} id={`${ID}-actions-pop`} style={{ marginTop: 32 }} y={20}>
              <Actions id={ID} wide={wide} {...actions} />
            </Pop>
          </View>
          {wide ? (
            <Pop delay={420} id={`${id}-readout-pop`} scale={0.9} style={{ marginRight: 32, width: 340 }} y={40}>
              <LiveReadout id={`${id}-readout`} />
            </Pop>
          ) : (
            // En el teléfono la pista va debajo del texto, con la serie encima.
            <View className="-mx-5 mt-6 h-[330px] justify-end px-5" nativeID={`${id}-stage`} testID={`${id}-stage`}>
              <TrackField id={`${id}-track`} {...track} />
              <Pop delay={420} id={`${id}-readout-pop`} scale={0.94} y={30}><LiveReadout id={`${id}-readout`} /></Pop>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

function SceneCard({ scene, flex, wide, children }) {
  const id = `${ID}-scene-${scene}`;
  const copy = SCENES[scene];
  return (
    <View className={`gap-6 rounded-2xl border border-line-light bg-surface-light dark:border-slate-800 dark:bg-surface ${wide ? 'justify-between p-7' : 'p-5'}`} nativeID={id} style={wide ? { flex } : undefined} testID={id}>
      <View nativeID={`${id}-copy`} testID={`${id}-copy`}>
        <Text accessibilityRole="header" className="text-xl font-bold text-on-light dark:text-white" nativeID={`${id}-title`} testID={`${id}-title`}>{copy.title}</Text>
        <Text className="mt-1.5 max-w-[480px] text-[15px] leading-6 text-muted-light dark:text-slate-300" nativeID={`${id}-description`} testID={`${id}-description`}>{copy.description}</Text>
      </View>
      {children}
    </View>
  );
}

function Heading({ id, title, description, onLime = false, wide }) {
  return (
    <View nativeID={`${id}-heading`} testID={`${id}-heading`}>
      <Text accessibilityRole="header" className={`${wide ? 'text-[34px] leading-[44px]' : 'text-2xl leading-8'} ${onLime ? 'text-on-primary' : 'text-on-light dark:text-white'}`} nativeID={`${id}-title`} style={ORBITRON} testID={`${id}-title`}>{title}</Text>
      <Text className={`mt-3 max-w-[560px] ${wide ? 'text-lg leading-7' : 'text-base leading-6'} ${onLime ? 'text-on-primary' : 'text-muted-light dark:text-slate-300'}`} nativeID={`${id}-description`} testID={`${id}-description`}>{description}</Text>
    </View>
  );
}

function RunnerBand({ wide }) {
  const id = `${ID}-runner`;
  return (
    <View className={`bg-primary ${wide ? 'py-24' : 'py-14'}`} nativeID={`${id}-band`} testID={`${id}-band`}>
      <View className={`px-5 ${wide ? 'flex-row items-center justify-between gap-16' : 'gap-9'}`} nativeID={`${id}-content`} style={WRAP} testID={`${id}-content`}>
        <View className={wide ? 'flex-1' : ''} nativeID={`${id}-copy`} testID={`${id}-copy`}>
          <Heading description={RUNNER_CONTENT.description} id={id} onLime title={RUNNER_CONTENT.title} wide={wide} />
          <View className="mt-7 gap-4" nativeID={`${id}-points`} testID={`${id}-points`}>
            {RUNNER_CONTENT.points.map((point, index) => (
              <Pop delay={200 + index * 120} id={`${id}-point-${index}`} key={point.icon} x={-20} y={0}>
                <View className="flex-row items-center gap-3" nativeID={`${id}-point-${index}-row`} testID={`${id}-point-${index}-row`}>
                  <MaterialCommunityIcons color="#111518" name={point.icon} size={22} />
                  <Text className="min-w-0 flex-1 text-base font-semibold text-on-primary" nativeID={`${id}-point-${index}-text`} testID={`${id}-point-${index}-text`}>{point.text}</Text>
                </View>
              </Pop>
            ))}
          </View>
        </View>
        <View className={wide ? 'w-[460px]' : ''} nativeID={`${id}-route-wrap`} testID={`${id}-route-wrap`}><RouteScene id={`${id}-route`} /></View>
      </View>
    </View>
  );
}

// Portada para quien todavía no entró, en la web y en la app. La pista del
// encabezado es la firma de la marca y se repite en el ingreso.
export function LandingScreen() {
  const router = useRouter();
  const wide = useContentIsWide();
  const { width, height } = useWindowDimensions();
  const scrollY = useSharedValue(0);
  const viewport = useSharedValue(height);
  useEffect(() => { viewport.value = height; }, [height, viewport]);
  const onScroll = useAnimatedScrollHandler((event) => { scrollY.value = event.contentOffset.y; });
  const { leave, style: leaveStyle } = useLeaveTransition();
  const actions = { onLogin: () => leave(() => router.push('/login')), onRegister: () => leave(() => router.push('/register')) };
  const row = wide ? 'flex-row gap-5' : 'gap-4';

  return (
    <LandingScrollProvider value={{ scrollY, viewport }}>
      <StatusBar style="light" />
      <View className="flex-1 bg-hero" nativeID={ID} testID={ID}>
        <Animated.View nativeID={`${ID}-leave`} style={[{ flex: 1 }, leaveStyle]} testID={`${ID}-leave`}>
          <Animated.ScrollView nativeID={`${ID}-scroll`} onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} style={{ flex: 1 }} testID={`${ID}-scroll`}>
            <Hero height={height} width={width} wide={wide} {...actions} />

            <View className={`bg-paper dark:bg-ink ${wide ? 'h-24' : 'h-14'}`} nativeID={`${ID}-gap-top`} testID={`${ID}-gap-top`} />
            <Section id={`${ID}-trainer`}>
              <Heading description={TRAINER_CONTENT.description} id={`${ID}-trainer`} title={TRAINER_CONTENT.title} wide={wide} />
            </Section>
            <Section id={`${ID}-row-1`} top={wide ? 40 : 28}>
              <View className={row} nativeID={`${ID}-row-1-cards`} testID={`${ID}-row-1-cards`}>
                <SceneCard flex={7} scene="week" wide={wide}><WeekScene id={`${ID}-week`} wide={wide} /></SceneCard>
                <SceneCard flex={5} scene="attendance" wide={wide}><AttendanceScene id={`${ID}-attendance`} /></SceneCard>
              </View>
            </Section>
            <Section id={`${ID}-row-2`} top={wide ? 20 : 16}>
              <View className={row} nativeID={`${ID}-row-2-cards`} testID={`${ID}-row-2-cards`}>
                <SceneCard flex={5} scene="compliance" wide={wide}><ComplianceScene id={`${ID}-compliance`} /></SceneCard>
                <SceneCard flex={7} scene="payments" wide={wide}><PaymentsScene id={`${ID}-payments`} /></SceneCard>
              </View>
            </Section>
            <View className={`bg-paper dark:bg-ink ${wide ? 'h-24' : 'h-14'}`} nativeID={`${ID}-gap-runner`} testID={`${ID}-gap-runner`} />

            <Stage from={0} id={`${ID}-runner`}><RunnerBand wide={wide} /></Stage>

            <Section bottom={wide ? 72 : 48} id={`${ID}-soon`} top={wide ? 72 : 48}>
              <Text accessibilityRole="header" className="text-xl font-bold text-on-light dark:text-white" nativeID={`${ID}-soon-title`} testID={`${ID}-soon-title`}>{SOON_CONTENT.title}</Text>
              <Text className="mt-1.5 max-w-[640px] text-[15px] leading-6 text-muted-light dark:text-slate-300" nativeID={`${ID}-soon-description`} testID={`${ID}-soon-description`}>{SOON_CONTENT.description}</Text>
            </Section>

            <View className="overflow-hidden bg-hero" nativeID={`${ID}-closing`} testID={`${ID}-closing`}>
              <TrackField height={420} id={`${ID}-closing-track`} rotate={-8} runners={wide} style={{ right: wide ? -160 : -420, top: -90 }} width={900} />
              <View className={`px-5 ${wide ? 'py-24' : 'py-14'}`} nativeID={`${ID}-closing-content`} style={WRAP} testID={`${ID}-closing-content`}>
                <Text accessibilityRole="header" className={`max-w-[620px] text-on-hero ${wide ? 'text-[34px] leading-[44px]' : 'text-2xl leading-8'}`} nativeID={`${ID}-closing-title`} style={ORBITRON} testID={`${ID}-closing-title`}>{CLOSING_CONTENT.title}</Text>
                <Text className="mb-8 mt-3 text-lg text-on-hero" nativeID={`${ID}-closing-description`} testID={`${ID}-closing-description`}>{CLOSING_CONTENT.description}</Text>
                <Actions id={`${ID}-closing`} wide={wide} {...actions} />
                <Text className="mt-14 text-sm text-muted-hero" nativeID={`${ID}-copyright`} testID={`${ID}-copyright`}>© 2026 Paceron</Text>
              </View>
            </View>
          </Animated.ScrollView>
        </Animated.View>
      </View>
    </LandingScrollProvider>
  );
}

// Un tramo sobre el fondo de página, a todo el ancho y con el contenido centrado.
function Section({ children, id, top = 0, bottom = 0 }) {
  return (
    <Stage background="bg-paper dark:bg-ink" id={`${id}-stage`} style={{ paddingBottom: bottom, paddingTop: top }}>
      <View className="px-5" nativeID={`${id}-content`} style={WRAP} testID={`${id}-content`}>{children}</View>
    </Stage>
  );
}
