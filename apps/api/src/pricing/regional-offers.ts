import type { RegionalOffer } from '@lootdrop/contracts';
import { z } from 'zod';

const steamAppSchema = z.object({
  steam_appid: z.number().int().positive(),
  name: z.string().min(1),
  is_free: z.boolean().optional(),
  price_overview: z
    .object({
      currency: z.literal('INR'),
      final: z.number().int().nonnegative(),
      initial: z.number().int().nonnegative(),
    })
    .optional(),
});
const steamResultSchema = z.object({ success: z.literal(true), data: steamAppSchema });

type Quote = { app: z.infer<typeof steamAppSchema>; checkedAt: string };
type Game = { steamAppId: number | null; title: string };

function editionTitle(title: string): string {
  return (
    title
      .replace(/[®™©]/gu, '')
      .normalize('NFKC')
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu)
      ?.join(' ') ?? ''
  );
}

export function createSteamIndiaPricing(fetcher: typeof fetch = fetch) {
  const cache = new Map<number, { quote: Quote | null; expiresAt: number }>();
  const inflight = new Map<number, Promise<Quote | null>>();
  const lanes = Array.from({ length: 4 }, () => Promise.resolve());
  let nextLane = 0;
  let requestTimes: number[] = [];
  let retryAt = 0;

  async function load(appId: number): Promise<Quote | null> {
    const now = Date.now();
    requestTimes = requestTimes.filter((time) => time > now - 60_000);
    if (now < retryAt || requestTimes.length >= 20) return null;
    requestTimes.push(now);
    const url = new URL('https://store.steampowered.com/api/appdetails');
    url.search = new URLSearchParams({ appids: String(appId), cc: 'in', l: 'english' }).toString();
    let quote: Quote | null = null;
    try {
      const response = await fetcher(url, { signal: AbortSignal.timeout(2500), redirect: 'error' });
      if (response.status === 429) retryAt = Date.now() + 5 * 60_000;
      if (response.ok) {
        const body = z.record(z.unknown()).safeParse(await response.json());
        const result = steamResultSchema.safeParse(body.success ? body.data[String(appId)] : null);
        const app = result.success ? result.data.data : undefined;
        if (app?.steam_appid === appId) quote = { app, checkedAt: new Date().toISOString() };
      }
    } catch {
      // Unavailable quotes are displayed without a purchase link.
    }

    cache.delete(appId);
    cache.set(appId, { quote, expiresAt: Date.now() + (quote ? 300_000 : 60_000) });
    if (cache.size > 256) {
      const oldest = cache.keys().next();
      if (!oldest.done) cache.delete(oldest.value);
    }
    return quote;
  }

  async function fetchQuote(appId: number): Promise<Quote | null> {
    const cached = cache.get(appId);
    if (cached && cached.expiresAt > Date.now()) return cached.quote;
    const existing = inflight.get(appId);
    if (existing) return existing;
    if (inflight.size >= 40) return null;
    const lane = nextLane;
    nextLane = (nextLane + 1) % lanes.length;
    const task = lanes[lane]!.then(() => load(appId)).finally(() => inflight.delete(appId));
    inflight.set(appId, task);
    lanes[lane] = task.then(() => undefined);
    return task;
  }

  return async (game: Game): Promise<RegionalOffer[]> => {
    if (!game.steamAppId) return [];
    const quote = await fetchQuote(game.steamAppId);
    if (!quote || editionTitle(quote.app.name) !== editionTitle(game.title)) return [];
    const price = quote.app.price_overview;
    if (!price && !quote.app.is_free) return [];
    return [
      {
        store: 'Steam',
        price: (price?.final ?? 0) / 100,
        regularPrice: (price?.initial ?? 0) / 100,
        currency: 'INR',
        url: `https://store.steampowered.com/app/${game.steamAppId}/`,
        checkedAt: quote.checkedAt,
      },
    ];
  };
}
