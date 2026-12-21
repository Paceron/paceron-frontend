import { AI_CONVERSATION_KINDS, conversationKind } from '../utils/ai-conversation-kinds.js';

describe('tipos de conversación del asistente', () => {
  test('cada tipo tiene etiqueta e ícono propios, además del color', () => {
    const kinds = Object.values(AI_CONVERSATION_KINDS);
    expect(new Set(kinds.map((k) => k.label)).size).toBe(kinds.length);
    expect(new Set(kinds.map((k) => k.icon)).size).toBe(kinds.length);
    expect(new Set(kinds.map((k) => k.bar)).size).toBe(kinds.length);
    expect(conversationKind('rag').label).toBe('Ayuda de uso');
    expect(conversationKind('sql').label).toBe('Consultas');
    expect(conversationKind('exercises').label).toBe('Ejercicios');
  });

  test('un harness desconocido no rompe: cae en un tipo neutro', () => {
    expect(conversationKind('otro')).toEqual(AI_CONVERSATION_KINDS.unknown);
    expect(conversationKind(undefined)).toEqual(AI_CONVERSATION_KINDS.unknown);
  });
});
