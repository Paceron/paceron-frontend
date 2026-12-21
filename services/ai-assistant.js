import api from './api.js';

// Asistente de IA del entrenador. El backend hace de pasamanos al servidor de
// IA (harness RAG) y contesta síncrono: no hay WebSocket ni polling, la
// respuesta llega entera con los pasos de razonamiento (`thinking`) para
// mostrarlos plegados. Sin mocks: sin servidor de IA no hay nada útil que
// simular.

// Cuánto se espera cada respuesta según dónde corre el modelo (`device`, que
// manda el backend al abrir o reabrir una conversación). En GPU el servidor de
// IA corta a los 120 s y el backend a los 150 s; en CPU (llama.cpp) un turno
// tarda minutos: 600 s y 660 s.
const AI_TIMEOUT_MS = { gpu: 160000, cpu: 680000 };

export function aiTimeoutMs(device) {
  return device === 'cpu' ? AI_TIMEOUT_MS.cpu : AI_TIMEOUT_MS.gpu;
}

const deviceOf = (data) => (data?.device === 'cpu' ? 'cpu' : 'gpu');
export const AI_MAX_TEXT_LENGTH = 1000;

// POST /ai/sessions — abre una conversación nueva. `device` ("gpu" o "cpu")
// es dónde corre el modelo: decide cuánto esperar cada respuesta.
export async function createAiSession() {
  const data = await api.post('/ai/sessions', {});
  return { sessionId: data?.session_id ?? null, device: deviceOf(data) };
}

// POST /ai/sessions/{id}/messages — status es "answered", "refused" o
// "closed" (la conversación terminó y el próximo mensaje abre otra).
export async function sendAiMessage(sessionId, text, device) {
  const data = await api.post(`/ai/sessions/${encodeURIComponent(sessionId)}/messages`, { text }, { timeout: aiTimeoutMs(device) });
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

const UNTITLED = 'Conversación sin título';

// GET /ai/conversations — las conversaciones del usuario, más recientes
// primero. `harness` es el tipo (rag, sql, exercises): ver
// utils/ai-conversation-kinds.js.
export async function listAiConversations() {
  const data = await api.get('/ai/conversations');
  const rows = Array.isArray(data?.conversations) ? data.conversations : [];
  return rows.map((c) => ({
    sessionId: c.session_id,
    harness: c.harness ?? 'rag',
    title: c.title?.trim() || UNTITLED,
    status: c.status ?? 'open',
    messageCount: c.message_count ?? 0,
    updatedAt: c.updated_at ?? null,
  }));
}

// GET /ai/sessions/{id} — una conversación con sus mensajes, para reabrirla.
// Cada respuesta trae el razonamiento de su turno.
export async function getAiConversation(sessionId) {
  const data = await api.get(`/ai/sessions/${encodeURIComponent(sessionId)}`, { timeout: 30000 });
  const messages = Array.isArray(data?.messages) ? data.messages : [];
  return {
    sessionId: data?.session_id ?? sessionId,
    harness: data?.harness ?? 'rag',
    status: data?.status ?? 'open',
    device: deviceOf(data),
    messages: messages.map((m) => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      text: typeof m.text === 'string' ? m.text : '',
      thinking: normalizeAiReply(m).thinking,
    })),
  };
}
