import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { useAuthStore } from '../../store/auth-store.js';
import { isWeb } from '../../utils/platform.js';
import { useIsNarrowWeb } from '../../hooks/use-is-narrow-web.js';
import { AI_CONVERSATIONS_KEY, useAiConversations } from '../../hooks/use-ai-conversations.js';
import { AssistantConversationList } from './assistant-conversation-list.jsx';
import { goBackOr } from '../../utils/go-back.js';
import { RequireAuth } from '../guards/require-auth.jsx';
import { ScreenBackButton } from '../shared/screen-back-button.jsx';
import { IconButton } from '../shared/icon-button.jsx';
import {
  AI_MAX_TEXT_LENGTH,
  createAiSession,
  getAiConversation,
  isAiSessionGone,
  sendAiMessage,
} from '../../services/ai-assistant.js';

const SUGGESTIONS = [
  '¿Cómo creo un plan de entrenamiento?',
  '¿Cómo invito corredores a mi equipo?',
  '¿Cómo tomo asistencia con QR?',
];

let nextId = 0;
const newId = () => `m${(nextId += 1)}`;

// Razonamiento del modelo, plegado por default (como DeepSeek/ChatGPT): una
// línea "Razonamiento · N pasos" que se despliega con los pasos en itálica.
function ThinkingBlock({ id, steps }) {
  const colors = useThemeColors();
  const [open, setOpen] = useState(false);
  if (!steps.length) return null;
  return (
    <View className="mb-1.5" nativeID={`${id}-thinking`} testID={`${id}-thinking`}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        className="flex-row items-center gap-1 self-start rounded-full px-2 py-1 active:opacity-70"
        nativeID={`${id}-thinking-toggle`}
        onPress={() => setOpen((v) => !v)}
        testID={`${id}-thinking-toggle`}
      >
        <MaterialCommunityIcons color={colors.onSurfaceVariant} name="lightbulb-on-outline" size={14} />
        <Text className="text-xs font-medium text-slate-500 dark:text-slate-400" nativeID={`${id}-thinking-label`} testID={`${id}-thinking-label`}>
          {`Razonamiento · ${steps.length} ${steps.length === 1 ? 'paso' : 'pasos'}`}
        </Text>
        <MaterialCommunityIcons color={colors.onSurfaceVariant} name={open ? 'chevron-up' : 'chevron-down'} size={14} />
      </Pressable>
      {open && (
        <View className="ml-2 mt-1 gap-2 border-l-2 border-slate-200 pl-3 dark:border-slate-700" nativeID={`${id}-thinking-steps`} testID={`${id}-thinking-steps`}>
          {steps.map((step, i) => (
            <Text
              className="text-xs italic leading-5 text-slate-500 dark:text-slate-400"
              key={`${id}-step-${i}`}
              nativeID={`${id}-thinking-step-${i}`}
              selectable
              testID={`${id}-thinking-step-${i}`}
            >
              {step}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
}

function MessageRow({ message }) {
  const id = `assistant-chat-${message.id}`;
  if (message.role === 'user') {
    return (
      <View className="max-w-[85%] self-end rounded-2xl rounded-br-md bg-primary px-4 py-2.5" nativeID={id} testID={id}>
        <Text className="text-sm leading-5 text-[#111518]" nativeID={`${id}-text`} selectable testID={`${id}-text`}>{message.text}</Text>
      </View>
    );
  }
  if (message.role === 'error') {
    return (
      <View className="self-stretch rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 dark:border-rose-900 dark:bg-rose-950/40" nativeID={id} testID={id}>
        <Text className="text-sm text-rose-700 dark:text-rose-300" nativeID={`${id}-text`} testID={`${id}-text`}>{message.text}</Text>
      </View>
    );
  }
  if (message.role === 'notice') {
    return (
      <Text className="self-center py-1 text-xs text-slate-500 dark:text-slate-400" nativeID={id} testID={id}>{message.text}</Text>
    );
  }
  return (
    <View className="max-w-[90%] self-start" nativeID={id} testID={id}>
      <ThinkingBlock id={id} steps={message.thinking ?? []} />
      <View className="rounded-2xl rounded-bl-md border border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-slate-700 dark:bg-slate-900" nativeID={`${id}-bubble`} testID={`${id}-bubble`}>
        <Text className="text-sm leading-5 text-slate-900 dark:text-slate-100" nativeID={`${id}-text`} selectable testID={`${id}-text`}>{message.text}</Text>
      </View>
    </View>
  );
}

function EmptyState({ onPick }) {
  const colors = useThemeColors();
  return (
    <View className="flex-1 items-center justify-center gap-3 px-6 py-10" nativeID="assistant-chat-empty" testID="assistant-chat-empty">
      <MaterialCommunityIcons color={colors.primary} name="robot-happy-outline" size={40} />
      <Text className="text-center text-base font-semibold text-slate-900 dark:text-white" nativeID="assistant-chat-empty-title" testID="assistant-chat-empty-title">
        ¿En qué te ayudo?
      </Text>
      <Text className="text-center text-sm text-slate-500 dark:text-slate-400" nativeID="assistant-chat-empty-subtitle" testID="assistant-chat-empty-subtitle">
        Preguntame cómo usar Paceron: planes, equipos, asistencia, pagos y más.
      </Text>
      <View className="mt-2 w-full max-w-md gap-2" nativeID="assistant-chat-suggestions" testID="assistant-chat-suggestions">
        {SUGGESTIONS.map((s, i) => (
          <Pressable
            className="rounded-xl border border-slate-200 px-4 py-2.5 active:opacity-70 dark:border-slate-700"
            key={s}
            nativeID={`assistant-chat-suggestion-${i}`}
            onPress={() => onPick(s)}
            testID={`assistant-chat-suggestion-${i}`}
          >
            <Text className="text-sm text-slate-700 dark:text-slate-200" nativeID={`assistant-chat-suggestion-${i}-label`} testID={`assistant-chat-suggestion-${i}-label`}>{s}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function AssistantChat() {
  const router = useRouter();
  const colors = useThemeColors();
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [currentId, setCurrentId] = useState(null);
  const [showList, setShowList] = useState(false);
  const sessionRef = useRef(null);
  // Dónde corre el modelo ("gpu" o "cpu"): decide cuánto esperar cada respuesta.
  const deviceRef = useRef('gpu');
  const scrollRef = useRef(null);
  const queryClient = useQueryClient();
  const narrow = useIsNarrowWeb();
  // En web ancha el listado va al costado del chat; en angosto y en nativo,
  // en lugar del chat, detrás del botón de historial.
  const sideBySide = isWeb && !narrow;
  const conversations = useAiConversations();

  useEffect(() => {
    const t = setTimeout(() => scrollRef.current?.scrollToEnd?.({ animated: true }), 50);
    return () => clearTimeout(t);
  }, [messages, sending]);

  const add = (message) => setMessages((prev) => [...prev, { id: newId(), ...message }]);

  const openSession = async () => {
    const { sessionId, device } = await createAiSession();
    sessionRef.current = sessionId;
    deviceRef.current = device;
    setCurrentId(sessionId);
    return sessionId;
  };

  const ask = async (text) => {
    if (!sessionRef.current) await openSession();
    try {
      return await sendAiMessage(sessionRef.current, text, deviceRef.current);
    } catch (error) {
      if (!isAiSessionGone(error)) throw error;
      // La conversación se perdió del lado del servidor: se abre otra y se
      // reenvía el mismo mensaje una sola vez.
      await openSession();
      return await sendAiMessage(sessionRef.current, text, deviceRef.current);
    }
  };

  const send = async (raw) => {
    const text = (raw ?? draft).trim();
    if (!text || sending) return;
    setDraft('');
    add({ role: 'user', text });
    setSending(true);
    try {
      const reply = await ask(text);
      add({ role: 'assistant', text: reply.text, thinking: reply.thinking });
      if (reply.status === 'closed') {
        sessionRef.current = null;
        add({ role: 'notice', text: 'La conversación terminó. Si escribís de nuevo, empieza una nueva.' });
      }
    } catch (error) {
      add({ role: 'error', text: error?.message || 'No pude responder. Probá de nuevo.' });
    } finally {
      setSending(false);
      queryClient.invalidateQueries({ queryKey: AI_CONVERSATIONS_KEY });
    }
  };

  const reset = () => {
    sessionRef.current = null;
    setCurrentId(null);
    setMessages([]);
    setDraft('');
    setShowList(false);
  };

  // Reabre una conversación del listado: trae sus mensajes del servidor de IA
  // (vía backend) y sigue en esa misma sesión.
  const openConversation = async (conversation) => {
    if (sending || loadingConversation) return;
    setShowList(false);
    if (conversation.sessionId === currentId) return;
    setLoadingConversation(true);
    setDraft('');
    try {
      const conv = await getAiConversation(conversation.sessionId);
      const loaded = conv.messages.map((m) => ({ id: newId(), ...m }));
      const closed = conv.status === 'closed';
      sessionRef.current = closed ? null : conv.sessionId;
      deviceRef.current = conv.device;
      setCurrentId(conv.sessionId);
      setMessages(closed
        ? [...loaded, { id: newId(), role: 'notice', text: 'Esta conversación terminó. Si escribís, empieza una nueva.' }]
        : loaded);
    } catch (error) {
      sessionRef.current = null;
      setCurrentId(null);
      setMessages([{
        id: newId(),
        role: 'error',
        text: isAiSessionGone(error)
          ? 'Esa conversación ya no está en el servidor de IA. Escribí para empezar una nueva.'
          : error?.message || 'No pude abrir la conversación. Probá de nuevo.',
      }]);
    } finally {
      setLoadingConversation(false);
    }
  };

  const list = (
    <AssistantConversationList onNew={reset} onSelect={openConversation} query={conversations} selectedId={currentId} />
  );

  const onKeyPress = (e) => {
    // En web, Enter manda y Shift+Enter hace salto de línea.
    if (isWeb && e.nativeEvent.key === 'Enter' && !e.nativeEvent.shiftKey) {
      e.preventDefault?.();
      send();
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-paper dark:bg-ink"
      nativeID="assistant-chat-screen"
      testID="assistant-chat-screen"
    >
      <View className={`w-full flex-1 self-center px-3 pb-3 pt-2 ${sideBySide ? 'max-w-6xl' : isWeb ? 'max-w-3xl' : ''}`} nativeID="assistant-chat-column" testID="assistant-chat-column">
        <View className="flex-row items-center gap-2 py-2" nativeID="assistant-chat-header" testID="assistant-chat-header">
          <ScreenBackButton idPrefix="assistant-chat-back" onPress={() => goBackOr(router)} />
          <View className="flex-1 flex-row items-center gap-2" nativeID="assistant-chat-title-row" testID="assistant-chat-title-row">
            <MaterialCommunityIcons color={colors.primary} name="robot-outline" size={22} />
            <Text className="text-lg font-bold text-slate-900 dark:text-white" nativeID="assistant-chat-title" testID="assistant-chat-title">Asistente Paceron</Text>
          </View>
          {!sideBySide && (
            <IconButton
              icon={showList ? 'message-text-outline' : 'history'}
              iconSize={20}
              idPrefix="assistant-chat-history"
              label={showList ? 'Volver al chat' : 'Conversaciones'}
              onPress={() => setShowList((v) => !v)}
            />
          )}
          <IconButton
            disabled={sending || messages.length === 0}
            icon="message-plus-outline"
            iconSize={20}
            idPrefix="assistant-chat-new"
            label="Nueva conversación"
            onPress={reset}
          />
        </View>

        <View className="flex-1 flex-row gap-3" nativeID="assistant-chat-body" testID="assistant-chat-body">
          {sideBySide && (
            <View className="w-72 overflow-hidden rounded-2xl bg-white dark:bg-surface" nativeID="assistant-chat-sidebar" testID="assistant-chat-sidebar">
              {list}
            </View>
          )}
          {!sideBySide && showList ? (
            <View className="flex-1 overflow-hidden rounded-2xl bg-white dark:bg-surface" nativeID="assistant-chat-list-card" testID="assistant-chat-list-card">
              {list}
            </View>
          ) : (
            <View className="flex-1 overflow-hidden rounded-2xl bg-white dark:bg-surface" nativeID="assistant-chat-card" testID="assistant-chat-card">
              {loadingConversation ? (
                <View className="flex-1 items-center justify-center" nativeID="assistant-chat-loading" testID="assistant-chat-loading">
                  <ActivityIndicator color={colors.primary} />
                </View>
              ) : messages.length === 0 && !sending ? (
                <EmptyState onPick={(s) => send(s)} />
              ) : (
                <ScrollView
                  contentContainerStyle={{ gap: 12, padding: 16 }}
                  nativeID="assistant-chat-messages"
                  ref={scrollRef}
                  testID="assistant-chat-messages"
                >
                  {messages.map((m) => <MessageRow key={m.id} message={m} />)}
                  {sending && (
                    <View className="flex-row items-center gap-2 self-start px-2 py-1" nativeID="assistant-chat-pending" testID="assistant-chat-pending">
                      <ActivityIndicator color={colors.primary} size="small" />
                      <Text className="text-sm text-slate-500 dark:text-slate-400" nativeID="assistant-chat-pending-label" testID="assistant-chat-pending-label">Pensando…</Text>
                    </View>
                  )}
                </ScrollView>
              )}

              <View className="flex-row items-end gap-2 border-t border-slate-200 p-3 dark:border-slate-700" nativeID="assistant-chat-composer" testID="assistant-chat-composer">
                <TextInput
                  accessibilityLabel="Mensaje para el asistente"
                  className="max-h-32 min-h-[40px] flex-1 rounded-xl bg-slate-100 px-3 py-2.5 text-sm text-slate-900 dark:bg-slate-800 dark:text-white"
                  editable={!sending && !loadingConversation}
                  maxLength={AI_MAX_TEXT_LENGTH}
                  multiline
                  nativeID="assistant-chat-input"
                  onChangeText={setDraft}
                  onKeyPress={onKeyPress}
                  placeholder="Escribí tu pregunta…"
                  placeholderTextColor={colors.onSurfaceVariant}
                  testID="assistant-chat-input"
                  value={draft}
                />
                <IconButton
                  disabled={sending || !draft.trim()}
                  icon="send"
                  iconSize={18}
                  idPrefix="assistant-chat-send"
                  label="Enviar"
                  loading={sending}
                  onPress={() => send()}
                  size={40}
                  variant="primary"
                />
              </View>
            </View>
          )}
        </View>
        <Text className="mt-2 text-center text-[11px] text-slate-400 dark:text-slate-500" nativeID="assistant-chat-disclaimer" testID="assistant-chat-disclaimer">
          El asistente puede equivocarse. Respuestas basadas en la guía de uso de Paceron.
        </Text>
      </View>
    </KeyboardAvoidingView>
  );
}

function TrainerOnly({ children }) {
  const activeRole = useAuthStore((s) => s.activeRole);
  if (activeRole !== 'trainer') {
    return (
      <View className="flex-1 items-center justify-center bg-paper px-6 dark:bg-ink" nativeID="assistant-chat-trainer-only" testID="assistant-chat-trainer-only">
        <Text className="text-center text-sm text-slate-600 dark:text-slate-300" nativeID="assistant-chat-trainer-only-text" testID="assistant-chat-trainer-only-text">
          El asistente está disponible en el perfil de entrenador.
        </Text>
      </View>
    );
  }
  return children;
}

export function AssistantChatScreen() {
  return (
    <RequireAuth>
      <TrainerOnly>
        <AssistantChat />
      </TrainerOnly>
    </RequireAuth>
  );
}
