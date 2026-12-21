import {
  AI_REQUEST_TIMEOUT_MS,
  createAiSession,
  isAiSessionGone,
  normalizeAiReply,
  sendAiMessage,
} from '../services/ai-assistant.js';

jest.mock('../store/auth-store.js', () => ({
  useAuthStore: { getState: () => ({ token: null, refreshToken: null }) },
}));
jest.mock('../config/env.js', () => ({ USE_MOCKS: false, API_BASE_URL: 'https://api.test/api/v1' }));

const mockPost = jest.fn();
jest.mock('../services/api.js', () => ({ __esModule: true, default: { post: (...a) => mockPost(...a) } }));

describe('ai-assistant service', () => {
  beforeEach(() => mockPost.mockReset());

  test('createAiSession devuelve el id de la sesión', async () => {
    mockPost.mockResolvedValue({ session_id: 's1' });
    await expect(createAiSession()).resolves.toEqual({ sessionId: 's1' });
    expect(mockPost).toHaveBeenCalledWith('/ai/sessions', {});
  });

  test('sendAiMessage usa un timeout largo y normaliza la respuesta', async () => {
    mockPost.mockResolvedValue({ status: 'answered', text: 'Así se crea un plan', thinking: [' busco planes ', '', null] });
    const reply = await sendAiMessage('a/b', '¿cómo creo un plan?');
    expect(mockPost).toHaveBeenCalledWith('/ai/sessions/a%2Fb/messages', { text: '¿cómo creo un plan?' }, { timeout: AI_REQUEST_TIMEOUT_MS });
    expect(reply).toEqual({ status: 'answered', text: 'Así se crea un plan', thinking: ['busco planes'] });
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
