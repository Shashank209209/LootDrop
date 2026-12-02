import { useQuery } from '@tanstack/react-query';
import { getRegionalOffers } from '../lib/api-client.js';

export function useRegionalOffers(gameIds: string[]) {
  const ids = [...new Set(gameIds)].sort();
  return useQuery({
    queryKey: ['regional-offers', 'IN', ids],
    queryFn: async ({ signal }) => {
      const games = [];
      for (let start = 0; start < ids.length; start += 20) {
        const result = await getRegionalOffers(ids.slice(start, start + 20), signal);
        games.push(...result.games);
      }
      return new Map(games.map(({ gameId, offers }) => [gameId, offers]));
    },
    enabled: ids.length > 0,
    staleTime: 60_000,
    retry: false,
  });
}
