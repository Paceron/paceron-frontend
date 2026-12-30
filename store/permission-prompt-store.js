import { create } from 'zustand';

// Explica para qué es un permiso antes de que el sistema lo pida. `ask` abre la
// ventana y resuelve true si la persona quiere seguir. El sistema deja preguntar
// una o dos veces: gastarlas sin explicar deja el permiso bloqueado.
export const usePermissionPromptStore = create((set, get) => ({
  kind: null,
  blocked: false,
  resolve: null,
  ask: (kind, { blocked = false } = {}) => new Promise((resolve) => {
    get().resolve?.(false);
    set({ blocked, kind, resolve });
  }),
  answer: (accepted) => {
    const { resolve } = get();
    set({ kind: null, resolve: null });
    resolve?.(accepted);
  },
}));
