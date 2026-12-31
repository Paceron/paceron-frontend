import { useMemo, useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { useAchievements } from '../../hooks/use-achievements.js';
import { useStamps } from '../../hooks/use-stamps.js';
import { useAchievementsTabStore } from '../../store/achievements-tab-store.js';
import { buildTracks, isUnlocked, tierFor } from '../../utils/achievement-tracks.js';
import { formatDisplayDate } from '../../utils/format-date-display.js';
import { Button } from '../shared/button.jsx';
import { ErrorState } from '../shared/error-state.jsx';
import { SkeletonBlock } from '../shared/skeleton.jsx';
import { AchievementDetailModal } from './achievement-detail-modal.jsx';
import { Medal } from './medal.jsx';

const ID = 'trophy-case-tab';

// Estantes: las piezas apoyadas, de a tantas por fila como entren, y la tabla debajo.
function Shelves({ id, items, perShelf, renderItem }) {
  const rows = [];
  for (let index = 0; index < items.length; index += perShelf) rows.push(items.slice(index, index + perShelf));
  return rows.map((row, index) => (
    <View className="mt-5" key={index} nativeID={`${id}-shelf-${index}`} testID={`${id}-shelf-${index}`}>
      <View className="flex-row items-end" nativeID={`${id}-shelf-${index}-items`} testID={`${id}-shelf-${index}-items`}>
        {row.map((item, position) => <View className="items-center px-1" key={item.key} nativeID={`${id}-item-${item.key}`} style={{ width: `${100 / perShelf}%` }} testID={`${id}-item-${item.key}`}>{renderItem(item, index * perShelf + position)}</View>)}
      </View>
      <View className="h-2 rounded-sm bg-hero-3" nativeID={`${id}-shelf-${index}-board`} testID={`${id}-shelf-${index}-board`} />
      <View className="h-1.5 bg-[rgba(0,0,0,0.22)]" nativeID={`${id}-shelf-${index}-shadow`} testID={`${id}-shelf-${index}-shadow`} />
      <View className="mt-2 flex-row items-start" nativeID={`${id}-shelf-${index}-labels`} testID={`${id}-shelf-${index}-labels`}>
        {row.map((item) => (
          <View className="items-center px-1" key={item.key} nativeID={`${id}-label-${item.key}`} style={{ width: `${100 / perShelf}%` }} testID={`${id}-label-${item.key}`}>
            <Text className="text-center text-[13px] font-semibold leading-[17px] text-on-hero" nativeID={`${id}-label-${item.key}-name`} numberOfLines={2} testID={`${id}-label-${item.key}-name`}>{item.name}</Text>
            <Text className="text-center text-xs text-muted-hero" nativeID={`${id}-label-${item.key}-date`} testID={`${id}-label-${item.key}-date`}>{item.date}</Text>
          </View>
        ))}
      </View>
    </View>
  ));
}

function EmptyShelf({ id, text, actionLabel, onAction }) {
  return (
    <View className="mt-4 items-start gap-3" nativeID={id} testID={id}>
      <Text className="text-sm leading-5 text-muted-hero" nativeID={`${id}-text`} testID={`${id}-text`}>{text}</Text>
      <Button idPrefix={`${id}-action`} label={actionLabel} level="onHero" onPress={onAction} size="sm" />
    </View>
  );
}

const Heading = ({ id, title, count }) => (
  <View className="flex-row items-baseline justify-between gap-3" nativeID={`${id}-head`} testID={`${id}-head`}>
    <Text accessibilityRole="header" className="text-lg font-bold text-on-hero" nativeID={`${id}-title`} testID={`${id}-title`}>{title}</Text>
    {count ? <Text className="text-[13px] text-muted-hero" nativeID={`${id}-count`} testID={`${id}-count`}>{count}</Text> : null}
  </View>
);

// Lo ganado, para mirarlo: copas de competencias arriba y medallas abajo, de la más
// nueva a la más vieja.
export function TrophyCaseTab() {
  const { width } = useWindowDimensions();
  const setActiveTab = useAchievementsTabStore((state) => state.setActiveTab);
  const stamps = useStamps();
  const { achievements, loading, error, refetch } = useAchievements();
  const [open, setOpen] = useState(null);
  const tracks = useMemo(() => buildTracks(achievements), [achievements]);
  const medals = tracks.flatMap((track) => track.steps.filter(isUnlocked).map((step) => ({ date: step.unlockedAt ? formatDisplayDate(step.unlockedAt.slice(0, 10)) : null, key: step.id, name: step.name, step, track })))
    .sort((a, b) => (b.step.unlockedAt ?? '').localeCompare(a.step.unlockedAt ?? ''));
  const cups = stamps.competitions.map((stamp) => ({ date: stamp.grantedAt ? formatDisplayDate(stamp.grantedAt.slice(0, 10)) : '', key: String(stamp.id), name: stamp.sourceName }));
  const size = width >= 700 ? 84 : 68;

  if (loading || stamps.loading) return <SkeletonBlock height={420} nativeID={`${ID}-loading`} rounded="rounded-2xl" testID={`${ID}-loading`} width="100%" />;
  if (error || stamps.error) return <ErrorState idPrefix={`${ID}-error`} message="No pudimos cargar tu vitrina." onRetry={() => Promise.all([refetch(), stamps.refetch()])} />;

  return (
    <View className="gap-5" nativeID={ID} testID={ID}>
      <View className="rounded-2xl bg-hero p-5" nativeID={`${ID}-cups`} testID={`${ID}-cups`}>
        <Heading count={cups.length ? `${cups.length} ${cups.length === 1 ? 'ganada' : 'ganadas'}` : null} id={`${ID}-cups`} title="Copas de competencias" />
        {cups.length ? <Shelves id={`${ID}-cups`} items={cups} perShelf={width >= 1024 ? 5 : width >= 700 ? 4 : 3} renderItem={(item, index) => <Medal delay={index * 70} icon="trophy" id={`${ID}-cup-${item.key}`} size={size + 12} tier="gold" />} />
          : <EmptyShelf actionLabel="Ver competencias" id={`${ID}-cups-empty`} onAction={() => setActiveTab('competitions')} text="Este estante espera tu primera victoria." />}
      </View>
      <View className="rounded-2xl bg-hero p-5" nativeID={`${ID}-medals`} testID={`${ID}-medals`}>
        <Heading count={`${medals.length} de ${achievements.length}`} id={`${ID}-medals`} title="Medallas" />
        {medals.length ? (
          <Shelves
            id={`${ID}-medals`}
            items={medals}
            perShelf={width >= 1024 ? 6 : width >= 700 ? 5 : 3}
            renderItem={(item, index) => (
              <Pressable accessibilityLabel={`Ver ${item.name}`} accessibilityRole="button" className="hover:opacity-85 active:opacity-70" nativeID={`${ID}-medal-${item.key}`} onPress={() => setOpen(item)} testID={`${ID}-medal-${item.key}`}>
                <Medal delay={Math.min(index * 60, 600)} icon={item.step.iconName} id={`${ID}-medal-${item.key}-shape`} ribbon size={size} tier={tierFor(item.track, item.step)} />
              </Pressable>
            )}
          />
        ) : <EmptyShelf actionLabel="Ver medallas" id={`${ID}-medals-empty`} onAction={() => setActiveTab('achievements')} text="La primera llega al terminar un entrenamiento." />}
      </View>
      <AchievementDetailModal onClose={() => setOpen(null)} step={open?.step} track={open?.track} visible={Boolean(open)} />
    </View>
  );
}
