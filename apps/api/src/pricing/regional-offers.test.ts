import { describe, expect, it, vi } from 'vitest';
import { createSteamIndiaPricing } from './regional-offers.js';

const sample = { steam_appid: 49520, name: 'Borderlands 2™' };
const regionPrice = { currency: 'INR', final: 29900, initial: 99900 };

describe('Steam India offers', () => {
  it('uses the India storefront, deduplicates checks, and links directly to the exact Steam app', async () => {
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async (input) => {
      const url = new URL(String(input));
      expect(url.hostname).toBe('store.steampowered.com');
      expect(url.searchParams.get('cc')).toBe('in');
      return Response.json({
        '49520': { success: true, data: { ...sample, price_overview: regionPrice } },
      });
    });
    const pricing = createSteamIndiaPricing(fetcher);
    const game = { steamAppId: 49520, title: 'Borderlands 2' };
    const [offers] = await Promise.all([pricing(game), pricing(game)]);
    expect(offers).toMatchObject([
      {
        price: 299,
        regularPrice: 999,
        currency: 'INR',
        url: 'https://store.steampowered.com/app/49520/',
      },
    ]);
    expect(await pricing(game)).toEqual(offers);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(await pricing({ ...game, title: 'Borderlands 2 Deluxe Edition' })).toEqual([]);
  });

  it('returns no offer for a different currency, a missing match, or an upstream failure', async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        Response.json({
          '49520': {
            success: true,
            data: { ...sample, price_overview: { ...regionPrice, currency: 'USD' } },
          },
        }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 429 }));
    const pricing = createSteamIndiaPricing(fetcher);
    expect(await pricing({ steamAppId: null, title: 'Borderlands 2' })).toEqual([]);
    expect(await pricing({ steamAppId: 49520, title: 'Borderlands 2' })).toEqual([]);
    expect(await pricing({ steamAppId: 123, title: 'Other title' })).toEqual([]);
    expect(await pricing({ steamAppId: 456, title: 'Another title' })).toEqual([]);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
});
