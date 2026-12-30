// Tipos de conversación con el asistente de IA, uno por harness del servidor
// de IA. El color identifica el tipo en el listado, pero nunca solo: cada uno
// lleva además su ícono y su etiqueta.
export const AI_CONVERSATION_KINDS = {
  rag: {
    label: 'Ayuda de uso',
    icon: 'book-open-variant',
    bar: 'bg-sky-500',
    badge: 'bg-sky-100 dark:bg-sky-950',
    text: 'text-sky-800 dark:text-sky-200',
  },
  sql: {
    label: 'Consultas',
    icon: 'database-search-outline',
    bar: 'bg-violet-500',
    badge: 'bg-violet-100 dark:bg-violet-950',
    text: 'text-violet-800 dark:text-violet-200',
  },
  exercises: {
    label: 'Ejercicios',
    icon: 'run-fast',
    bar: 'bg-amber-500',
    badge: 'bg-amber-100 dark:bg-amber-950',
    text: 'text-amber-800 dark:text-amber-200',
  },
  unknown: {
    label: 'Otro',
    icon: 'chat-outline',
    bar: 'bg-slate-400',
    badge: 'bg-slate-100 dark:bg-slate-800',
    text: 'text-slate-700 dark:text-slate-200',
  },
};

export function conversationKind(harness) {
  return AI_CONVERSATION_KINDS[harness] ?? AI_CONVERSATION_KINDS.unknown;
}
