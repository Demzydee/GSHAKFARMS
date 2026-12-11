import { useCallback, useEffect, useRef, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarClock, ChevronLeft, ChevronRight, Leaf, Truck, Wallet } from 'lucide-react';
import { useCategories, useProducts } from '../api/queries';
import { collections } from '../data/catalog';
import { ProductRow, ScrollControls } from '../components/ProductRow';
import { CardSkeleton } from '../components/Skeleton';
import { Reveal } from '../components/Reveal';
import { Countdown, endOfWeek } from '../components/Countdown';

interface Slide {
  title: string;
  kicker: string;
  cta: string;
  to: string;
  art: string[]; // emoji cluster, largest first
  field: string; // CSS colour token for the flat background
  ink: string;
  ctaBg: string;
  ctaInk: string;
}

const slides: Slide[] = [
  { title: 'Fresh from our farm,\nstraight to your kitchen.', kicker: 'Harvested this week. Delivered on your schedule.', cta: 'Shop fresh produce', to: '/shop?category=vegetables',
    art: ['🥬', '🍅', '🌶️', '🥕', '🧅', '🍆'], field: 'var(--color-hero-1)', ink: '#fff', ctaBg: '#fff', ctaInk: 'var(--color-hero-1)' },
  { title: 'Everything your\nfarm needs.', kicker: 'Seeds, feed, fertilizer and tools at fair prices.', cta: 'Shop farm inputs', to: '/shop?category=seeds',
    art: ['🌱', '🌽', '🧪', '⛏️', '🐣', '💧'], field: 'var(--color-hero-2)', ink: 'var(--color-deep)', ctaBg: 'var(--color-deep)', ctaInk: '#fff' },
  { title: 'Buy in bulk.\nPay less per kilo.', kicker: 'Rice, beans, maize and feed for homes, shops and farms.', cta: 'See bulk deals', to: '/shop?tag=bulk',
    art: ['🌾', '🍚', '🫘', '🌽', '🥔', '🛒'], field: 'var(--color-hero-3)', ink: '#fff', ctaBg: '#fff', ctaInk: 'var(--color-hero-3)' },
];

function Hero() {
  // Embla: touch/swipe-friendly, accessible carousel engine.
  const [ref, api] = useEmblaCarousel({ loop: true, duration: 30 });
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!api) return;
    const onSelect = () => setI(api.selectedScrollSnap());
    api.on('select', onSelect);
    return () => { api.off('select', onSelect); };
  }, [api]);

  useEffect(() => {
    if (!api || paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => api.scrollNext(), 6000);
    return () => clearInterval(t);
  }, [api, paused]);

  const prev = useCallback(() => api?.scrollPrev(), [api]);
  const next = useCallback(() => api?.scrollNext(), [api]);

  return (
    <section
      className="hero"
      aria-roledescription="carousel"
      aria-label="Featured"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onKeyDown={(e) => { if (e.key === 'ArrowLeft') prev(); if (e.key === 'ArrowRight') next(); }}
    >
      <div className="hero-viewport" ref={ref}>
        <div className="hero-track">
          {slides.map((s, n) => (
            <div key={n} className="hero-slide" style={{ background: s.field, color: s.ink }} role="group" aria-roledescription="slide" aria-label={`${n + 1} of ${slides.length}`} aria-hidden={n !== i}>
              <div className="hero-copy">
                <h1>{s.title.split('\n').map((l, k) => <span key={k}>{l}<br /></span>)}</h1>
                <p>{s.kicker}</p>
                <Link to={s.to} className="btn btn-lg hero-cta" style={{ background: s.ctaBg, color: s.ctaInk }} tabIndex={n === i ? 0 : -1}>
                  {s.cta} <ArrowRight size={18} />
                </Link>
              </div>
              <div className="hero-art" aria-hidden>
                <div className="hero-disc" />
                {s.art.map((e, k) => <span key={k} className={`a${k}`}>{e}</span>)}
              </div>
            </div>
          ))}
        </div>
      </div>
      <button className="hero-nav prev" aria-label="Previous slide" onClick={prev}><ChevronLeft size={20} /></button>
      <button className="hero-nav next" aria-label="Next slide" onClick={next}><ChevronRight size={20} /></button>
      <div className="hero-dots">
        {slides.map((_, n) => (
          <button key={n} className={n === i ? 'on' : ''} onClick={() => api?.scrollTo(n)} aria-label={`Go to slide ${n + 1}`} aria-current={n === i} />
        ))}
      </div>
    </section>
  );
}

function CategoryStrip() {
  const { data: cats = [] } = useCategories();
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

function WholesaleStrip() {
  return (
    <section className="section wholesale">
      <div className="wholesale-icon">🚜</div>
      <div>
        <h3>Buying for a farm, restaurant or shop?</h3>
        <p>Get wholesale prices, monthly supply plans and delivery to your farm gate.</p>
      </div>
      <Link to="/contact" className="btn btn-primary">Talk to our sales team</Link>
    </section>
  );
}

function DealCard() {
  return (
    <Link to="/shop?tag=fresh" className="deal-card">
      <span className="deal-tag">Deal of the week</span>
      <div className="deal-art">🥚🍅🥬</div>
      <h3>Up to 15% off fresh produce</h3>
      <p>Ends Sunday night</p>
      <Countdown to={endOfWeek()} />
    </Link>
  );
}

const props = [
  { icon: Leaf, title: 'Straight from the farm', body: 'Grown by Goldenshak Farms and partner farmers we know by name.' },
  { icon: Wallet, title: 'Instant refunds', body: 'If an item is unavailable, we refund it to your wallet right away.' },
  { icon: CalendarClock, title: 'Scheduled delivery', body: 'Pick the day and time window that suits you.' },
  { icon: Truck, title: 'Bulk & farm orders', body: 'Bigger orders for restaurants, shops and growers.' },
];

const steps = [
  { title: 'Fill your basket', body: 'Browse without an account. Add what you need and sign up only when you pay.' },
  { title: 'Choose a delivery slot', body: 'Morning, midday or evening. Morning deliveries cost less.' },
  { title: 'Receive it fresh', body: 'We pack to order and deliver to your door, home or farm gate.' },
];

export function Home() {
  const { data: all = [], isPending } = useProducts();
  return (
    <>
      <Hero />
      <CategoryStrip />
      {isPending && (
        <section className="section">
          <div className="scroller product-row">{Array.from({ length: 6 }, (_, k) => <CardSkeleton key={k} />)}</div>
        </section>
      )}
      {collections.map((c, idx) => {
        const items = c.tag ? all.filter((p) => p.tags.includes(c.tag!)) : all.filter((p) => c.categories?.includes(p.categoryId));
        const viewAll = c.tag ? `/shop?tag=${c.tag}` : `/shop?category=${c.categories?.[0]}`;
        return (
          <Reveal key={c.id}>
            <ProductRow title={c.title} subtitle={c.subtitle} products={items} viewAll={viewAll} isNew={c.isNew} lead={c.promo ? <DealCard /> : undefined} />
            {idx === 1 && <WholesaleStrip />}
          </Reveal>
        );
      })}
      <Reveal>
      <section className="section value-props">
        {props.map(({ icon: Icon, title, body }) => (
          <div className="vp" key={title}>
            <div className="vp-icon"><Icon size={20} /></div>
            <div><h3>{title}</h3><p>{body}</p></div>
          </div>
        ))}
      </section>
      </Reveal>
      <Reveal>
      <section className="section how">
        <h2>How Goldenshak Farms works</h2>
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
      </Reveal>
    </>
  );
}
