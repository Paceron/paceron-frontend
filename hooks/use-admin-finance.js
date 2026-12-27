import { useQuery } from '@tanstack/react-query';
import { getGlobalFinanceSummary } from '../services/admin-finance.js';
import { toGlobalFinanceSummaryModel } from '../services/normalizers.js';

// `until` (YYYY-MM) corre la ventana hacia atrás; sin él termina en el mes
// actual. Va en la query key, mismo criterio que useReceivedPaymentsSummary
// (hooks/use-payment-history.js): cada ventana se cachea aparte, y la de "hoy"
// (tiles) no se pisa al mover el gráfico.
export function useGlobalFinanceSummary({ enabled = true, months = 6, until } = {}) {
  const query = useQuery({
    queryKey: ['admin-finance-summary', months, until ?? 'current'],
    queryFn: () => getGlobalFinanceSummary({ months, until }).then(toGlobalFinanceSummaryModel),
    enabled,
  });

  return {
    summary: query.data ?? null,
    loading: query.isLoading,
    failed: query.isError,
    refetch: query.refetch,
  };
}
