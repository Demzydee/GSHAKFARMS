import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, ChevronRight, Leaf, Truck, Wallet } from 'lucide-react';
import { getCategories, getProducts } from '../api/catalog';
import { collections } from '../data/catalog';
import { useAsync } from '../hooks';
import { ProductRow, ScrollControls } from '../components/ProductRow';

const slides = [
  { title: 'Fresh from our farm to your kitchen', body: 'Vegetables, fruit, eggs and meat harvested this week and delivered across your city.', cta: 'Shop fresh produce', to: '/shop?category=vegetables', art: '🥬🍅', bg: 'linear-gradient(120deg, var(--color-primary), var(--color-primary-hover))' },
  { title: 'Everything your farm needs', body: 'Seeds, feed, fertilizer and tools from suppliers we trust, at fair prices.', cta: 'Shop farm inputs', to: '/shop?category=seeds', art: '🌱🧑‍🌾', bg: 'linear-gradient(120deg, #5b6b5f, #3c4a40)' },
  { title: 'Buy in bulk and save', body: 'Rice, maize, beans and feed in bigger bags for families, restaurants and farms.', cta: 'See bulk deals', to: '/shop?tag=bulk', art: '🌾🛒', bg: 'linear-gradient(120deg, var(--color-accent), #8f6629)' },
];

function Hero() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % slides.length), 6000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="hero" aria-roledescription="carousel">
      {slides.map((s, n) => (
        <div key={n} className="hero-slide" style={{ background: s.bg, opacity: n === i ? 1 : 0, pointerEvents: n === i ? 'auto' : 'none' }} aria-hidden={n !== i}>
          <div>
            <h1>{s.title}</h1>
            <p>{s.body}</p>
            <Link to={s.to} className="btn btn-lg">{s.cta}</Link>
          </div>
          <div className="hero-art">{s.art}</div>
        </div>
      ))}
      <div className="hero-dots">
        {slides.map((_, n) => (
          <button key={n} className={n === i ? 'on' : ''} onClick={() => setI(n)} aria-label={`Slide ${n + 1}`} />
        ))}
      </div>
    </div>
  );
}

function CategoryStrip() {
  const { data: cats = [] } = useAsync(getCategories, []);
  const ref = useRef<HTMLDivElement>(null);
  return (
    <section className="section">
      <div className="section-head">
        <h2>Shop by Category</h2>
        <div className="row-controls">
          <Link to="/shop" className="link">View all ({cats.length}) <ChevronRight size={16} /></Link>
          <ScrollControls target={ref} />
        </div>
      </div>
      <div className="scroller" ref={ref}>
        {cats.map((c) => (
          <Link key={c.id} to={`/shop?category=${c.id}`} className="cat-card"
            style={{ background: `var(--tint-${c.tint})`, borderColor: `var(--tint-${c.tint}-border)` }}>
            <div className="cat-emoji">{c.emoji}</div>
            <h3>{c.name}</h3>
            <p>{c.blurb}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

const props = [
  { icon: Leaf, title: 'Straight from the farm', body: 'Grown by GSHAK Farms and partner farmers we know by name.' },
  { icon: Wallet, title: 'Quick refunds', body: 'If an item is unavailable, we refund it to your wallet right away.' },
  { icon: CalendarClock, title: 'Scheduled delivery', body: 'Pick the day and time window that suits you.' },
  { icon: Truck, title: 'Bulk & farm orders', body: 'Bigger orders for restaurants, shops and growers.' },
];

const steps = [
  { title: 'Fill your basket', body: 'Browse without an account. Add what you need and sign up only when you pay.' },
  { title: 'Choose a delivery slot', body: 'Morning, midday or evening. Morning deliveries cost less.' },
  { title: 'Receive it fresh', body: 'We pack to order and deliver to your door, home or farm gate.' },
];

export function Home() {
  const { data: all = [] } = useAsync(() => getProducts(), []);
  return (
    <>
      <Hero />
      <CategoryStrip />
      {collections.map((c) => {
        const items = 'tag' in c ? all.filter((p) => p.tags.includes(c.tag)) : all.filter((p) => (c.categories as readonly string[]).includes(p.categoryId));
        const viewAll = 'tag' in c ? `/shop?tag=${c.tag}` : `/shop?category=${c.categories[0]}`;
        return <ProductRow key={c.id} title={c.title} subtitle={c.subtitle} products={items} viewAll={viewAll} />;
      })}
      <section className="section value-props">
        {props.map(({ icon: Icon, title, body }) => (
          <div className="vp" key={title}>
            <div className="vp-icon"><Icon size={20} /></div>
            <div><h3>{title}</h3><p>{body}</p></div>
          </div>
        ))}
      </section>
      <section className="section how">
        <h2>How GSHAK Farms Works</h2>
        <div className="how-steps">
          {steps.map((s, n) => (
            <div className="how-step" key={s.title}>
              <div className="how-num">{n + 1}</div>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
