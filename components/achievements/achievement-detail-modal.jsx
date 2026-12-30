import { useEffect, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { isUnlocked, tierFor, withUnit } from '../../utils/achievement-tracks.js';
import { formatDisplayDate } from '../../utils/format-date-display.js';
import { Button } from '../shared/button.jsx';
import { ProgressBar } from '../shared/progress-bar.jsx';
import { Medal } from './medal.jsx';

const ID = 'achievement-detail-modal';

// Una medalla en grande: qué hay que hacer para ganarla y cuándo se ganó, o cuánto
// falta. Conserva lo último que mostró para no vaciarse mientras se cierra.
export function AchievementDetailModal({ track, step, visible, onClose }) {
  const [shown, setShown] = useState(null);
  useEffect(() => {
    if (track && step) setShown({ step, track });
  }, [step, track]);
  const current = track && step ? { step, track } : shown;
  const unlocked = isUnlocked(current?.step);
  const count = current?.step.count ?? null;
  const percent = count === null ? 0 : Math.min(100, Math.round((count / current.step.threshold) * 100));

  return (
    <Modal animationType="fade" nativeID={ID} onRequestClose={onClose} testID={ID} transparent visible={visible}>
      <Pressable accessibilityLabel="Cerrar" className="flex-1 items-center justify-center bg-black/60 px-4" nativeID={`${ID}-backdrop`} onPress={onClose} testID={`${ID}-backdrop`}>
        <Pressable className="w-full max-w-sm overflow-hidden rounded-2xl border border-line-light bg-surface-light dark:border-slate-700 dark:bg-surface" nativeID={`${ID}-card`} onPress={() => {}} testID={`${ID}-card`}>
          {current ? (
            <>
              <View className="items-center bg-hero px-5 pb-5 pt-7" nativeID={`${ID}-stage`} testID={`${ID}-stage`}>
                <Medal icon={current.step.iconName} id={`${ID}-medal`} key={current.step.id} locked={!unlocked} percent={percent} ribbon size={124} tier={tierFor(current.track, current.step)} />
              </View>
              <View className="gap-3 p-5" nativeID={`${ID}-body`} testID={`${ID}-body`}>
                <View nativeID={`${ID}-text`} testID={`${ID}-text`}>
                  <Text accessibilityRole="header" className="text-center text-xl font-extrabold text-on-light dark:text-white" nativeID={`${ID}-title`} testID={`${ID}-title`}>{current.step.name}</Text>
                  <Text className="mt-1 text-center text-sm leading-5 text-muted-light dark:text-slate-300" nativeID={`${ID}-description`} testID={`${ID}-description`}>{current.step.description}</Text>
                </View>
                {unlocked ? (
                  <Text className="text-center text-sm font-bold text-accent-deep dark:text-primary" nativeID={`${ID}-unlocked`} testID={`${ID}-unlocked`}>{current.step.unlockedAt ? `Ganada el ${formatDisplayDate(current.step.unlockedAt.slice(0, 10))}` : 'Ganada'}</Text>
                ) : count === null ? null : (
                  <View nativeID={`${ID}-progress`} testID={`${ID}-progress`}>
                    <ProgressBar nativeID={`${ID}-progress-bar`} percent={percent} testID={`${ID}-progress-bar`} tone="accent" />
                    <Text className="mt-1.5 text-center text-[13px] text-on-light dark:text-slate-200" nativeID={`${ID}-progress-text`} testID={`${ID}-progress-text`}>{withUnit(count, current.step.unit)} de {withUnit(current.step.threshold, current.step.unit)}</Text>
                  </View>
                )}
                <Button className="mt-1" idPrefix={`${ID}-close-button`} label="Cerrar" onPress={onClose} />
              </View>
            </>
          ) : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
}
