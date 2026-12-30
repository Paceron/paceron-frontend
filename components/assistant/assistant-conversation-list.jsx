import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { formatRelativeTime } from '../../utils/relative-time.js';
import { conversationKind } from '../../utils/ai-conversation-kinds.js';

const LEGEND = ['rag', 'sql', 'exercises'];

function KindBadge({ harness, idPrefix }) {
  const colors = useThemeColors();
  const kind = conversationKind(harness);
  return (
    <View className={`flex-row items-center gap-1 rounded-full px-2 py-0.5 ${kind.badge}`} nativeID={`${idPrefix}-badge`} testID={`${idPrefix}-badge`}>
      <View className={`h-2 w-2 rounded-full ${kind.bar}`} nativeID={`${idPrefix}-badge-dot`} testID={`${idPrefix}-badge-dot`} />
      <MaterialCommunityIcons color={colors.onSurfaceVariant} name={kind.icon} size={12} />
      <Text className={`text-[11px] font-semibold ${kind.text}`} nativeID={`${idPrefix}-badge-label`} testID={`${idPrefix}-badge-label`}>{kind.label}</Text>
    </View>
  );
}

function ConversationRow({ conversation, selected, onPress }) {
  const id = `assistant-conversation-${conversation.sessionId}`;
  const kind = conversationKind(conversation.harness);
  const questions = conversation.messageCount === 1 ? '1 pregunta' : `${conversation.messageCount} preguntas`;
  return (
    <Pressable
      accessibilityLabel={`${kind.label}: ${conversation.title}`}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      className={`flex-row overflow-hidden rounded-xl ${selected ? 'bg-slate-100 dark:bg-slate-800' : 'active:bg-slate-50 dark:active:bg-slate-800/60'}`}
      nativeID={id}
      onPress={onPress}
      testID={id}
    >
      <View className={`w-1 ${kind.bar}`} nativeID={`${id}-bar`} testID={`${id}-bar`} />
      <View className="min-w-0 flex-1 gap-1 px-3 py-2" nativeID={`${id}-body`} testID={`${id}-body`}>
        <Text className="text-sm font-medium text-slate-900 dark:text-white" numberOfLines={2} nativeID={`${id}-title`} testID={`${id}-title`}>
          {conversation.title}
        </Text>
        <View className="flex-row flex-wrap items-center gap-x-2 gap-y-1" nativeID={`${id}-meta`} testID={`${id}-meta`}>
          <KindBadge harness={conversation.harness} idPrefix={id} />
          <Text className="text-[11px] text-slate-500 dark:text-slate-400" nativeID={`${id}-when`} testID={`${id}-when`}>
            {conversation.updatedAt ? `${formatRelativeTime(conversation.updatedAt)} · ${questions}` : questions}
            {conversation.status === 'closed' ? ' · terminada' : ''}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

// Listado de conversaciones con el asistente. Cada fila lleva el color de su
// tipo (barra a la izquierda) y además la etiqueta y el ícono, para que el
// tipo no dependa solo del color.
export function AssistantConversationList({ query, selectedId, onSelect, onNew }) {
  const colors = useThemeColors();
  const conversations = query.data ?? [];
  return (
    <View className="flex-1" nativeID="assistant-conversations" testID="assistant-conversations">
      <View className="gap-2 border-b border-slate-200 p-3 dark:border-slate-700" nativeID="assistant-conversations-header" testID="assistant-conversations-header">
        <View className="flex-row items-center justify-between" nativeID="assistant-conversations-title-row" testID="assistant-conversations-title-row">
          <Text className="text-sm font-bold text-slate-900 dark:text-white" nativeID="assistant-conversations-title" testID="assistant-conversations-title">Conversaciones</Text>
          <Pressable
            accessibilityRole="button"
            className="flex-row items-center gap-1 rounded-full bg-primary px-3 py-1"
            nativeID="assistant-conversations-new"
            onPress={onNew}
            testID="assistant-conversations-new"
          >
            <MaterialCommunityIcons color="#0b1220" name="plus" size={14} />
            <Text className="text-xs font-semibold text-ink" nativeID="assistant-conversations-new-label" testID="assistant-conversations-new-label">Nueva</Text>
          </Pressable>
        </View>
        <View className="flex-row flex-wrap gap-1" nativeID="assistant-conversations-legend" testID="assistant-conversations-legend">
          {LEGEND.map((h) => <KindBadge harness={h} idPrefix={`assistant-conversations-legend-${h}`} key={h} />)}
        </View>
      </View>

      {query.isLoading ? (
        <View className="items-center p-6" nativeID="assistant-conversations-loading" testID="assistant-conversations-loading">
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : query.isError ? (
        <View className="gap-2 p-4" nativeID="assistant-conversations-error" testID="assistant-conversations-error">
          <Text className="text-sm text-slate-600 dark:text-slate-300" nativeID="assistant-conversations-error-text" testID="assistant-conversations-error-text">No pude cargar tus conversaciones.</Text>
          <Pressable accessibilityRole="button" nativeID="assistant-conversations-retry" onPress={() => query.refetch()} testID="assistant-conversations-retry">
            <Text className="text-sm font-semibold text-primary" nativeID="assistant-conversations-retry-label" testID="assistant-conversations-retry-label">Reintentar</Text>
          </Pressable>
        </View>
      ) : conversations.length === 0 ? (
        <Text className="p-4 text-sm text-slate-500 dark:text-slate-400" nativeID="assistant-conversations-empty" testID="assistant-conversations-empty">
          Todavía no tenés conversaciones. Las que empieces van a aparecer acá.
        </Text>
      ) : (
        <ScrollView contentContainerStyle={{ gap: 4, padding: 8 }} nativeID="assistant-conversations-scroll" testID="assistant-conversations-scroll">
          {conversations.map((c) => (
            <ConversationRow conversation={c} key={c.sessionId} onPress={() => onSelect(c)} selected={c.sessionId === selectedId} />
          ))}
        </ScrollView>
      )}
    </View>
  );
}
