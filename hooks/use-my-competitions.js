import { useQuery } from '@tanstack/react-query';
import { listMyCompetitions } from '../services/competitions.js';
import { toCompetitionModel } from '../services/normalizers.js';

// Competencias en las que participa el usuario, de todos sus equipos, en un solo
// pedido. La key empieza con 'competitions' y sigue con 'mine' donde va el equipo:
// las mutaciones de un equipo la invalidan aparte (use-competitions.js).
export const MY_COMPETITIONS_KEY = ['competitions', 'mine'];

export function useMyCompetitions(userId, { status } = {}) {
  const query = useQuery({
    queryKey: [...MY_COMPETITIONS_KEY, String(userId), status],
    queryFn: () => listMyCompetitions(userId, { status }).then((response) => (response.data ?? []).map((dto) => ({ ...toCompetitionModel(dto), teamName: dto.team_name }))),
    enabled: userId != null,
  });

  return {
    competitions: query.data ?? [],
    loading: query.isLoading,
    error: query.error ?? null,
    refetch: query.refetch,
  };
}
