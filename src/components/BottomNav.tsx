import { NavLink } from 'react-router-dom';
import { House, LayoutGrid, ShoppingBasket, User } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

/** Mobile-only bottom tab bar (thumb-reachable navigation). */
export function BottomNav() {
  const { count, setDrawerOpen } = useCart();
  const { user } = useAuth();
  return (
    <nav className="bottom-nav" aria-label="Mobile navigation">
      <NavLink to="/" end><House size={22} />Home</NavLink>
      <NavLink to="/shop"><LayoutGrid size={22} />Shop</NavLink>
      <button onClick={() => setDrawerOpen(true)}>
        <span className="bn-icon"><ShoppingBasket size={22} />{count > 0 && <span className="cart-count">{count}</span>}</span>
        Cart
      </button>
      <NavLink to={user ? '/account' : '/login'}><User size={22} />{user ? 'Account' : 'Log in'}</NavLink>
    </nav>
  );
}
