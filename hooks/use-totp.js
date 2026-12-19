import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { enrollTotp, verifyTotp, getTotpStatus } from '../services/totp.js';

const totpStatusKey = (userId) => ['totp-status', userId];

// Si el usuario ya tiene el segundo factor activo -- lo consulta Mi Perfil
// (para decidir estado/"Reconfigurar") y el gate de entrada al modo admin
// (admin-totp-gate-modal.jsx, para decidir si pide alta obligatoria o solo
// verificación). Ambos consumidores ya están gateados por hasPlatformAdminRole
// en su propio render condicional -- no hace falta un flag acá.
export function useTotpStatus(userId) {
  const query = useQuery({
    queryKey: totpStatusKey(userId),
    queryFn: () => getTotpStatus(userId),
    enabled: Boolean(userId),
  });

  return {
    active: query.data?.active ?? false,
    loading: query.isLoading,
    error: query.error ?? null,
  };
}

export function useEnrollTotp(userId) {
  return useMutation({
    mutationFn: () => enrollTotp(userId),
  });
}

export function useVerifyTotp(userId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (code) => verifyTotp(userId, code),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: totpStatusKey(userId) });
    },
  });
}
