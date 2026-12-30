import { useQuery } from '@tanstack/react-query';
import { listAiConversations } from '../services/ai-assistant.js';

export const AI_CONVERSATIONS_KEY = ['ai-conversations'];

// Historial de conversaciones con el asistente (estado de servidor: TanStack
// Query). La pantalla lo invalida después de cada turno, así la conversación
// en curso sube al tope del listado.
export function useAiConversations({ enabled = true } = {}) {
  return useQuery({
    queryKey: AI_CONVERSATIONS_KEY,
    queryFn: listAiConversations,
    enabled,
    staleTime: 30000,
  });
}
