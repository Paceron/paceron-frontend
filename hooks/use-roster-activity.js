import { useMemo } from 'react';
import { useDashboardLeaderboard } from './use-dashboard-leaderboard.js';
import { DASHBOARD_MAX_PAGE_SIZE } from '../services/dashboard.js';

const DAYS = 30;
const pad2 = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

// Actividad de cada corredor en los últimos 30 días, para la lista del equipo.
// Sale del ranking que el dueño ya puede consultar; a un corredor el backend le
// responde 403, así que solo se pide con `enabled`. Quien no registró series no
// viene en la respuesta: en la lista queda "Sin datos", no en cero.
export function useRosterActivity(teamId, { enabled = true } = {}) {
  const range = useMemo(() => {
    const to = new Date();
    const from = new Date(to.getFullYear(), to.getMonth(), to.getDate() - (DAYS - 1));
    return { from: iso(from), to: iso(to) };
  }, []);
  const { items, loading, failed } = useDashboardLeaderboard({ teamId, ...range, enabled, order: 'desc', pageSize: DASHBOARD_MAX_PAGE_SIZE, sort: 'compliance_rate' });

  const byUserId = useMemo(() => new Map(items.map((item) => [String(item.athlete_user_id), {
    sessions: item.sessions ?? null,
    distanceKm: item.total_distance_m == null ? null : item.total_distance_m / 1000,
    compliance: item.compliance_rate ?? null,
  }])), [items]);
  return { byUserId, failed, loading };
}
