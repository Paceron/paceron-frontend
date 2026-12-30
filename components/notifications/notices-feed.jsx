import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNotifications } from '../../hooks/use-notifications.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useThemeColors } from '../../theme/colors.js';
import { groupNotices, noticeLook, noticeTime, roleOfNotice } from '../../utils/notification-feed.js';
import { normalizeNotificationRoute } from '../../utils/notification-route.js';
import { Button } from '../shared/button.jsx';
import { ErrorState } from '../shared/error-state.jsx';
import { SkeletonBlock } from '../shared/skeleton.jsx';

const ID = 'notices-feed';

function NoticeRow({ notice, first, onOpen }) {
  const colors = useThemeColors();
  const id = `${ID}-item-${notice.id}`;
  const look = noticeLook(notice.type);
  const canOpen = Boolean(normalizeNotificationRoute(notice.route));
  return (
    <Pressable accessibilityHint={canOpen ? 'Abre la pantalla' : undefined} accessibilityLabel={`${notice.read ? '' : 'Sin leer. '}${notice.title}. ${notice.body}`} accessibilityRole="button" className={`flex-row items-start gap-3 px-4 py-3.5 hover:bg-surface-light-2 active:bg-surface-light-3 dark:hover:bg-surface-2 dark:active:bg-surface-3 ${first ? '' : 'border-t border-line-light dark:border-slate-800'}`} nativeID={id} onPress={() => onOpen(notice)} testID={id}>
      <View className={`h-10 w-10 items-center justify-center rounded-xl ${look.tone === 'warn' ? 'bg-amber-100 dark:bg-amber-500/15' : 'bg-tonal dark:bg-tonal-dark'}`} nativeID={`${id}-icon`} testID={`${id}-icon`}>
        <MaterialCommunityIcons color={look.tone === 'warn' ? colors.warn : colors.accent} name={look.icon} size={20} />
      </View>
      <View className="min-w-0 flex-1" nativeID={`${id}-text`} testID={`${id}-text`}>
        <Text className={`text-[15px] leading-5 text-on-light dark:text-white ${notice.read ? 'font-medium' : 'font-bold'}`} nativeID={`${id}-title`} testID={`${id}-title`}>{notice.title}</Text>
        {notice.body ? <Text className="mt-0.5 text-sm leading-5 text-muted-light dark:text-slate-300" nativeID={`${id}-body`} testID={`${id}-body`}>{notice.body}</Text> : null}
        <Text className="mt-1 text-xs text-muted-light dark:text-slate-400" nativeID={`${id}-time`} testID={`${id}-time`}>{noticeTime(notice.createdAt)}</Text>
      </View>
      <View className={`mt-1.5 h-2.5 w-2.5 rounded-full ${notice.read ? '' : 'bg-accent-deep dark:bg-primary'}`} nativeID={`${id}-dot`} testID={`${id}-dot`} />
    </Pressable>
  );
}

// Los avisos de un rol. Abrir uno lo marca como leído y lleva a su pantalla; si es
// del otro rol, antes cambia.
export function NoticesFeed({ role, unread }) {
  const router = useRouter();
  const activeRole = useAuthStore((state) => state.activeRole);
  const switchRole = useAuthStore((state) => state.switchRole);
  const feed = useNotifications(role);

  const open = (notice) => {
    if (!notice.read) feed.markRead([notice.id]);
    const route = normalizeNotificationRoute(notice.route);
    if (!route) return;
    const needed = roleOfNotice(notice);
    if (needed && needed !== activeRole) switchRole(route);
    else router.push(route);
  };

  if (feed.loading) {
    return <View className="gap-2" nativeID={`${ID}-loading`} testID={`${ID}-loading`}>{[0, 1, 2, 3].map((index) => <SkeletonBlock height={76} key={index} nativeID={`${ID}-loading-${index}`} rounded="rounded-2xl" testID={`${ID}-loading-${index}`} width="100%" />)}</View>;
  }
  if (feed.failed) return <ErrorState idPrefix={`${ID}-error`} message="No pudimos cargar tus avisos." onRetry={feed.refetch} />;
  if (!feed.items.length) {
    return (
      <View className="items-center rounded-2xl border border-line-light bg-surface-light px-5 py-9 dark:border-slate-800 dark:bg-surface" nativeID={`${ID}-empty`} testID={`${ID}-empty`}>
        <Text className="text-base font-bold text-on-light dark:text-white" nativeID={`${ID}-empty-title`} testID={`${ID}-empty-title`}>Estás al día</Text>
        <Text className="mt-1 text-center text-sm text-muted-light dark:text-slate-400" nativeID={`${ID}-empty-text`} testID={`${ID}-empty-text`}>{role === 'trainer' ? 'Acá van a aparecer las solicitudes, los pagos y lo que pase en tus equipos.' : 'Acá van a aparecer los cambios de tu calendario, tus medallas y tus competencias.'}</Text>
      </View>
    );
  }
  return (
    <View className="gap-5" nativeID={ID} testID={ID}>
      {groupNotices(feed.items).map((group, index) => {
        const id = `${ID}-group-${index}`;
        return (
          <View key={group.title} nativeID={id} testID={id}>
            <View className="mb-2 min-h-[36px] flex-row items-center justify-between gap-3 px-1" nativeID={`${id}-head`} testID={`${id}-head`}>
              <Text accessibilityRole="header" className="text-sm font-bold text-muted-light dark:text-slate-400" nativeID={`${id}-title`} testID={`${id}-title`}>{group.title}</Text>
              {index === 0 && unread > 0 ? <Button icon="check-all" idPrefix={`${ID}-read-all`} label="Marcar todo como leído" onPress={feed.markAllRead} size="sm" /> : null}
            </View>
            <View className="overflow-hidden rounded-2xl border border-line-light bg-surface-light dark:border-slate-800 dark:bg-surface" nativeID={`${id}-list`} testID={`${id}-list`}>
              {group.items.map((notice, position) => <NoticeRow first={position === 0} key={notice.id} notice={notice} onOpen={open} />)}
            </View>
          </View>
        );
      })}
      {feed.hasMore ? <Button className="self-center" idPrefix={`${ID}-more`} label="Ver anteriores" loading={feed.loadingMore} onPress={() => feed.loadMore()} /> : null}
    </View>
  );
}
