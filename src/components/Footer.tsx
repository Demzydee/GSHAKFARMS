import { Link, useLocation } from 'react-router-dom';
import { useCategories, useContent } from '../api/queries';
import { topLevel } from '../utils/categories';
import { Logo } from './Logo';
import { SubscribeForm } from './Subscribe';
import { defaultContent } from '../content/defaults';

const InstagramIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
  </svg>
);
const FacebookIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
    <path d="M14 8.5V6.8c0-.8.5-1.3 1.3-1.3H17V2.2h-2.6C11.6 2.2 10.4 4 10.4 6.5v2H8V12h2.4v9.8H14V12h2.7l.5-3.5H14z" />
  </svg>
);

export function Footer() {
  const f = useContent('footer');
  const { pathname } = useLocation();
  // The home page has its own, bigger sign-up band when that section is switched on.
  const homeBand = useContent('home').sections.some((s) => s.kind === 'newsletter' && s.enabled);
  const showSub = !(pathname === '/' && homeBand);
  const { data: categories = [] } = useCategories();
  // Main categories first, then subcategories, so the column always shows both groups.
  // Content saved before these fields existed has no value yet, so fall back to the built-in links.
  const socials = [
    { label: 'Instagram', url: f.instagramUrl ?? defaultContent.footer.instagramUrl, Icon: InstagramIcon },
    { label: 'Facebook', url: f.facebookUrl ?? defaultContent.footer.facebookUrl, Icon: FacebookIcon },
  ].filter((s) => s.url);
  const shop = [...topLevel(categories), ...categories.filter((c) => !topLevel(categories).includes(c))].slice(0, f.shopColumnCount);
  return (
    <footer className="footer">
      <div className="container">
        {showSub && (
          <section className="footer-sub" id="subscribe" aria-labelledby="footer-sub-title">
            <div>
              <h3 id="footer-sub-title">Get slaughtering-day updates</h3>
              <p>Hear first when we slaughter, when fresh harvests land and when deals go live. Subscribe by email or phone number.</p>
            </div>
            <SubscribeForm compact />
          </section>
        )}
        <div className="footer-grid" style={{ ['--footer-cols' as string]: f.columns.length + (shop.length > 0 ? 1 : 0) }}>
          <div>
            <Logo />
            {f.blurb && <p className="muted footer-blurb">{f.blurb}</p>}
            {socials.length > 0 && (
              <div className="footer-social" aria-label="Follow us">
                {socials.map(({ label, url, Icon }) => (
                  <a key={label} href={url} target="_blank" rel="noopener noreferrer" aria-label={`Goldenshak Farms on ${label}`} title={label}>
                    <Icon />
                  </a>
                ))}
              </div>
            )}
          </div>
          {shop.length > 0 && (
            <div>
              <h4>{f.shopColumnTitle}</h4>
              <ul>
                {shop.map((c) => (
                  <li key={c.id}><Link to={`/shop?category=${c.id}`}>{c.name}</Link></li>
                ))}
              </ul>
            </div>
          )}
          {f.columns.map((col, i) => (
            <div key={col.title + i}>
              <h4>{col.title}</h4>
              <ul>
                {col.links.map((l, j) => <li key={l.to + j}><Link to={l.to}>{l.label}</Link></li>)}
              </ul>
            </div>
          ))}
        </div>
        <div className="footer-bottom">
          <span>{f.copyright.replace('{year}', String(new Date().getFullYear()))}</span>
          {f.tagline && <span>{f.tagline}</span>}
        </div>
      </div>
    </footer>
  );
}
