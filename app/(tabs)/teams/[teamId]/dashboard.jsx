import { Redirect, useLocalSearchParams } from 'expo-router';

// Rendimiento vive en una pestaña del equipo. Esta ruta queda para los enlaces
// viejos y lleva ahí. No va en `routes/catalog.js` a propósito
// (__tests__/routes.catalog.test.js lo fija).
export default function TeamDashboard() {
  const { teamId } = useLocalSearchParams();
  return <Redirect href={{ pathname: '/teams/[teamId]', params: { teamId, tab: 'rendimiento' } }} />;
}
