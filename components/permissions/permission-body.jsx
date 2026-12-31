import { Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { PERMISSION_COPY } from '../../utils/permission-copy.js';
import { Button } from '../shared/button.jsx';

function Step({ id, number, children }) {
  return (
    <View className="flex-row items-center gap-3" nativeID={id} testID={id}>
      <View className="h-7 w-7 items-center justify-center rounded-full bg-tonal dark:bg-tonal-dark" nativeID={`${id}-number`} testID={`${id}-number`}>
        <Text className="text-[13px] font-extrabold text-on-tonal dark:text-on-tonal-dark" nativeID={`${id}-number-value`} testID={`${id}-number-value`}>{number}</Text>
      </View>
      <Text className="min-w-0 flex-1 text-[15px] text-on-light dark:text-slate-200" nativeID={`${id}-text`} testID={`${id}-text`}>{children}</Text>
    </View>
  );
}

// Para qué es el permiso y qué hacer. Bloqueado, el sistema ya no pregunta: se
// explica cómo activarlo a mano.
export function PermissionBody({ kind, blocked, idPrefix, onAccept, onSkip, skipLabel }) {
  const colors = useThemeColors();
  const copy = PERMISSION_COPY[kind];
  return (
    <View className="w-full" nativeID={`${idPrefix}-body`} testID={`${idPrefix}-body`}>
      <Text accessibilityRole="header" className="text-center text-[24px] font-extrabold leading-8 text-on-light dark:text-white" nativeID={`${idPrefix}-title`} testID={`${idPrefix}-title`}>{copy.title}</Text>
      <Text className="mt-2 text-center text-[15px] leading-[22px] text-muted-light dark:text-slate-300" nativeID={`${idPrefix}-text`} testID={`${idPrefix}-text`}>{blocked ? copy.blocked : copy.text}</Text>
      {blocked ? (
        <View className="mt-5 gap-3" nativeID={`${idPrefix}-steps`} testID={`${idPrefix}-steps`}>
          <Step id={`${idPrefix}-step-1`} number={1}>Abrí los ajustes de Paceron</Step>
          <Step id={`${idPrefix}-step-2`} number={2}>{kind === 'notifications' ? 'Entrá a Notificaciones' : `Entrá a Permisos y elegí ${copy.where}`}</Step>
          <Step id={`${idPrefix}-step-3`} number={3}>{kind === 'notifications' ? 'Activalas y volvé acá' : 'Tocá Permitir y volvé acá'}</Step>
        </View>
      ) : (
        <View className="mt-4 flex-row items-center gap-2.5 rounded-xl bg-surface-light-2 px-3.5 py-3 dark:bg-surface-2" nativeID={`${idPrefix}-note`} testID={`${idPrefix}-note`}>
          <MaterialCommunityIcons color={colors.accent} name="shield-check-outline" size={20} />
          <Text className="min-w-0 flex-1 text-[13px] leading-[18px] text-on-light dark:text-slate-200" nativeID={`${idPrefix}-note-text`} testID={`${idPrefix}-note-text`}>{copy.note}</Text>
        </View>
      )}
      <View className="mt-6 gap-2" nativeID={`${idPrefix}-actions`} testID={`${idPrefix}-actions`}>
        <Button idPrefix={`${idPrefix}-accept`} label={blocked ? 'Abrir ajustes' : copy.accept} level="primary" onPress={onAccept} size="lg" />
        <Button idPrefix={`${idPrefix}-skip`} label={skipLabel ?? copy.skip} level="quiet" onPress={onSkip} size="lg" />
      </View>
    </View>
  );
}
