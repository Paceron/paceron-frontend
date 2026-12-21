import api from './api.js';

// Asistente de IA del entrenador. El backend hace de pasamanos al servidor de
// IA (harness RAG) y contesta síncrono: no hay WebSocket ni polling, la
// respuesta llega entera con los pasos de razonamiento (`thinking`) para
// mostrarlos plegados. Sin mocks: sin servidor de IA no hay nada útil que
// simular.

// El servidor de IA corta a los 120 s; el backend espera 150 s.
export const AI_REQUEST_TIMEOUT_MS = 160000;
export const AI_MAX_TEXT_LENGTH = 1000;

// POST /ai/sessions — abre una conversación nueva.
export async function createAiSession() {
  const data = await api.post('/ai/sessions', {});
  return { sessionId: data?.session_id ?? null };
}

// POST /ai/sessions/{id}/messages — status es "answered", "refused" o
// "closed" (la conversación terminó y el próximo mensaje abre otra).
export async function sendAiMessage(sessionId, text) {
  const data = await api.post(`/ai/sessions/${encodeURIComponent(sessionId)}/messages`, { text }, { timeout: AI_REQUEST_TIMEOUT_MS });
  return normalizeAiReply(data);
}

export function normalizeAiReply(data) {
  const thinking = Array.isArray(data?.thinking)
    ? data.thinking.filter((t) => typeof t === 'string' && t.trim()).map((t) => t.trim())
    : [];
  return {
    status: data?.status ?? 'answered',
    text: typeof data?.text === 'string' ? data.text : '',
    thinking,
  };
}

// La conversación ya no sirve (el backend se reinició, o el servidor de IA la
// cerró): hay que abrir otra y reenviar el mensaje.
export function isAiSessionGone(error) {
  const code = error?.data?.code;
  return error?.status === 404 || (error?.status === 409 && code === 'session_closed');
}
