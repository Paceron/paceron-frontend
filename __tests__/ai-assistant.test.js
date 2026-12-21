import {
  aiTimeoutMs,
  createAiSession,
  getAiConversation,
  isAiSessionGone,
  listAiConversations,
  normalizeAiReply,
  sendAiMessage,
} from '../services/ai-assistant.js';

jest.mock('../store/auth-store.js', () => ({
  useAuthStore: { getState: () => ({ token: null, refreshToken: null }) },
}));
jest.mock('../config/env.js', () => ({ USE_MOCKS: false, API_BASE_URL: 'https://api.test/api/v1' }));

const mockPost = jest.fn();
const mockGet = jest.fn();
jest.mock('../services/api.js', () => ({
  __esModule: true,
  default: { post: (...a) => mockPost(...a), get: (...a) => mockGet(...a) },
}));

describe('ai-assistant service', () => {
  beforeEach(() => {
    mockPost.mockReset();
    mockGet.mockReset();
  });

  test('listAiConversations normaliza el listado', async () => {
    mockGet.mockResolvedValue({
      conversations: [
        { session_id: 's1', harness: 'sql', title: '¿cuántos corredores?', status: 'open', message_count: 2, updated_at: '2026-12-21T03:00:00Z' },
        { session_id: 's2', harness: 'rag', title: '', status: 'closed', message_count: 1, updated_at: '2026-12-20T03:00:00Z' },
      ],
    });
    const list = await listAiConversations();
    expect(mockGet).toHaveBeenCalledWith('/ai/conversations');
    expect(list).toEqual([
      { sessionId: 's1', harness: 'sql', title: '¿cuántos corredores?', status: 'open', messageCount: 2, updatedAt: '2026-12-21T03:00:00Z' },
      { sessionId: 's2', harness: 'rag', title: 'Conversación sin título', status: 'closed', messageCount: 1, updatedAt: '2026-12-20T03:00:00Z' },
    ]);
  });

  test('listAiConversations tolera una respuesta vacía', async () => {
    mockGet.mockResolvedValue(null);
    await expect(listAiConversations()).resolves.toEqual([]);
  });

  test('getAiConversation trae los mensajes con su razonamiento', async () => {
    mockGet.mockResolvedValue({
      session_id: 's1', harness: 'rag', status: 'open', device: 'cpu',
      messages: [{ role: 'user', text: 'hola' }, { role: 'assistant', text: 'Hola', thinking: [' saludo ', ''] }],
    });
    const conv = await getAiConversation('s 1');
    expect(mockGet).toHaveBeenCalledWith('/ai/sessions/s%201', { timeout: 30000 });
    expect(conv).toEqual({
      sessionId: 's1',
      harness: 'rag',
      status: 'open',
      device: 'cpu',
      messages: [{ role: 'user', text: 'hola', thinking: [] }, { role: 'assistant', text: 'Hola', thinking: ['saludo'] }],
    });
  });

  test('createAiSession devuelve el id y dónde corre el modelo', async () => {
    mockPost.mockResolvedValue({ session_id: 's1', device: 'cpu' });
    await expect(createAiSession()).resolves.toEqual({ sessionId: 's1', device: 'cpu' });
    expect(mockPost).toHaveBeenCalledWith('/ai/sessions', {});
  });

  test('createAiSession sin device asume GPU', async () => {
    mockPost.mockResolvedValue({ session_id: 's1' });
    await expect(createAiSession()).resolves.toEqual({ sessionId: 's1', device: 'gpu' });
  });

  test('aiTimeoutMs: 160 s en GPU y 680 s en CPU', () => {
    expect(aiTimeoutMs('gpu')).toBe(160000);
    expect(aiTimeoutMs('cpu')).toBe(680000);
    expect(aiTimeoutMs(undefined)).toBe(160000);
    expect(aiTimeoutMs('otra')).toBe(160000);
  });

  test('sendAiMessage espera según el dispositivo y normaliza la respuesta', async () => {
    mockPost.mockResolvedValue({ status: 'answered', text: 'Así se crea un plan', thinking: [' busco planes ', '', null] });
    const reply = await sendAiMessage('a/b', '¿cómo creo un plan?', 'cpu');
    expect(mockPost).toHaveBeenCalledWith('/ai/sessions/a%2Fb/messages', { text: '¿cómo creo un plan?' }, { timeout: 680000 });
    expect(reply).toEqual({ status: 'answered', text: 'Así se crea un plan', thinking: ['busco planes'] });

    await sendAiMessage('s1', 'hola');
    expect(mockPost).toHaveBeenLastCalledWith('/ai/sessions/s1/messages', { text: 'hola' }, { timeout: 160000 });
  });

  test('normalizeAiReply tolera respuestas incompletas', () => {
    expect(normalizeAiReply(null)).toEqual({ status: 'answered', text: '', thinking: [] });
    expect(normalizeAiReply({ status: 'closed', text: 'Chau', thinking: 'x' })).toEqual({ status: 'closed', text: 'Chau', thinking: [] });
  });

  test('isAiSessionGone reconoce sesiones perdidas o cerradas', () => {
    expect(isAiSessionGone({ status: 404 })).toBe(true);
    expect(isAiSessionGone({ status: 409, data: { code: 'session_closed' } })).toBe(true);
    expect(isAiSessionGone({ status: 409, data: { code: 'turn_in_progress' } })).toBe(false);
    expect(isAiSessionGone({ status: 503 })).toBe(false);
    expect(isAiSessionGone(undefined)).toBe(false);
  });
});
