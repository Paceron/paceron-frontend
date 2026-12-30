import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { RequireAuth } from '../../components/guards/require-auth.jsx';
import { RequirePlatformAdmin } from '../../components/guards/require-platform-admin.jsx';
import { PageReveal } from '../../components/shared/page-reveal.jsx';
import { TabBar } from '../../components/shared/tab-bar.jsx';
import { SectionCard } from '../../components/forms/section-card.jsx';
import { AdminUsersTab } from '../../components/admin/admin-users-tab.jsx';
import { AccessPermissionsTab } from '../../components/admin/access-permissions-tab.jsx';
import { PlansPricingTab } from '../../components/admin/plans-pricing-tab.jsx';
import { AdminOverviewTab } from '../../components/admin/admin-overview-tab.jsx';
import { OperationsTab } from '../../components/admin/operations-tab.jsx';
import { GlobalFinanceTab } from '../../components/admin/global-finance-tab.jsx';
import { useAdminPanelTabStore } from '../../store/admin-panel-tab-store.js';
import { useAuthStore } from '../../store/auth-store.js';

// Los 8 tabs del panel (overview + 7 submódulos). Mismo molde que TABS de
// team-detail-screen.jsx: array plano {id,label,icon}, sin gating por
// capacidad acá -- a diferencia de esa pantalla, acá TODOS los tabs son
// visibles para cualquiera que ya pasó el guard de RequirePlatformAdmin más
// abajo (no hay sub-roles dentro de admin todavía).
const ADMIN_TABS = [
  { id: 'overview', label: 'Panel', icon: 'view-dashboard-outline' },
  { id: 'users', label: 'Usuarios', icon: 'account-group-outline' },
  { id: 'access', label: 'Accesos y permisos', icon: 'shield-key-outline' },
  { id: 'plans', label: 'Planes y precios', icon: 'tag-outline' },
  { id: 'operations', label: 'Supervisión', icon: 'monitor-eye' },
  { id: 'tos', label: 'Términos y Condiciones', icon: 'file-document-edit-outline' },
  { id: 'support', label: 'Soporte', icon: 'lifebuoy' },
  { id: 'finance', label: 'Finanzas', icon: 'finance' },
];

// Placeholder de un submódulo todavía no construido (fases 2-8 del plan,
// docs/superpowers/plans/2026-12-19-system-admin-module.md). Reemplazar
// cada uno por el contenido real en su propia PR, sin tocar el esqueleto
// de navegación de este archivo.
function ComingSoonTab({ idPrefix, label }) {
  return (
    <SectionCard icon="information-outline" scope={idPrefix} title={label}>
      <Text className="text-sm text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-coming-soon-text`} testID={`${idPrefix}-coming-soon-text`}>
        Próximamente.
      </Text>
    </SectionCard>
  );
}

function AdminPanelBody() {
  const activeTab = useAdminPanelTabStore((s) => s.activeTab);
  const setActiveTab = useAdminPanelTabStore((s) => s.setActiveTab);
  const [visitedTabs, setVisitedTabs] = useState(() => new Set([activeTab]));

  useEffect(() => {
    setVisitedTabs((prev) => (prev.has(activeTab) ? prev : new Set(prev).add(activeTab)));
  }, [activeTab]);

  const handleExit = () => {
    useAuthStore.getState().exitAdminMode();
  };

  return (
    <PageReveal idPrefix="admin-screen-page-reveal">
      <ScrollView className="flex-1 bg-paper dark:bg-ink" contentContainerClassName="p-4 gap-4" nativeID="admin-screen-scroll" testID="admin-screen-scroll">
        <View className="flex-row items-center justify-between" nativeID="admin-screen-header" testID="admin-screen-header">
          <View className="flex-row items-center gap-2" nativeID="admin-screen-header-title-group" testID="admin-screen-header-title-group">
            <MaterialCommunityIcons color="#4f46e5" name="shield-crown-outline" size={22} />
            <Text className="text-xl font-bold text-on-light dark:text-white" nativeID="admin-screen-title" testID="admin-screen-title">Administración</Text>
          </View>
          <Pressable
            className="rounded-lg px-3 py-1.5 hover:bg-surface-light-3 dark:hover:bg-slate-800"
            nativeID="admin-screen-exit-button"
            onPress={handleExit}
            testID="admin-screen-exit-button"
          >
            <Text className="text-sm font-semibold text-muted-light dark:text-slate-400" nativeID="admin-screen-exit-button-label" testID="admin-screen-exit-button-label">
              Salir
            </Text>
          </Pressable>
        </View>

        <TabBar active={activeTab} onChange={setActiveTab} scope="admin-screen-tab-bar" tabs={ADMIN_TABS} />

        {visitedTabs.has('overview') && (
          <View nativeID="admin-screen-tab-overview" style={{ display: activeTab === 'overview' ? 'flex' : 'none' }} testID="admin-screen-tab-overview">
            <AdminOverviewTab />
          </View>
        )}
        {visitedTabs.has('users') && (
          <View nativeID="admin-screen-tab-users" style={{ display: activeTab === 'users' ? 'flex' : 'none' }} testID="admin-screen-tab-users">
            <AdminUsersTab />
          </View>
        )}
        {visitedTabs.has('access') && (
          <View nativeID="admin-screen-tab-access" style={{ display: activeTab === 'access' ? 'flex' : 'none' }} testID="admin-screen-tab-access">
            <AccessPermissionsTab />
          </View>
        )}
        {visitedTabs.has('plans') && (
          <View nativeID="admin-screen-tab-plans" style={{ display: activeTab === 'plans' ? 'flex' : 'none' }} testID="admin-screen-tab-plans">
            <PlansPricingTab />
          </View>
        )}
        {visitedTabs.has('operations') && (
          <View nativeID="admin-screen-tab-operations" style={{ display: activeTab === 'operations' ? 'flex' : 'none' }} testID="admin-screen-tab-operations">
            <OperationsTab />
          </View>
        )}
        {visitedTabs.has('tos') && (
          <View nativeID="admin-screen-tab-tos" style={{ display: activeTab === 'tos' ? 'flex' : 'none' }} testID="admin-screen-tab-tos">
            <ComingSoonTab idPrefix="admin-screen-tos" label="Versionado de Términos y Condiciones" />
          </View>
        )}
        {visitedTabs.has('support') && (
          <View nativeID="admin-screen-tab-support" style={{ display: activeTab === 'support' ? 'flex' : 'none' }} testID="admin-screen-tab-support">
            <ComingSoonTab idPrefix="admin-screen-support" label="Gestión de soporte al usuario" />
          </View>
        )}
        {visitedTabs.has('finance') && (
          <View nativeID="admin-screen-tab-finance" style={{ display: activeTab === 'finance' ? 'flex' : 'none' }} testID="admin-screen-tab-finance">
            <GlobalFinanceTab />
          </View>
        )}
      </ScrollView>
    </PageReveal>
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
