import type { RegionalOffer } from '@lootdrop/contracts';
import { Link } from 'react-router-dom';
import { formatCurrency } from '../lib/currency.js';

export function IndiaDealLink({
  offer,
  slug,
  returnTo,
}: {
  offer?: RegionalOffer | undefined;
  slug: string;
  returnTo?: string;
}) {
  if (offer) {
    return (
      <a href={offer.url} target="_blank" rel="noopener noreferrer">
        View deal
      </a>
    );
  }
  return (
    <Link to={`/games/${encodeURIComponent(slug)}`} state={{ returnTo }}>
      Compare India prices
    </Link>
  );
}

export function IndiaOfferPrice({ offer }: { offer: RegionalOffer }) {
  return <strong>{formatCurrency(offer.price, 'INR')}</strong>;
}
