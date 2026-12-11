import { useRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Product } from '../types';
import { ProductCard } from './ProductCard';

export function ScrollControls({ target }: { target: React.RefObject<HTMLDivElement | null> }) {
  const by = (dx: number) => target.current?.scrollBy({ left: dx, behavior: 'smooth' });
  return (
    <>
      <button className="icon-btn" aria-label="Scroll left" onClick={() => by(-640)}><ChevronLeft size={18} /></button>
      <button className="icon-btn" aria-label="Scroll right" onClick={() => by(640)}><ChevronRight size={18} /></button>
    </>
  );
}

interface Props {
  title: string;
  subtitle?: string;
  products: Product[];
  viewAll: string;
  isNew?: boolean;
  /** Optional card shown before the products (e.g. a promo). */
  lead?: ReactNode;
}

export function ProductRow({ title, subtitle, products, viewAll, isNew, lead }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  if (!products.length) return null;
  return (
    <section className="section">
      <div className="section-head">
        <div>
          <h2>{title} {isNew && <span className="pill-new">New</span>}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <div className="row-controls">
          <Link to={viewAll} className="link">View all <ChevronRight size={16} /></Link>
          <ScrollControls target={ref} />
        </div>
      </div>
      <div className="scroller product-row" ref={ref}>
        {lead}
        {products.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
    </section>
  );
}
