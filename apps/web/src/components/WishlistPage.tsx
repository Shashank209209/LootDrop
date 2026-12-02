import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { WishlistButton } from './WishlistButton.js';
import { getWishlist } from '../lib/api-client.js';
import { SetAlertButton } from './SetAlertButton.js';

import { DisplayPrice } from './DisplayPrice.js';
import { IndiaDealLink, IndiaOfferPrice } from './IndiaOffer.js';
import { useRegionalOffers } from '../hooks/useRegionalOffers.js';

export function WishlistPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawPage = Number(searchParams.get('page') ?? '1');
  const page = Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const pageSize = 20;
  const query = useQuery({
    queryKey: ['wishlist', 'page', page, pageSize],
    queryFn: ({ signal }) => getWishlist(page, pageSize, signal),
    placeholderData: keepPreviousData,
    retry: false,
  });
  const regional = useRegionalOffers(query.data?.data.map((entry) => entry.gameId) ?? []);

  const updatePage = (nextPage: number) => {
    setSearchParams(nextPage <= 1 ? new URLSearchParams() : { page: String(nextPage) });
  };

  return (
    <main className="page-shell">
      <div className="page-inner">
        <header className="topbar">
          <div>
            <p className="eyebrow">LootDrop</p>
            <h1>My wishlist</h1>
          </div>
        </header>

        {query.isPending ? (
          <p role="status" className="request-state">
            Loading your wishlist…
          </p>
        ) : query.isError ? (
          <div className="request-state error-state" role="alert">
            <p>Your wishlist could not be loaded.</p>
            <button type="button" className="primary-button" onClick={() => void query.refetch()}>
              Retry
            </button>
          </div>
        ) : query.data.data.length === 0 ? (
          <div className="request-state empty-state">
            <p>Your wishlist is empty.</p>
            <Link to="/" className="primary-button">
              Browse deals
            </Link>
          </div>
        ) : (
          <>
            <section className="wishlist-list" aria-label="Wishlisted games">
              {query.data.data.map((entry) => {
                const best = regional.data?.get(entry.gameId)?.[0];
                return (
                  <article className="wishlist-entry" key={entry.gameId}>
                    <div className="wishlist-entry-main">
                      <h2>
                        <Link to={`/games/${encodeURIComponent(entry.gameSlug)}`}>
                          {entry.gameTitle}
                        </Link>
                      </h2>
                      {best ? (
                        <div className="wishlist-price">
                          <IndiaOfferPrice offer={best} />
                          <span>{best.store} · India</span>
                        </div>
                      ) : entry.bestListing ? (
                        <div className="wishlist-price">
                          <span>Tracked price ({entry.bestListing.currency})</span>
                          <strong>
                            <DisplayPrice
                              amount={entry.bestListing.currentPrice}
                              original={entry.bestListing.currency}
                            />
                          </strong>
                          {entry.bestListing.regularPrice !== null ? (
                            <span>
                              Regular{' '}
                              <DisplayPrice
                                amount={entry.bestListing.regularPrice}
                                original={entry.bestListing.currency}
                              />
                            </span>
                          ) : null}
                          {entry.bestListing.discountPercent !== null ? (
                            <span>{entry.bestListing.discountPercent}% off</span>
                          ) : null}
                          <span>{entry.bestListing.store.name}</span>
                        </div>
                      ) : (
                        <p>No active store listings.</p>
                      )}
                      <IndiaDealLink offer={best} slug={entry.gameSlug} />
                    </div>
                    <WishlistButton gameId={entry.gameId} gameTitle={entry.gameTitle} />
                    <SetAlertButton
                      compact
                      gameId={entry.gameId}
                      gameSlug={entry.gameSlug}
                      gameTitle={entry.gameTitle}
                    />
                  </article>
                );
              })}
            </section>
            <nav className="pagination-controls" aria-label="Wishlist pages">
              <button
                type="button"
                className="ghost-button"
                onClick={() => updatePage(page - 1)}
                disabled={page <= 1}
              >
                Previous
              </button>
              <span>
                Page {query.data.pagination.page} of {query.data.pagination.totalPages}
              </span>
              <button
                type="button"
                className="ghost-button"
                onClick={() => updatePage(page + 1)}
                disabled={!query.data.pagination.hasNextPage}
              >
                Next
              </button>
            </nav>
          </>
        )}
      </div>
    </main>
  );
}
