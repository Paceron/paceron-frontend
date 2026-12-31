import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useNextTrainingBanner } from '../../hooks/use-next-training-banner.js';
import { useSessionRuntimeStore } from '../../store/session-runtime-store.js';
import { displayName } from '../../utils/display-name.js';
import { useToday } from '../../hooks/use-today.js';
import { dateOfDay } from '../../utils/calendar-today.js';
import { canStartSession } from '../../utils/session-start-window.js';
import { isWeb } from '../../utils/platform.js';
import { formatDisplayDate, formatWeekdayLabel } from '../../utils/format-date-display.js';
import { BREAKPOINTS } from '../../theme/tokens.js';
import { shortPlaceLabel } from '../../utils/location-address-format.js';
import { Button } from '../shared/button.jsx';
import { ErrorState } from '../shared/error-state.jsx';
import { HomeReveal } from './home-reveal.jsx';

const CAROUSEL_AUTOPLAY_MS = 20000;
const CAROUSEL_BODY_VERTICAL_PADDING = 32;

function CarouselProgressBar({ active, idPrefix }) {
  const progress = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: progress.value }] }));

  useEffect(() => {
    if (!active) return;
    progress.value = 1;
    progress.value = withTiming(0, { duration: CAROUSEL_AUTOPLAY_MS, easing: Easing.linear });
  }, [active, progress]);

  if (!active) return null;

  return (
    <View className="absolute bottom-0 left-0 right-0 h-0.5 overflow-hidden bg-hero-2" nativeID={`${idPrefix}-autoplay-track`} pointerEvents="none" testID={`${idPrefix}-autoplay-track`}>
      <Animated.View
        nativeID={`${idPrefix}-autoplay-progress`}
        style={[{ backgroundColor: '#8cc63e', height: '100%', transformOrigin: 'left center', width: '100%' }, animatedStyle]}
        testID={`${idPrefix}-autoplay-progress`}
      />
    </View>
  );
}

function CancelledCard({ session, onPress }) {
  const idPrefix = `next-training-banner-cancelled-${session.id}`;
  const colors = useThemeColors();

  return (
    <Pressable
      accessibilityRole="button"
      className="min-h-[56px] flex-row items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 hover:bg-rose-100 active:bg-rose-100 dark:border-[#4c1d24] dark:bg-[#24111a] dark:hover:bg-rose-950 dark:active:bg-rose-950"
      nativeID={idPrefix}
      onPress={onPress}
      testID={idPrefix}
    >
      <MaterialCommunityIcons color={colors.error} name="calendar-remove-outline" size={20} />
      <View className="min-w-0 flex-1" nativeID={`${idPrefix}-text`} testID={`${idPrefix}-text`}>
        <Text className="text-sm font-bold text-on-light dark:text-white" nativeID={`${idPrefix}-name`} testID={`${idPrefix}-name`}>
          {session.sessionInstance?.name ?? 'Entrenamiento'}, cancelado
        </Text>
        <Text className="mt-0.5 text-xs text-on-light dark:text-slate-300" nativeID={`${idPrefix}-label`} testID={`${idPrefix}-label`}>
          {formatWeekdayLabel(session.date, { short: true })} {formatDisplayDate(session.date)}
        </Text>
      </View>
      <MaterialCommunityIcons color={colors.onSurfaceVariant} name="chevron-right" size={18} />
    </Pressable>
  );
}

export function NextTrainingBanner() {
  const userId = useAuthStore((s) => s.userId);
  const role = useAuthStore((s) => s.activeRole);
  const state = useNextTrainingBanner(role, userId);
  return <NextTrainingBannerView state={state} />;
}

export function NextTrainingBannerView({ state }) {
  const router = useRouter();
  const colors = useThemeColors();
  const role = useAuthStore((s) => s.activeRole);
  const setPendingSession = useSessionRuntimeStore((s) => s.setPendingSession);
  const { nextTraining, nextTrainings, cancelledSessions, loading, isFetching, error, refetch } = state;

  if (!role) return null;

  // Antes iba al calendario general (con el día como deep-link, un modal
  // más para llegar a donde ya se sabía ir) -- directo al día del grupo
  // específico, mismo destino que "Ir a este día" en day-detail-modal.jsx
  // (bug real, 2026-10-05: "para cada asignación" quedaba un paso atrás).
  // Esa ruta es de GESTIÓN (editar/cancelar/vaciar), exclusiva del
  // entrenador -- este banner se muestra para los DOS roles (es el mismo
  // componente en Home), así que un corredor no puede ir ahí (bug real
  // reportado 2026-10-08, "gravísimo": corredor viendo los botones de
  // edición del entrenador). Ahora gateado también adentro de
  // GroupCalendarDayScreen (RequireRole) como defensa real -- esto de acá
  // es además la UX correcta: el corredor va a su propio calendario
  // general con el día como deep-link (abre el mismo DayDetailModal de
  // solo lectura que ya usa su calendario, ver my-calendar-screen.jsx).
  // `assignmentId` identifica cuál de las N asignaciones del día es esta
  // -- sin él, la pantalla del día abriría sin nada seleccionado (Tarea 8,
  // Step 5 del brief). El calendario agregado del corredor (`/calendar`)
  // no tiene todavía un deep link por asignación -- abre el día entero
  // vía DayDetailModal, que ya muestra las N asignaciones en la grilla.
  const goToCalendarDay = (session) => {
    if (role === 'trainer') {
      router.push(`/teams/${session.teamId}/groups/${session.groupId}/calendar/${session.date}?assignmentId=${session.id}`);
      return;
    }
    router.push(`/calendar?date=${session.date}`);
  };

  return (
    <View nativeID="next-training-banner-root" testID="next-training-banner-root">
      {/* Sin label de sección arriba -- el contenido de la card ya se
          explica solo (fecha/nombre/equipo o el aviso de "no hay nada
          programado"). Loading/vacío usan el mismo estilo que las cards de
          Rachas/Logros (bg-white shadow-sm dark:bg-surface, sin borde) para
          no haber disparidad visual cuando no hay nada para destacar -- el
          hero CON contenido sigue con su color propio (bg-primary) a
          propósito, es una card-CTA real que lleva a "Iniciar
          entrenamiento", no una card informativa más. */}
      {loading && (
        <View className="items-center justify-center rounded-2xl bg-surface-light p-4 dark:bg-surface" nativeID="next-training-banner-loading" testID="next-training-banner-loading">
          <ActivityIndicator color={colors.accent} nativeID="next-training-banner-loading-indicator" testID="next-training-banner-loading-indicator" />
        </View>
      )}

      {/* 
        Por ahora se desabilita el banner de "no hay nada programado" para dejar el home limpio.
        En un futuro se podra ver un componente para redirigir a la busqueda de equipos o a la asignacion de entrenamientos segun el rol.
      */}
      {/* {!loading && !nextTraining && (
        <View className="items-center justify-center rounded-2xl bg-surface-light p-4 dark:bg-surface" nativeID="next-training-banner-empty" testID="next-training-banner-empty">
          <Text className="text-sm text-muted-light dark:text-slate-400" nativeID="next-training-banner-empty-label" testID="next-training-banner-empty-label">
            No tenés entrenamientos programados.
          </Text>
        </View>
      )} */}

      {!loading && error ? (
        <ErrorState idPrefix="next-training-banner-error" message="No pudimos cargar tu calendario." onRetry={refetch} />
      ) : null}

      {!loading && nextTraining && (
        <HomeReveal delay={40} idPrefix="next-training-banner-reveal">
          <NextTrainingCardGroup
            cancelledSessions={cancelledSessions}
            isFetching={isFetching}
            nextTrainings={nextTrainings}
            onAttendancePress={(session) => router.push({
              pathname: '/attendance',
              params: { team_id: String(session.teamId), session_instance_id: String(session.sessionInstance?.id ?? '') },
            })}
            onCancelledPress={goToCalendarDay}
            onHeroPress={(session) => {
              if (canStartSession(session) && !isWeb) {
                setPendingSession(session);
                if (role === 'trainer' && session.isPresencial) {
                  router.push('/trainer-session-pre-start');
                  return;
                }
                router.push('/training-session');
                return;
              }
              goToCalendarDay(session);
            }}
          />
        </HomeReveal>
      )}
    </View>
  );
}

function NextTrainingCardGroup({ nextTrainings, cancelledSessions, isFetching, onAttendancePress, onHeroPress, onCancelledPress }) {
  // El carrusel rota solo cada 20s. Con `prefers-reduced-motion` no debe
  // moverse sin que el usuario lo pida, y con el mouse encima / el foco de
  // teclado adentro / un arrastre en curso tampoco: el contenido cambia justo
  // debajo del cursor o del lector de pantalla.
  const reducedMotion = useReducedMotion();
  // Tres causas de pausa que no se pisan: puntero encima, foco de teclado
  // adentro y arrastre en curso. Soltar el arrastre no debe reanudar si el
  // mouse sigue sobre la card, y sacar el mouse no debe reanudar si el foco
  // sigue adentro.
  const [hoverPaused, setHoverPaused] = useState(false);
  const [focusPaused, setFocusPaused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const autoplayPaused = reducedMotion || hoverPaused || focusPaused || dragging;
  const [pageWidth, setPageWidth] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [uniformCardHeight, setUniformCardHeight] = useState(0);
  const [uniformContentHeight, setUniformContentHeight] = useState(0);
  const activeIndexRef = useRef(0);
  const scrollRef = useRef(null);
  const programmaticScrollRef = useRef(false);
  const programmaticScrollTimeoutRef = useRef(null);
  const programmaticTargetIndexRef = useRef(null);
  // 4 vueltas (~3.6s) y se queda quieto -- no infinito, ver el comentario
  // de useArrowBounce sobre el lag real reportado en el Home de corredor.
  const carouselKey = nextTrainings
    .map((session) => `${session.groupId ?? ''}:${session.date}:${session.sessionInstance?.id ?? ''}`)
    .join('|');
  const currentIndex = Math.min(activeIndex, nextTrainings.length - 1);
  const selectedTraining = nextTrainings[currentIndex] ?? nextTrainings[0];

  const setIndex = useCallback((index) => {
    activeIndexRef.current = index;
    setActiveIndex(index);
  }, []);

  const measureCardContentHeight = useCallback((contentHeight) => {
    if (!Number.isFinite(contentHeight) || contentHeight <= 0) return;
    const nextHeight = Math.ceil(contentHeight) + CAROUSEL_BODY_VERTICAL_PADDING;
    setUniformCardHeight((current) => (nextHeight > current ? nextHeight : current));
  }, []);

  const measureContentCardHeight = useCallback((contentHeight) => {
    if (!Number.isFinite(contentHeight) || contentHeight <= 0) return;
    const nextHeight = Math.ceil(contentHeight);
    setUniformContentHeight((current) => (nextHeight > current ? nextHeight : current));
  }, []);

  const clearProgrammaticScroll = useCallback(() => {
    programmaticScrollRef.current = false;
    programmaticTargetIndexRef.current = null;
    if (programmaticScrollTimeoutRef.current) {
      clearTimeout(programmaticScrollTimeoutRef.current);
      programmaticScrollTimeoutRef.current = null;
    }
  }, []);

  useEffect(() => () => clearProgrammaticScroll(), [clearProgrammaticScroll]);

  // RNW ya soporta scroll suave con `animated: true`; el cambio inmediato en
  // web venía de un efecto que reescribía la posición sin animación en cada
  // cambio de índice.
  const scrollToX = useCallback((x, animated) => {
    const scrollable = scrollRef.current;
    if (scrollable?.scrollTo) {
      scrollable.scrollTo({ x, y: 0, animated });
      return;
    }
    const node = scrollable?.getScrollableNode?.();
    if (node?.scrollTo) node.scrollTo({ x, y: 0, animated });
  }, []);

  useEffect(() => {
    setIndex(0);
    setUniformCardHeight(0);
    setUniformContentHeight(0);
    scrollToX(0, false);
  }, [carouselKey, scrollToX, setIndex]);

  useEffect(() => {
    if (pageWidth > 0) scrollToX(activeIndexRef.current * pageWidth, false);
  }, [pageWidth, scrollToX]);

  const scrollToIndex = useCallback((index) => {
    const nextIndex = Math.max(0, Math.min(nextTrainings.length - 1, index));
    setIndex(nextIndex);
    programmaticScrollRef.current = true;
    programmaticTargetIndexRef.current = nextIndex;
    if (programmaticScrollTimeoutRef.current) clearTimeout(programmaticScrollTimeoutRef.current);
    programmaticScrollTimeoutRef.current = setTimeout(() => {
      programmaticScrollRef.current = false;
      programmaticTargetIndexRef.current = null;
      programmaticScrollTimeoutRef.current = null;
    }, 1500);
    const targetX = nextIndex * pageWidth;
    if (isWeb) {
      // En web, iniciar el scroll suave dentro del evento de puntero hace que
      // el navegador lo cancele (la card activa cambia pero la tira no se mueve).
      setTimeout(() => scrollToX(targetX, true), 0);
      return;
    }
    scrollToX(targetX, true);
  }, [nextTrainings.length, pageWidth, scrollToX, setIndex]);

  useEffect(() => {
    if (autoplayPaused) return undefined;
    if (nextTrainings.length <= 1 || pageWidth <= 0) return undefined;
    const timer = setTimeout(() => {
      scrollToIndex((currentIndex + 1) % nextTrainings.length);
    }, CAROUSEL_AUTOPLAY_MS);
    return () => clearTimeout(timer);
  }, [autoplayPaused, currentIndex, nextTrainings.length, pageWidth, scrollToIndex]);

  const onScrollEnd = (event) => {
    if (pageWidth <= 0) return;
    const offsetX = event.nativeEvent.contentOffset.x;
    if (programmaticScrollRef.current) {
      const target = programmaticTargetIndexRef.current ?? activeIndexRef.current;
      if (Math.abs(offsetX - target * pageWidth) < 2) clearProgrammaticScroll();
      return;
    }
    const index = Math.round(offsetX / pageWidth);
    setIndex(Math.max(0, Math.min(nextTrainings.length - 1, index)));
  };

  // El arrastre manual pausa el autoplay (y lo reanuda al soltar); el
  // `onScroll` que ya corre durante el gesto no puede reanudarlo, por eso el
  // despausado vive solo en los dos eventos de fin.
  const handleScrollSettled = (event) => {
    setDragging(false);
    onScrollEnd(event);
  };

  const renderTrainingCard = (session, key, idPrefix, isCarousel = false, index = 0) => (
    <NextTrainingHeroCard
      key={key}
      activeIndex={currentIndex}
      carousel={isCarousel ? {
        canNext: currentIndex < nextTrainings.length - 1,
        canPrev: currentIndex > 0,
        currentIndex,
        isActive: currentIndex === index,
        onNext: () => scrollToIndex(currentIndex + 1),
        onPrev: () => scrollToIndex(currentIndex - 1),
        total: nextTrainings.length,
      } : null}
      idPrefix={idPrefix}
      isCarousel={isCarousel}
      isFetching={isFetching}
      autoplayPaused={isCarousel ? autoplayPaused : false}
      onMeasureCardContentHeight={isCarousel ? measureContentCardHeight : undefined}
      onMeasureContentHeight={isCarousel ? measureCardContentHeight : undefined}
      onAttendancePress={() => onAttendancePress(session)}
      onPress={() => onHeroPress(session)}
      session={session}
      uniformContentHeight={isCarousel ? uniformContentHeight : 0}
      uniformHeight={isCarousel ? uniformCardHeight : 0}
    />
  );

  return (
    <View className="gap-2" nativeID="next-training-banner-list" testID="next-training-banner-list">
      {cancelledSessions.map((session) => (
        <CancelledCard key={session.id} onPress={() => onCancelledPress(session)} session={session} />
      ))}

      <View
        className="relative w-full"
        nativeID="next-training-banner-carousel"
        onBlur={isWeb ? () => setFocusPaused(false) : undefined}
        onFocus={isWeb ? () => setFocusPaused(true) : undefined}
        onLayout={(event) => setPageWidth(event.nativeEvent.layout.width)}
        onMouseEnter={isWeb ? () => setHoverPaused(true) : undefined}
        onMouseLeave={isWeb ? () => setHoverPaused(false) : undefined}
        testID="next-training-banner-carousel"
      >
        {nextTrainings.length > 1 ? (
          <ScrollView
            ref={scrollRef}
            decelerationRate="fast"
            horizontal
            nativeID="next-training-banner-carousel-pages"
            onMomentumScrollBegin={() => setDragging(true)}
            onMomentumScrollEnd={handleScrollSettled}
            onScroll={onScrollEnd}
            onScrollBeginDrag={() => {
              clearProgrammaticScroll();
              setDragging(true);
            }}
            onScrollEndDrag={handleScrollSettled}
            pagingEnabled
            scrollEventThrottle={16}
            showsHorizontalScrollIndicator={false}
            testID="next-training-banner-carousel-pages"
          >
            {nextTrainings.map((session, index) => (
              <View
                key={`${session.groupId ?? ''}:${session.date}:${session.sessionInstance?.id ?? index}`}
                nativeID={`next-training-banner-carousel-page-${index + 1}`}
                className="relative"
                style={{ width: pageWidth || '100%' }}
                testID={`next-training-banner-carousel-page-${index + 1}`}
              >
                {renderTrainingCard(
                  session,
                  `hero-${session.groupId ?? ''}-${session.date}-${index}`,
                  `next-training-banner-hero-${index + 1}`,
                  true,
                  index,
                )}
              </View>
            ))}
          </ScrollView>
        ) : (
          renderTrainingCard(selectedTraining, 'hero-single', 'next-training-banner-hero')
        )}

      </View>
    </View>
  );
}

function CarouselArrow({ direction, disabled, idPrefix, onPress }) {
  const isPrevious = direction === 'previous';
  return (
    <Pressable
      accessibilityLabel={isPrevious ? 'Entrenamiento anterior' : 'Siguiente entrenamiento'}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      className="items-center justify-center rounded-lg hover:bg-[rgba(243,250,245,0.13)] active:bg-[rgba(243,250,245,0.2)]"
      disabled={disabled}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      nativeID={`${idPrefix}-${direction}`}
      onPress={(event) => {
        event?.stopPropagation?.();
        onPress();
      }}
      style={{ height: 28, opacity: disabled ? 0.35 : 1, width: 28 }}
      testID={`${idPrefix}-${direction}`}
    >
      <MaterialCommunityIcons color="#f3faf5" name={isPrevious ? 'chevron-left' : 'chevron-right'} size={22} />
    </Pressable>
  );
}

// El bloque verde del Inicio: la hora manda, al lado qué es y dónde, y a la
// derecha la acción. Toda la tarjeta lleva al detalle.
function NextTrainingHeroCard({ session, onPress, onAttendancePress, isFetching, idPrefix, isCarousel, autoplayPaused = false, carousel, activeIndex, uniformHeight, uniformContentHeight, onMeasureContentHeight, onMeasureCardContentHeight }) {
  const role = useAuthStore((s) => s.activeRole);
  const { width } = useWindowDimensions();
  const inRow = width >= BREAKPOINTS.side;
  const isActive = isCarousel ? Boolean(carousel?.isActive) : true;
  const today = useToday();
  const isToday = session.date === today;
  const canStart = canStartSession(session, dateOfDay(today)) && !isWeb;
  const canTakeAttendance = role === 'trainer' && session.isPresencial && isToday;
  const dayLabel = isToday ? 'Hoy' : `${formatWeekdayLabel(session.date, { short: true })} ${formatDisplayDate(session.date).slice(0, 5).replace('-', '/')}`;
  const reveal = useSharedValue(1);
  const revealStyle = useAnimatedStyle(() => ({
    opacity: reveal.value,
    transform: [{ translateX: (1 - reveal.value) * 14 }],
  }));

  useEffect(() => {
    if (!isCarousel || !isActive) return;
    reveal.value = 0;
    reveal.value = withTiming(1, { duration: 240, easing: Easing.out(Easing.cubic) });
  }, [activeIndex, isActive, isCarousel, reveal]);

  // Los botones viven dentro de la tarjeta, que también es presionable.
  const stop = (action) => (event) => {
    event?.stopPropagation?.();
    action();
  };

  return (
    <Pressable
      className="relative overflow-hidden rounded-2xl bg-hero"
      nativeID={idPrefix}
      onPress={onPress}
      style={isCarousel && uniformHeight > 0 ? { height: uniformHeight } : undefined}
      testID={idPrefix}
    >
      <View className={isCarousel ? 'relative flex-1' : 'relative'} nativeID={`${idPrefix}-body`} testID={`${idPrefix}-body`}>
        <View className="px-5 py-4" nativeID={`${idPrefix}-content-wrapper`} testID={`${idPrefix}-content-wrapper`}>
          <Animated.View
            nativeID={`${idPrefix}-reveal`}
            onLayout={isCarousel ? (event) => onMeasureContentHeight?.(event.nativeEvent.layout.height) : undefined}
            style={revealStyle}
            testID={`${idPrefix}-reveal`}
          >
            <View className="min-h-[28px] flex-row items-center justify-between" nativeID={`${idPrefix}-heading`} testID={`${idPrefix}-heading`}>
              <Text className="text-sm font-bold text-on-hero" nativeID={`${idPrefix}-day`} testID={`${idPrefix}-day`}>{dayLabel}</Text>
              {isCarousel ? (
                <View className="flex-row items-center gap-1" nativeID={`${idPrefix}-carousel-controls`} testID={`${idPrefix}-carousel-controls`}>
                  <CarouselArrow direction="previous" disabled={!carousel.canPrev} idPrefix={idPrefix} onPress={carousel.onPrev} />
                  <Text className="text-xs font-bold text-muted-hero" nativeID={`${idPrefix}-position`} testID={`${idPrefix}-position`}>{`${carousel.currentIndex + 1} de ${carousel.total}`}</Text>
                  <CarouselArrow direction="next" disabled={!carousel.canNext} idPrefix={idPrefix} onPress={carousel.onNext} />
                </View>
              ) : null}
            </View>

            <View
              className={inRow ? 'flex-row items-center gap-7' : 'gap-3.5'}
              nativeID={`${idPrefix}-text`}
              onLayout={isCarousel ? (event) => onMeasureCardContentHeight?.(event.nativeEvent.layout.height) : undefined}
              style={isCarousel && uniformContentHeight > 0 ? { minHeight: uniformContentHeight } : undefined}
              testID={`${idPrefix}-text`}
            >
              <View className={inRow ? 'border-r border-line-hero pr-7' : 'flex-row items-baseline gap-2.5 border-b border-line-hero pb-3'} nativeID={`${idPrefix}-time`} testID={`${idPrefix}-time`}>
                {session.timeFrom ? (
                  <>
                    <Text className="text-[54px] font-extrabold leading-[58px] text-on-hero" nativeID={`${idPrefix}-time-from`} style={{ fontVariant: ['tabular-nums'], letterSpacing: -2 }} testID={`${idPrefix}-time-from`}>{session.timeFrom}</Text>
                    {session.timeTo ? <Text className="text-[13px] text-on-hero" nativeID={`${idPrefix}-time-to`} testID={`${idPrefix}-time-to`}>hasta las {session.timeTo}</Text> : null}
                  </>
                ) : (
                  <Text className="text-2xl font-extrabold text-on-hero" nativeID={`${idPrefix}-no-time`} testID={`${idPrefix}-no-time`}>Sin horario</Text>
                )}
              </View>

              <View className={`gap-1 ${inRow ? 'min-w-0 flex-1' : ''}`} nativeID={`${idPrefix}-copy`} testID={`${idPrefix}-copy`}>
                <Text className="text-[22px] font-bold leading-7 text-on-hero" nativeID={`${idPrefix}-title`} numberOfLines={2} testID={`${idPrefix}-title`}>
                  {displayName(session.sessionInstance?.name) || 'Entrenamiento'}
                </Text>
                <Text className="text-sm text-on-hero" nativeID={`${idPrefix}-scope`} testID={`${idPrefix}-scope`}>
                  {[session.teamName, session.groupName, session.isPresencial ? 'Presencial' : 'Asíncrona'].filter(Boolean).join(' · ')}
                </Text>
                {session.location?.label ? (
                  <View className="flex-row items-center gap-1.5" nativeID={`${idPrefix}-place`} testID={`${idPrefix}-place`}>
                    <MaterialCommunityIcons color="#f3faf5" name="map-marker-outline" size={16} />
                    <Text className="shrink text-sm text-on-hero" nativeID={`${idPrefix}-place-label`} testID={`${idPrefix}-place-label`}>{shortPlaceLabel(session.location.label)}</Text>
                  </View>
                ) : null}
              </View>

              <View className={inRow ? 'w-[190px] gap-2' : 'mt-auto gap-2'} nativeID={`${idPrefix}-actions`} testID={`${idPrefix}-actions`}>
                {canStart ? <Button icon="play" idPrefix={`${idPrefix}-start`} label="Iniciar entrenamiento" level="primary" onPress={stop(onPress)} /> : null}
                {canTakeAttendance ? <Button icon="clipboard-check-outline" idPrefix={`${idPrefix}-attendance`} label="Tomar asistencia" level={canStart ? 'onHero' : 'primary'} onPress={stop(onAttendancePress)} /> : null}
                {canStart ? null : <Button idPrefix={`${idPrefix}-detail`} label="Ver detalle" level={canTakeAttendance ? 'onHero' : 'primary'} onPress={stop(onPress)} />}
              </View>
            </View>
          </Animated.View>
        </View>

        <CarouselProgressBar active={isCarousel && isActive && !autoplayPaused} idPrefix={idPrefix} />
      </View>

      {isFetching && (
        <View className="absolute right-4 top-4" nativeID={`${idPrefix}-fetching-overlay`} testID={`${idPrefix}-fetching-overlay`}>
          <ActivityIndicator color="#f3faf5" nativeID={`${idPrefix}-fetching-indicator`} size="small" testID={`${idPrefix}-fetching-indicator`} />
        </View>
      )}
    </Pressable>
  );
}
