import { regionalOfferRequestSchema, type RegionalOffer } from '@lootdrop/contracts';
import type { PrismaClient } from '@prisma/client';
import { Router } from 'express';
import { sendApiError } from '../http/api-error.js';
import { createSteamIndiaPricing } from './regional-offers.js';

export function createRegionalOffersRouter(
  database: Pick<PrismaClient, 'game'>,
  getOffers: (game: {
    title: string;
    steamAppId: number | null;
  }) => Promise<RegionalOffer[]> = createSteamIndiaPricing(),
) {
  const router = Router();
  router.post('/games/regional-offers', async (request, response, next) => {
    const input = regionalOfferRequestSchema.safeParse(request.body);
    if (!input.success) {
      sendApiError(response, 400, 'INVALID_REQUEST', 'Provide up to 20 tracked game IDs');
      return;
    }
    try {
      const games = await database.game.findMany({
        where: { id: { in: [...new Set(input.data.gameIds)] } },
        select: { id: true, title: true, steamAppId: true },
      });
      const results = await Promise.all(
        games.map(async (game) => ({
          gameId: game.id,
          offers: (await getOffers(game)).sort(
            (left, right) => left.price - right.price || left.store.localeCompare(right.store),
          ),
        })),
      );
      response.json({ country: 'IN', games: results });
    } catch (error) {
      next(error);
    }
  });
  return router;
}
