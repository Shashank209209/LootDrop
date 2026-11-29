import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider.js';
import { NotificationBell } from './NotificationBell.js';
import { CurrencySelector } from './CurrencyProvider.js';

export function AccountMenu() {
  const { state, logOut, logoutError } = useAuth();
  const { pathname } = useLocation();
  if (state.status !== 'authenticated') return null;

  return (
    <nav className="account-menu" aria-label="Account">
      <NavLink end to="/">
        Catalog
      </NavLink>
      <NavLink to="/wishlist">Wishlist</NavLink>
      <NavLink to="/alerts">Alerts</NavLink>
      <CurrencySelector />
      <NotificationBell key={pathname} />
      <button type="button" className="ghost-button" onClick={() => void logOut()}>
        Log out
      </button>
      {logoutError ? (
        <span role="alert" className="wishlist-error">
          {logoutError}
        </span>
      ) : null}
    </nav>
  );
}
