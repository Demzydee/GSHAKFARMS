import { CatalogIcon } from '../ui/icons';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ChevronDown, LayoutGrid, LogOut, MapPin, Package, Search, ShoppingBasket, User } from 'lucide-react';
import * as Popover from '@radix-ui/react-popover';
import { useCategories, useContent } from '../api/queries';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { Logo } from './Logo';
import { childrenOf, topLevel } from '../utils/categories';
import * as m from 'motion/react-m';

export function Header() {
  const { count, setDrawerOpen } = useCart();
  const { user, logout } = useAuth();
  const [accountOpen, setAccountOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const { data: categories = [] } = useCategories();
  const { cities } = useContent('settings');
  const { links, searchPlaceholder } = useContent('header');
  const [city, setCity] = useState(() => localStorage.getItem('gshak.city') ?? cities[0] ?? '');
  const [megaOpen, setMegaOpen] = useState(false);
  // A menu link is active when the current page matches it exactly (path and query).
  const here = location.pathname + location.search;
  const isActive = (to: string) => here === to || (to === location.pathname && !location.search && !to.includes('?'));
  const megaRef = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMegaOpen(false);
  }, [location]);
  useEffect(() => {
    if (!megaOpen) return;
    const close = (e: MouseEvent) => !megaRef.current?.contains(e.target as Node) && setMegaOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [megaOpen]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    navigate(q.trim() ? `/shop?q=${encodeURIComponent(q.trim())}` : '/shop');
  };

  return (
    <header className={`header ${scrolled ? 'scrolled' : ''}`}>
      <div className="container header-main">
        <Logo />
        <form className="searchbar" onSubmit={submit} role="search">
          <label className="location">
            <MapPin size={16} />
            <span className="sr-only">Delivery city</span>
            <select
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                localStorage.setItem('gshak.city', e.target.value);
              }}
            >
              {(cities.includes(city) || !city ? cities : [city, ...cities]).map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={searchPlaceholder} aria-label="Search products" />
          <button className="search-btn" aria-label="Search"><Search size={18} /></button>
        </form>
        <div className="header-actions">
          <button className="hdr-item cart-btn" onClick={() => setDrawerOpen(true)} aria-label={`Cart, ${count} items`}>
            <ShoppingBasket size={24} strokeWidth={1.75} />
            <span className="hdr-label">Cart</span>
            {count > 0 && (
              <m.span key={count} className="cart-count" initial={{ scale: 1.6 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 15 }}>
                {count}
              </m.span>
            )}
          </button>
          {user ? (
            <Popover.Root open={accountOpen} onOpenChange={setAccountOpen}>
              <Popover.Trigger className="hdr-item account-btn" aria-label={`Account menu for ${user.name}`}>
                <User size={24} strokeWidth={1.75} />
                <span className="hdr-label">Hi, {user.name.split(' ')[0]} <ChevronDown size={12} aria-hidden /></span>
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Content className="options-pop account-menu" align="end" sideOffset={8} collisionPadding={12}>
                  <p className="account-menu-who"><strong>{user.name}</strong><span>{user.email}</span></p>
                  <Popover.Close asChild><Link to="/account"><User size={16} /> Your account</Link></Popover.Close>
                  <Popover.Close asChild><Link to="/account#orders"><Package size={16} /> Your orders</Link></Popover.Close>
                  <Popover.Close asChild>
                    <button type="button" className="account-menu-logout" onClick={() => logout().then(() => toast.success('You’re logged out'))}><LogOut size={16} /> Log out</button>
                  </Popover.Close>
                </Popover.Content>
              </Popover.Portal>
            </Popover.Root>
          ) : (
            <>
              <Link to="/register" className="btn btn-primary">Register</Link>
              <Link to="/login" className="btn btn-outline">Login</Link>
              <Link to="/login" className="icon-btn mobile-only" aria-label="Log in"><User size={18} /></Link>
            </>
          )}
        </div>
      </div>
      <nav className="container navbar" aria-label="Main navigation" ref={megaRef}>
        <button className="nav-item" onClick={() => setMegaOpen((o) => !o)} aria-expanded={megaOpen}>
          <LayoutGrid size={18} /> Categories <ChevronDown size={14} />
        </button>
        {links.map((l) => (
          <Link key={l.label + l.to} to={l.to} className={isActive(l.to) ? 'active' : ''}>
            {l.icon && <CatalogIcon name={l.icon} size={18} />} {l.label} {l.badge && <span className="pill-new">{l.badge}</span>}
          </Link>
        ))}
        {megaOpen && (
          <div className="mega">
            {topLevel(categories).map((t) => (
              <div key={t.id} className="mega-group">
                <Link to={`/shop?category=${t.id}`} className="mega-top">
                  <CatalogIcon name={t.icon} size={18} className="menu-icon" /> {t.name}
                </Link>
                {childrenOf(categories, t.id).map((c) => (
                  <Link key={c.id} to={`/shop?category=${c.id}`}>
                    <CatalogIcon name={c.icon} size={18} className="menu-icon" /> {c.name}
                  </Link>
                ))}
              </div>
            ))}
          </div>
        )}
      </nav>
    </header>
  );
}
