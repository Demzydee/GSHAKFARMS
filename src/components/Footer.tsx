import { Link } from 'react-router-dom';
import { useCategories, useContent } from '../api/queries';
import { topLevel } from '../utils/categories';
import { Logo } from './Logo';

export function Footer() {
  const f = useContent('footer');
  const { data: categories = [] } = useCategories();
  // Main categories first, then subcategories, so the column always shows both groups.
  const shop = [...topLevel(categories), ...categories.filter((c) => !topLevel(categories).includes(c))].slice(0, f.shopColumnCount);
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid" style={{ ['--footer-cols' as string]: f.columns.length + (shop.length > 0 ? 1 : 0) }}>
          <div>
            <Logo />
            {f.blurb && <p className="muted footer-blurb">{f.blurb}</p>}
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
