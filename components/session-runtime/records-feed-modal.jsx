import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Button } from '../shared/button.jsx';
import { IconButton } from '../shared/icon-button.jsx';
import { ListRow } from '../shared/list-row.jsx';
import { SafeAreaView } from 'react-native-safe-area-context';
import { isWeb } from '../../utils/platform.js';
import { SearchablePickerField } from '../forms/searchable-picker-field.jsx';
import { colorForUserId } from '../../utils/participant-color.js';
import { ParticipantAvatar } from './participant-avatar.jsx';

// Feed de registros (completado/salteado por serie), filtrable por corredor
// -- compartido entre la pantalla en vivo del entrenador
// (trainer-session-live-screen.jsx) y el resumen post-sesión
// (trainer-session-review-screen.jsx). El dato (`feed`) viene armado por el
// caller (en vivo vía WS + bootstrap, post-sesión vía
// use-trainer-session-summary.js) -- este componente es puramente de
// presentación + filtro.
export function RecordsFeedModal({ visible, onClose, feed, feedOptions, feedFilterAthleteId, onChangeFeedFilter, idPrefix = 'records-feed-modal' }) {
  // Fondo y panel son hermanos para que la lista se pueda desplazar en Android
  // (ver CLAUDE.md, "Modales").
  return (
    <Modal animationType="fade" nativeID={idPrefix} onRequestClose={onClose} testID={idPrefix} transparent visible={visible}>
      <View className={`flex-1 ${isWeb ? 'items-center justify-center px-4' : ''}`} nativeID={`${idPrefix}-layer`} testID={`${idPrefix}-layer`}>
        <Pressable accessibilityLabel="Cerrar" className="absolute inset-0 bg-black/50" nativeID={`${idPrefix}-backdrop`} onPress={onClose} testID={`${idPrefix}-backdrop`} />
        <View className={isWeb ? 'h-[85%] w-full max-w-2xl rounded-2xl border border-line-light bg-surface-light p-5 dark:border-slate-700 dark:bg-surface' : 'absolute bottom-0 right-0 top-0 w-full max-w-lg bg-surface-light dark:bg-surface'} nativeID={`${idPrefix}-card`} testID={`${idPrefix}-card`}>
          <SafeAreaView className={isWeb ? 'flex-1 gap-3' : 'flex-1 gap-3 p-4'} edges={['top', 'bottom']} nativeID={`${idPrefix}-card-safe-area`} testID={`${idPrefix}-card-safe-area`}>
            <View className="flex-row items-center justify-between" nativeID={`${idPrefix}-header`} testID={`${idPrefix}-header`}>
              <Text accessibilityRole="header" className="text-lg font-bold text-on-light dark:text-white" nativeID={`${idPrefix}-title`} testID={`${idPrefix}-title`}>Registros: {feed.length}</Text>
              <IconButton icon="close" idPrefix={`${idPrefix}-close-button`} label="Cerrar" onPress={onClose} size={44} variant="ghost" />
            </View>
            <View className="flex-row items-end gap-2" nativeID={`${idPrefix}-filter-row`} testID={`${idPrefix}-filter-row`}>
              <SearchablePickerField className="mb-0 flex-1" idPrefix={`${idPrefix}-filter`} label="Corredor" onChange={onChangeFeedFilter} options={feedOptions} placeholder="Todos" value={feedFilterAthleteId} />
              {feedFilterAthleteId != null ? <Button accessibilityLabel="Quitar filtro" icon="close" idPrefix={`${idPrefix}-filter-clear`} onPress={() => onChangeFeedFilter(null)} size="lg" /> : null}
            </View>
            <ScrollView className="flex-1" nativeID={`${idPrefix}-list`} testID={`${idPrefix}-list`}>
              {feed.map((event, index) => {
                const id = `${idPrefix}-item-${event.id}`;
                return (
                  <ListRow
                    detail={`${event.exerciseName}, serie ${event.setNumber}: ${event.status === 'skipped' ? 'salteada' : 'completada'}`}
                    first={index === 0}
                    idPrefix={id}
                    key={event.id}
                    leading={<ParticipantAvatar color={colorForUserId(event.athleteUserId)} idPrefix={`${id}-avatar`} name={event.athleteName} photoUrl={event.athletePhotoUrl} size={32} />}
                    title={event.athleteName}
                  />
                );
              })}
              {feed.length === 0 ? <Text className="p-4 text-center text-sm text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-empty`} testID={`${idPrefix}-empty`}>Todavía no hay series registradas.</Text> : null}
            </ScrollView>
          </SafeAreaView>
        </View>
      </View>
    </Modal>
  );
}
