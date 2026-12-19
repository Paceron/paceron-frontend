import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { enrollTotp, verifyTotp, getTotpStatus } from '../services/totp.js';

const totpStatusKey = (userId) => ['totp-status', userId];

// Si el usuario ya tiene el segundo factor activo -- lo consulta Mi Perfil
// (para decidir alta vs. "ya activado") y el punto de entrada al modo admin
// (para decidir si interpone la pantalla de verificación). `enabled` permite
// a los shells (web/mobile) no disparar esta consulta para quien no tiene
// rol admin -- no hay nada que gatear si nunca va a ver el botón de entrada.
export function useTotpStatus(userId, enabled = true) {
  const query = useQuery({
    queryKey: totpStatusKey(userId),
    queryFn: () => getTotpStatus(userId),
    enabled: Boolean(userId) && enabled,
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
