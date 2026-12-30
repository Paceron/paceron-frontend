import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AccessPermissionsTab } from '../../components/admin/access-permissions-tab.jsx';
import { ADMIN_SECTIONS, AdminNav } from '../../components/admin/admin-nav.jsx';
import { AdminOverviewTab } from '../../components/admin/admin-overview-tab.jsx';
import { AdminUsersTab } from '../../components/admin/admin-users-tab.jsx';
import { GlobalFinanceTab } from '../../components/admin/global-finance-tab.jsx';
import { OperationsTab } from '../../components/admin/operations-tab.jsx';
import { PlansPricingTab } from '../../components/admin/plans-pricing-tab.jsx';
import { RequireAuth } from '../../components/guards/require-auth.jsx';
import { RequirePlatformAdmin } from '../../components/guards/require-platform-admin.jsx';
import { Button } from '../../components/shared/button.jsx';
import { PageReveal } from '../../components/shared/page-reveal.jsx';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { useAdminPanelTabStore } from '../../store/admin-panel-tab-store.js';
import { useAuthStore } from '../../store/auth-store.js';

// Secciones con contenido. Las que faltan (soporte y términos, fases 7 y 8 de
// docs/superpowers/plans/2026-12-19-system-admin-module.md) muestran un aviso.
const CONTENT = {
  access: AccessPermissionsTab,
  finance: GlobalFinanceTab,
  operations: OperationsTab,
  overview: AdminOverviewTab,
  plans: PlansPricingTab,
  users: AdminUsersTab,
};

function ComingSoon() {
  return <Text className="text-sm text-muted-light dark:text-slate-400" nativeID="admin-screen-coming-soon" testID="admin-screen-coming-soon">Esta sección todavía no está disponible.</Text>;
}

function AdminPanelBody() {
  const wide = useContentIsWide();
  const activeTab = useAdminPanelTabStore((s) => s.activeTab);
  const setActiveTab = useAdminPanelTabStore((s) => s.setActiveTab);
  // Una sección visitada queda montada: conserva sus filtros y su página.
  const [visited, setVisited] = useState(() => new Set([activeTab]));

  useEffect(() => {
    setVisited((prev) => (prev.has(activeTab) ? prev : new Set(prev).add(activeTab)));
  }, [activeTab]);

  return (
    <View className="flex-1 bg-paper dark:bg-ink" nativeID="admin-screen" testID="admin-screen">
      <View className="min-h-[44px] flex-row items-center gap-2 bg-admin px-4" nativeID="admin-screen-mode-bar" testID="admin-screen-mode-bar">
        <MaterialCommunityIcons color="#ffffff" name="shield-crown-outline" size={18} />
        <Text className="flex-1 text-[13px] font-bold text-white" nativeID="admin-screen-mode-label" testID="admin-screen-mode-label">Modo administración</Text>
        <Button idPrefix="admin-screen-exit-button" label="Salir" level="onHero" onPress={() => useAuthStore.getState().exitAdminMode()} size="sm" />
      </View>
      <PageReveal idPrefix="admin-screen-page-reveal">
        <ScrollView className="flex-1" contentContainerClassName="px-4 py-5" nativeID="admin-screen-scroll" testID="admin-screen-scroll">
          <View className={`w-full max-w-[1280px] self-center ${wide ? 'flex-row items-start gap-6' : 'gap-5'}`} nativeID="admin-screen-body" testID="admin-screen-body">
            <AdminNav active={activeTab} onChange={setActiveTab} />
            <View className={wide ? 'min-w-0 flex-1' : ''} nativeID="admin-screen-content" testID="admin-screen-content">
              {ADMIN_SECTIONS.filter(({ id }) => visited.has(id)).map(({ id, label }) => {
                const Content = CONTENT[id] ?? ComingSoon;
                return (
                  <View key={id} nativeID={`admin-screen-tab-${id}`} style={{ display: activeTab === id ? 'flex' : 'none' }} testID={`admin-screen-tab-${id}`}>
                    <Text accessibilityRole="header" className="mb-4 text-2xl text-on-light dark:text-white" nativeID={`admin-screen-title-${id}`} style={{ fontFamily: 'Orbitron_700Bold' }} testID={`admin-screen-title-${id}`}>{label}</Text>
                    <Content />
                  </View>
                );
              })}
            </View>
          </View>
        </ScrollView>
      </PageReveal>
    </View>
  );
}

export default function AdminScreen() {
  return (
    <RequireAuth>
      <RequirePlatformAdmin>
        <AdminPanelBody />
      </RequirePlatformAdmin>
    </RequireAuth>
  );
}
