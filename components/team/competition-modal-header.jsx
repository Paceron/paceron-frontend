import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import { useThemeColors } from '../../theme/colors.js';
import { buildCompetitionDatesLabel, buildCompetitionName, COMPETITION_TYPE_ICON } from '../../utils/competition-title.js';
import { IconButton } from '../shared/icon-button.jsx';

export function CompetitionModalHeader({ competition, icon, idPrefix, onClose, title }) {
  const colors = useThemeColors();
  const datesLabel = competition ? buildCompetitionDatesLabel(competition) : null;
  const competitionLabel = competition ? (competition.name ?? buildCompetitionName(competition)) : null;

  return (
    <View className="mb-4 flex-row items-start gap-2" nativeID={`${idPrefix}-header`} testID={`${idPrefix}-header`}>
      <View className="mt-0.5 h-9 w-9 items-center justify-center rounded-full bg-primary-tint dark:bg-primary/15" nativeID={`${idPrefix}-header-icon`} testID={`${idPrefix}-header-icon`}>
        <MaterialCommunityIcons color={colors.accent} name={icon ?? COMPETITION_TYPE_ICON[competition?.type] ?? 'trophy-variant'} size={18} />
      </View>
      <View className="min-w-0 flex-1" nativeID={`${idPrefix}-header-text`} testID={`${idPrefix}-header-text`}>
        <Text className="text-base font-bold text-on-light dark:text-white" nativeID={`${idPrefix}-title`} testID={`${idPrefix}-title`}>
          {title}
        </Text>
        {competitionLabel ? (
          <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-competition-name`} numberOfLines={1} testID={`${idPrefix}-competition-name`}>
            {competitionLabel}
          </Text>
        ) : null}
        {datesLabel ? (
          <View className="mt-0.5 flex-row items-center gap-1" nativeID={`${idPrefix}-dates`} testID={`${idPrefix}-dates`}>
            <MaterialCommunityIcons color={colors.onSurfaceVariant} name="calendar-range" size={12} />
            <Text className="text-[11px] text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-dates-label`} testID={`${idPrefix}-dates-label`}>
              {datesLabel}
            </Text>
          </View>
        ) : null}
      </View>
      <IconButton icon="close" iconSize={18} idPrefix={`${idPrefix}-close-button`} label="Cerrar" onPress={onClose} size={32} />
    </View>
  );
}
