import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { formatWeekdayLabel } from '../../utils/format-date-display.js';
import { useUpcomingTrainingsVisibility } from '../../hooks/use-upcoming-trainings-visibility.js';
import { assignmentStart, assignmentTitle } from '../../utils/calendar-board.js';
import { groupColorIndex } from '../../utils/group-color.js';
import { GroupLabel } from '../shared/group-label.jsx';
import { Button } from '../shared/button.jsx';
import { IconButton } from '../shared/icon-button.jsx';

const PREVIEW_COUNT = 5;

function UpcomingRow({ training, groups, role, onPress, first }) {
  const colors = useThemeColors();
  const id = `upcoming-training-${training.id}`;
  return (
    <Pressable accessibilityHint="Abre el detalle" accessibilityRole="button" className={`min-h-[56px] flex-row items-center gap-3 py-2 hover:opacity-80 active:opacity-70 ${first ? '' : 'border-t border-line-light dark:border-slate-800'}`} nativeID={id} onPress={onPress} testID={id}>
      <Text className="w-14 text-[13px] font-semibold text-muted-light dark:text-slate-400" nativeID={`${id}-date`} testID={`${id}-date`}>{formatWeekdayLabel(training.date, { short: true })} {Number(training.date.slice(8, 10))}</Text>
      <View className="min-w-0 flex-1 gap-0.5" nativeID={`${id}-text`} testID={`${id}-text`}>
        <Text className="text-sm font-bold text-on-light dark:text-white" nativeID={`${id}-name`} numberOfLines={1} testID={`${id}-name`}>{assignmentTitle(training)}</Text>
        <View className="flex-row items-center gap-2" nativeID={`${id}-meta`} testID={`${id}-meta`}>
          <GroupLabel colorIndex={groupColorIndex(training.groupId, groups)} idPrefix={`${id}-group`} name={role === 'runner' ? training.teamName : training.groupName} textClassName="text-xs text-muted-light dark:text-slate-400" />
          {assignmentStart(training) ? <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${id}-time`} testID={`${id}-time`}>{assignmentStart(training)}</Text> : null}
        </View>
      </View>
      <MaterialCommunityIcons color={colors.onSurfaceVariant} name="chevron-right" size={18} />
    </Pressable>
  );
}

export function UpcomingTrainingsGrid({ trainings, groups, role, loading, isFetching, userId, onSelect }) {
  const colors = useThemeColors();
  const [seeAllVisible, setSeeAllVisible] = useState(false);
  const { trainings: visibleTrainings, loading: statusLoading } = useUpcomingTrainingsVisibility(trainings, role === 'runner' ? userId : null);

  const previewLimit = PREVIEW_COUNT;
  const previewTrainings = visibleTrainings.slice(0, previewLimit);
  const hasMore = visibleTrainings.length > previewLimit;

  const select = (training) => {
    setSeeAllVisible(false);
    onSelect(training);
  };

  return (
    <View className="rounded-2xl border border-line-light bg-surface-light px-4 pb-2 pt-4 dark:border-slate-800 dark:bg-surface" nativeID="upcoming-trainings-grid-root" testID="upcoming-trainings-grid-root">
      <View className="mb-1 flex-row items-center justify-between gap-2" nativeID="upcoming-trainings-grid-title-row" testID="upcoming-trainings-grid-title-row">
        <Text accessibilityRole="header" className="text-base font-bold text-on-light dark:text-white" nativeID="upcoming-trainings-grid-title" testID="upcoming-trainings-grid-title">Lo que sigue</Text>
        {loading || isFetching || statusLoading ? <ActivityIndicator color={colors.accent} nativeID="upcoming-trainings-grid-loading" size="small" testID="upcoming-trainings-grid-loading" />
          : hasMore ? <Button idPrefix="upcoming-trainings-grid-see-all-button" label={`Ver ${visibleTrainings.length}`} onPress={() => setSeeAllVisible(true)} size="sm" /> : null}
      </View>
      {!loading && !statusLoading && previewTrainings.length === 0 ? <Text className="py-3 text-sm text-muted-light dark:text-slate-400" nativeID="upcoming-trainings-grid-empty" testID="upcoming-trainings-grid-empty">No hay entrenamientos próximos.</Text> : null}
      {previewTrainings.map((training, index) => <UpcomingRow first={index === 0} groups={groups} key={training.id} onPress={() => select(training)} role={role} training={training} />)}

      <Modal
        animationType="fade"
        nativeID="upcoming-trainings-grid-see-all-modal"
        onRequestClose={() => setSeeAllVisible(false)}
        testID="upcoming-trainings-grid-see-all-modal"
        transparent
        visible={seeAllVisible}
      >
        <View className="flex-1 bg-black/50" nativeID="upcoming-trainings-grid-see-all-modal-backdrop-wrapper" testID="upcoming-trainings-grid-see-all-modal-backdrop-wrapper">
          <Pressable
            className="absolute inset-0"
            nativeID="upcoming-trainings-grid-see-all-modal-backdrop"
            onPress={() => setSeeAllVisible(false)}
            testID="upcoming-trainings-grid-see-all-modal-backdrop"
          />
          <View className="flex-1 items-center justify-center px-4" nativeID="upcoming-trainings-grid-see-all-modal-card-wrapper" pointerEvents="box-none" testID="upcoming-trainings-grid-see-all-modal-card-wrapper">
          <View
            className="max-h-[80%] w-full max-w-lg rounded-2xl border border-line-light bg-surface-light p-4 shadow-xl dark:border-slate-700 dark:bg-surface"
            nativeID="upcoming-trainings-grid-see-all-modal-card"
            testID="upcoming-trainings-grid-see-all-modal-card"
          >
            <View className="mb-3 flex-row items-center justify-between gap-3" nativeID="upcoming-trainings-grid-see-all-modal-header" testID="upcoming-trainings-grid-see-all-modal-header">
              <Text className="text-lg font-bold text-on-light dark:text-white" nativeID="upcoming-trainings-grid-see-all-modal-title" testID="upcoming-trainings-grid-see-all-modal-title">
                Lo que sigue
              </Text>
              <IconButton icon="close" idPrefix="upcoming-trainings-grid-see-all-modal-close" label="Cerrar" onPress={() => setSeeAllVisible(false)} size={44} variant="ghost" />
            </View>
            <ScrollView nativeID="upcoming-trainings-grid-see-all-modal-scroll" testID="upcoming-trainings-grid-see-all-modal-scroll">
              <View nativeID="upcoming-trainings-grid-see-all-modal-list" testID="upcoming-trainings-grid-see-all-modal-list">
                {visibleTrainings.map((training, index) => <UpcomingRow first={index === 0} groups={groups} key={training.id} onPress={() => select(training)} role={role} training={training} />)}
              </View>
            </ScrollView>
          </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
