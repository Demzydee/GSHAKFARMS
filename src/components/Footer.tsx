import { Link } from 'react-router-dom';
import { categories } from '../data/catalog';
import { Logo } from './Logo';

export function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Logo />
            <p className="muted" style={{ marginTop: 12, fontSize: 'var(--fs-sm)', maxWidth: 280 }}>
              Fresh farm produce for your home and reliable inputs for your farm, delivered to your door.
            </p>
          </div>
          <div>
            <h4>Shop</h4>
            <ul>
              {categories.slice(0, 6).map((c) => (
                <li key={c.id}><Link to={`/shop?category=${c.id}`}>{c.name}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h4>Company</h4>
            <ul>
              <li><Link to="/about">About Us</Link></li>
              <li><Link to="/contact">Contact Us</Link></li>
              <li><Link to="/faq">FAQ</Link></li>
            </ul>
          </div>
          <div>
            <h4>Policies</h4>
            <ul>
              <li><Link to="/policies/returns">Returns & Refunds</Link></li>
              <li><Link to="/policies/delivery">Delivery</Link></li>
              <li><Link to="/policies/privacy">Privacy</Link></li>
              <li><Link to="/policies/terms">Terms & Conditions</Link></li>
            </ul>
          </div>
          <div>
            <h4>Follow us</h4>
            <ul>
              <li><a href="#" onClick={(e) => e.preventDefault()}>Facebook</a></li>
              <li><a href="#" onClick={(e) => e.preventDefault()}>Instagram</a></li>
              <li><a href="#" onClick={(e) => e.preventDefault()}>X (Twitter)</a></li>
              <li><a href="#" onClick={(e) => e.preventDefault()}>WhatsApp</a></li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Goldenshak Farms. All rights reserved.</span>
          <span>Made in Nigeria 🇳🇬</span>
        </div>
      </div>
    </footer>
  );
}
