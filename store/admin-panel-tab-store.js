import { create } from 'zustand';

// Mismo molde que team-detail-tab-store.js: recuerda la sub-sección activa
// del panel de administración mientras se navega DENTRO de /admin, sin
// persist (salir del modo admin y volver a entrar arranca en 'overview',
// no reanuda la última pestaña de la sesión anterior).
export const useAdminPanelTabStore = create((set) => ({
  activeTab: 'overview',
  setActiveTab: (activeTab) => set({ activeTab }),
}));
