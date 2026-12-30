import { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeMode } from '../../../providers/theme-provider.jsx';
import { useThemeColors } from '../../../theme/colors.js';
import { GROUP_COLORS } from '../../../utils/group-color.js';
import { PersonAvatar } from '../../shared/person-avatar.jsx';
import { Fill, Pop, useStageActive } from './stage.jsx';

const TABULAR = { fontVariant: ['tabular-nums'] };
const AnimatedPath = Animated.createAnimatedComponent(Path);

// Muestras de la app con datos de ejemplo: son ilustración, no se tocan.
const WEEK = [
  { day: 'Lun', items: [{ group: 0, name: 'Trote', time: '19:00', presencial: true }] },
  { day: 'Mar', items: [{ group: 1, name: 'Fondo' }] },
  { day: 'Mié', items: [{ group: 0, name: 'Series', time: '19:00', presencial: true }, { group: 1, name: 'Fuerza', time: '20:30', presencial: true }] },
  { day: 'Jue', items: [] },
  { day: 'Vie', items: [{ group: 0, name: 'Suave' }] },
  { day: 'Sáb', items: [{ group: 1, name: 'Cuestas', time: '09:00', presencial: true }] },
  { day: 'Dom', items: [{ group: 0, name: 'Largo' }] },
];

export function WeekScene({ id, wide }) {
  const { colorScheme } = useThemeMode();
  const dark = colorScheme === 'dark';
  let order = 0;
  const days = wide ? WEEK : WEEK.slice(0, 5);
  return (
    <View className="flex-row gap-1.5" nativeID={id} testID={id}>
      {days.map((day) => (
        <View className="min-h-[132px] flex-1 gap-1.5 rounded-lg bg-surface-light-2 p-1.5 dark:bg-surface-2" key={day.day} nativeID={`${id}-${day.day}`} testID={`${id}-${day.day}`}>
          <Text className="text-[11px] font-semibold text-muted-light dark:text-slate-400" nativeID={`${id}-${day.day}-label`} testID={`${id}-${day.day}-label`}>{day.day}</Text>
          {day.items.map((item) => {
            const tone = GROUP_COLORS[item.group];
            const key = `${id}-${day.day}-${item.name}`;
            order += 1;
            const text = { color: dark ? tone.textDark : tone.textLight };
            return (
              <Pop delay={160 + order * 90} id={key} key={item.name} scale={0.8} y={-14}>
                <View
                  nativeID={`${key}-chip`}
                  style={[
                    { borderRadius: 6, paddingHorizontal: 6, paddingVertical: 5 },
                    item.presencial
                      ? { backgroundColor: dark ? tone.tintDark : tone.tintLight }
                      : { borderColor: dark ? tone.dark : tone.light, borderStyle: 'dashed', borderWidth: 1 },
                  ]}
                  testID={`${key}-chip`}
                >
                  {item.time ? <Text className="text-[11px] font-semibold" nativeID={`${key}-time`} style={text} testID={`${key}-time`}>{item.time}</Text> : null}
                  <Text className="text-[11px] font-bold" nativeID={`${key}-name`} numberOfLines={1} style={text} testID={`${key}-name`}>{item.name}</Text>
                </View>
              </Pop>
            );
          })}
        </View>
      ))}
    </View>
  );
}

// Dibujo de un QR, no un código que se pueda leer.
const QR = ['1111111010111', '1000001001101', '1011101011001', '1011101000111', '1000001010010', '1111111010101', '0000000011010', '1101011100101', '0110100111011', '1011011010010', '1110100101111', '0100110110010', '1011101011101'];
const PRESENT = ['Lucía Fernández', 'Martín Gómez', 'Sofía Pérez'];

export function AttendanceScene({ id }) {
  const colors = useThemeColors();
  const cell = 7;
  return (
    <View className="flex-row items-center gap-5" nativeID={id} testID={id}>
      <Pop id={`${id}-qr`} scale={0.85} y={0}>
        <View className="rounded-xl bg-surface-light p-3 dark:bg-slate-100" nativeID={`${id}-qr-box`} style={{ borderColor: 'rgba(40, 48, 36, 0.16)', borderWidth: 1 }} testID={`${id}-qr-box`}>
          <Svg height={QR.length * cell} width={QR.length * cell}>
            {QR.flatMap((row, y) => [...row].map((bit, x) => (bit === '1' ? <Rect fill="#12402b" height={cell} key={`${x}-${y}`} width={cell} x={x * cell} y={y * cell} /> : null)))}
          </Svg>
        </View>
      </Pop>
      <View className="min-w-0 flex-1 gap-2.5" nativeID={`${id}-list`} testID={`${id}-list`}>
        {PRESENT.map((name, index) => (
          <Pop delay={420 + index * 260} id={`${id}-person-${index}`} key={name} x={-18} y={0}>
            <View className="flex-row items-center gap-2.5" nativeID={`${id}-person-${index}-row`} testID={`${id}-person-${index}-row`}>
              <PersonAvatar colorIndex={index % 2} idPrefix={`${id}-person-${index}-avatar`} name={name} size={30} />
              <Text className="min-w-0 flex-1 text-[13px] font-semibold text-on-light dark:text-slate-100" nativeID={`${id}-person-${index}-name`} numberOfLines={1} testID={`${id}-person-${index}-name`}>{name}</Text>
              <MaterialCommunityIcons color={colors.ok ?? colors.accent} name="check-circle" size={18} />
            </View>
          </Pop>
        ))}
      </View>
    </View>
  );
}

const RATES = [['Lucía Fernández', 96], ['Diego Ruiz', 88], ['Sofía Pérez', 81], ['Martín Gómez', 54]];

export function ComplianceScene({ id }) {
  const colors = useThemeColors();
  return (
    <View className="gap-3.5" nativeID={id} testID={id}>
      {RATES.map(([name, rate], index) => {
        const low = rate < 80;
        const row = `${id}-row-${index}`;
        return (
          <View nativeID={row} key={name} testID={row}>
            <View className="mb-1.5 flex-row justify-between gap-3" nativeID={`${row}-text`} testID={`${row}-text`}>
              <Text className="min-w-0 flex-1 text-[13px] font-semibold text-on-light dark:text-slate-100" nativeID={`${row}-name`} numberOfLines={1} testID={`${row}-name`}>{name}</Text>
              <Text className={`text-[13px] font-bold ${low ? 'text-amber-800 dark:text-amber-400' : 'text-on-light dark:text-white'}`} nativeID={`${row}-rate`} style={TABULAR} testID={`${row}-rate`}>{rate} %</Text>
            </View>
            <View className="h-2 overflow-hidden rounded-full bg-surface-light-3 dark:bg-slate-700" nativeID={`${row}-track`} testID={`${row}-track`}>
              <Fill color={low ? colors.warn : colors.accent} delay={200 + index * 120} id={`${row}-fill`} percent={rate} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

const MONTHS = [['Ago', 46], ['Sep', 58], ['Oct', 52], ['Nov', 74], ['Dic', 92]];

export function PaymentsScene({ id }) {
  const colors = useThemeColors();
  return (
    <View className="flex-row items-end gap-3" nativeID={id} testID={id}>
      {MONTHS.map(([month, percent], index) => (
        <View className="flex-1 items-center gap-2" key={month} nativeID={`${id}-${month}`} testID={`${id}-${month}`}>
          <View className="h-[104px] w-full" nativeID={`${id}-${month}-track`} testID={`${id}-${month}-track`}>
            <Fill color={index === MONTHS.length - 1 ? colors.primary : colors.accent} delay={160 + index * 110} id={`${id}-${month}-bar`} percent={percent} vertical />
          </View>
          <Text className="text-xs font-semibold text-muted-light dark:text-slate-400" nativeID={`${id}-${month}-label`} testID={`${id}-${month}-label`}>{month}</Text>
        </View>
      ))}
    </View>
  );
}

const pad = (n) => String(n).padStart(2, '0');
const clock = (s) => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
// Una pasada de 1000 m a 3:48. Al terminar vuelve a empezar.
const LAP_SECONDS = 228;
const SERIES = 5;

// Una serie corriendo: el reloj avanza de verdad.
export function LiveReadout({ id }) {
  const reducedMotion = useReducedMotion();
  const [seconds, setSeconds] = useState(161);
  useEffect(() => {
    if (reducedMotion) return undefined;
    const timer = setInterval(() => setSeconds((s) => (s >= LAP_SECONDS ? 1 : s + 1)), 1000);
    return () => clearInterval(timer);
  }, [reducedMotion]);
  const meters = Math.round((seconds / LAP_SECONDS) * 1000);
  return (
    <View className="w-full rounded-2xl bg-surface p-5" nativeID={id} style={{ boxShadow: '0 18px 40px rgba(2, 18, 10, 0.45)' }} testID={id}>
      <View className="flex-row items-center justify-between gap-3" nativeID={`${id}-head`} testID={`${id}-head`}>
        <Text className="text-sm font-bold text-white" nativeID={`${id}-name`} testID={`${id}-name`}>Pasadas de 1000 m</Text>
        <Text className="text-[13px] font-semibold text-slate-300" nativeID={`${id}-series`} testID={`${id}-series`}>Serie 3 de {SERIES}</Text>
      </View>
      <View className="mt-2 flex-row items-end justify-between gap-3" nativeID={`${id}-figures`} testID={`${id}-figures`}>
        <Text className="text-[52px] font-extrabold leading-[58px] text-white" nativeID={`${id}-time`} style={[TABULAR, { letterSpacing: -1.5 }]} testID={`${id}-time`}>{clock(seconds)}</Text>
        <Text className="mb-2 text-xl font-bold text-primary" nativeID={`${id}-distance`} style={TABULAR} testID={`${id}-distance`}>{meters} m</Text>
      </View>
      <View className="mt-3 flex-row gap-1.5" nativeID={`${id}-sets`} testID={`${id}-sets`}>
        {Array.from({ length: SERIES }, (_, index) => (
          <View className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-3" key={index} nativeID={`${id}-set-${index}`} testID={`${id}-set-${index}`}>
            <View className="h-full rounded-full bg-primary" nativeID={`${id}-set-${index}-fill`} style={{ width: index < 2 ? '100%' : index === 2 ? `${meters / 10}%` : '0%' }} testID={`${id}-set-${index}-fill`} />
          </View>
        ))}
      </View>
    </View>
  );
}

const ROUTE = 'M22 176 C 40 120, 78 150, 96 112 S 92 44, 146 40 S 196 92, 232 78 S 292 26, 326 58 S 330 132, 286 146 S 214 128, 188 160 S 120 214, 66 200 S 14 200, 22 176';
const ROUTE_LENGTH = 960;

// El recorrido que se va dibujando, con sus tres cifras.
export function RouteScene({ id }) {
  const active = useStageActive();
  const reducedMotion = useReducedMotion();
  const drawn = useSharedValue(reducedMotion ? 1 : 0);
  useEffect(() => {
    if (reducedMotion) return;
    drawn.value = active ? withDelay(250, withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.cubic) })) : withTiming(0, { duration: 200 });
  }, [active, drawn, reducedMotion]);
  const routeProps = useAnimatedProps(() => ({ strokeDashoffset: ROUTE_LENGTH * (1 - drawn.value) }));
  const figures = useMemo(() => [['Distancia', '8,2 km'], ['Tiempo', '41:36'], ['Ritmo', '5:04 /km']], []);
  const end = useAnimatedStyle(() => ({ opacity: drawn.value > 0.97 ? 1 : 0 }));
  return (
    <View className="overflow-hidden rounded-2xl bg-surface" nativeID={id} testID={id}>
      <View nativeID={`${id}-map`} style={{ aspectRatio: 350 / 230 }} testID={`${id}-map`}>
        <Svg height="100%" viewBox="0 0 350 230" width="100%">
          {['M0 60 L350 20', 'M0 150 L350 190', 'M70 0 L110 230', 'M210 0 L190 230', 'M300 0 L320 230'].map((d) => <Path d={d} key={d} stroke="#22304a" strokeWidth={9} />)}
          <Path d={ROUTE} fill="none" stroke="#3b4d2a" strokeLinecap="round" strokeWidth={6} />
          <AnimatedPath animatedProps={routeProps} d={ROUTE} fill="none" stroke="#8cc63e" strokeDasharray={`${ROUTE_LENGTH} ${ROUTE_LENGTH}`} strokeLinecap="round" strokeWidth={6} />
        </Svg>
        <Animated.View nativeID={`${id}-finish`} style={[{ backgroundColor: '#ffffff', borderColor: '#8cc63e', borderRadius: 9, borderWidth: 4, height: 18, left: `${(22 / 350) * 100}%`, marginLeft: -9, marginTop: -9, position: 'absolute', top: `${(176 / 230) * 100}%`, width: 18 }, end]} testID={`${id}-finish`} />
      </View>
      <View className="flex-row border-t border-slate-700 px-4 py-3.5" nativeID={`${id}-figures`} testID={`${id}-figures`}>
        {figures.map(([label, value]) => (
          <View className="flex-1" key={label} nativeID={`${id}-${label}`} testID={`${id}-${label}`}>
            <Text className="text-xs text-slate-400" nativeID={`${id}-${label}-label`} testID={`${id}-${label}-label`}>{label}</Text>
            <Text className="mt-0.5 text-lg font-bold text-white" nativeID={`${id}-${label}-value`} style={TABULAR} testID={`${id}-${label}-value`}>{value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
