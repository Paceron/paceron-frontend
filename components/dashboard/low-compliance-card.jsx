import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useDashboardLeaderboard } from '../../hooks/use-dashboard-leaderboard.js';
import { formatMetric, hasMetric } from '../../utils/dashboard-format.js';
import { LOW_COMPLIANCE } from '../../utils/roster-view.js';
import { ErrorState } from '../shared/error-state.jsx';
import { Button } from '../shared/button.jsx';
import { PersonAvatar } from '../shared/person-avatar.jsx';
import { SkeletonBlock } from '../shared/skeleton.jsx';
import { ChartCard } from './charts/chart-surface.jsx';

const ID = 'dashboard-low-compliance';
const SHOWN = 4;
const fullName = (item) => [item.name, item.surname].filter(Boolean).join(' ') || 'Corredor';

// Con quién conviene hablar: los que menos cumplen con los filtros puestos. Solo
// para el entrenador; el corredor no puede leer el ranking.
export function LowComplianceCard({ scope, teamId, className = '' }) {
  const router = useRouter();
  const { items, loading, failed, refetch } = useDashboardLeaderboard({ ...scope, sort: 'compliance_rate', order: 'asc', pageSize: SHOWN });
  const rows = items.filter((item) => hasMetric(item.compliance_rate)).slice(0, SHOWN);
  return (
    <View className={`grow ${className}`} nativeID={`${ID}-slot`} testID={`${ID}-slot`}>
      <ChartCard action={<Button idPrefix={`${ID}-all`} label="Ver equipo" onPress={() => router.replace(`/teams/${teamId}?tab=corredores`)} size="sm" />} id={ID} title="Menor cumplimiento">
        {failed ? <ErrorState idPrefix={`${ID}-error`} message="No pudimos cargar el cumplimiento de tus corredores." onRetry={refetch} />
          : loading ? <SkeletonBlock height={150} nativeID={`${ID}-loading`} rounded="rounded-xl" testID={`${ID}-loading`} width="100%" />
          : rows.length === 0 ? <Text className="py-3 text-sm text-muted-light dark:text-slate-400" nativeID={`${ID}-empty`} testID={`${ID}-empty`}>Nadie tiene series con objetivo en este período.</Text>
            : rows.map((item, index) => {
              const id = `${ID}-${item.athlete_user_id ?? item.user_id ?? index}`;
              return (
                <View className={`min-h-[52px] flex-row items-center gap-3 ${index ? 'border-t border-line-light dark:border-slate-800' : ''}`} key={id} nativeID={id} testID={id}>
                  <PersonAvatar idPrefix={`${id}-avatar`} name={fullName(item)} size={34} />
                  <View className="min-w-0 flex-1" nativeID={`${id}-text`} testID={`${id}-text`}>
                    <Text className="text-sm font-bold text-on-light dark:text-white" nativeID={`${id}-name`} numberOfLines={1} testID={`${id}-name`}>{fullName(item)}</Text>
                  </View>
                  <Text className={`text-[15px] font-bold ${item.compliance_rate < LOW_COMPLIANCE ? 'text-amber-800 dark:text-amber-400' : 'text-on-light dark:text-white'}`} nativeID={`${id}-rate`} testID={`${id}-rate`}>{formatMetric(item.compliance_rate, '%')}</Text>
                </View>
              );
            })}
      </ChartCard>
    </View>
  );
}
