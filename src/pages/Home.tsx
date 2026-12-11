import { CatalogIcon, type IconName } from '../ui/icons';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarClock, Check, Cherry, Egg, LeafyGreen, Tractor, ChevronLeft, ChevronRight, CircleCheck, Leaf, Mail, PackageCheck, ShoppingBasket, Truck, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { faqs } from '../data/faq';
import { isEmail, subscribe } from '../api/forms';
import { WELCOME_CODE } from '../components/AnnouncementBar';
import { useCategories, useProducts } from '../api/queries';
import { collections } from '../data/catalog';
import { ProductRow, ScrollControls } from '../components/ProductRow';
import { CardSkeleton } from '../components/Skeleton';
import { Reveal } from '../components/Reveal';
import { srcSet } from '../utils/img';
import { Countdown, endOfWeek } from '../components/Countdown';

interface Slide {
  title: string;
  kicker: string;
  cta: string;
  to: string;
  art?: IconName[]; // icon cluster, largest first (illustrated slides)
  photo?: string; // farm photo stem (photo slides)
  photoAlt?: string;
  field: string; // CSS colour token for the flat background
  ink: string;
  ctaBg: string;
  ctaInk: string;
}

const slides: Slide[] = [
  { title: 'Fresh from our farm,\nstraight to your kitchen.', kicker: 'Bell peppers and vegetables harvested this week, delivered on your schedule.', cta: 'Shop fresh produce', to: '/shop?category=vegetables',
    photo: 'farm/peppers-wide', photoAlt: 'A crate of freshly harvested red, yellow and green bell peppers', field: 'var(--color-deep)', ink: '#fff', ctaBg: '#fff', ctaInk: 'var(--color-primary)' },
  { title: 'Grown with care in\nour greenhouses.', kicker: 'Clean, protected growing for produce you can trust.', cta: 'Meet our farm', to: '/about',
    photo: 'farm/tunnel-wide', photoAlt: 'Rows of pepper plants inside a Goldenshak Farms greenhouse', field: 'var(--color-deep)', ink: '#fff', ctaBg: 'var(--color-accent)', ctaInk: 'var(--color-deep)' },
  { title: 'Everything your\nfarm needs.', kicker: 'Seeds, feed, fertilizer and tools at fair prices.', cta: 'Shop farm inputs', to: '/shop?category=seeds',
    art: ['sprout', 'corn', 'flask', 'shovel', 'bird', 'droplets'], field: 'var(--color-hero-2)', ink: 'var(--color-deep)', ctaBg: 'var(--color-deep)', ctaInk: '#fff' },
  { title: 'Buy in bulk.\nPay less per kilo.', kicker: 'Rice, beans, maize and feed for homes, shops and farms.', cta: 'See bulk deals', to: '/shop?tag=bulk',
    art: ['wheat', 'package', 'bean', 'corn', 'nut', 'basket'], field: 'var(--color-hero-1)', ink: '#fff', ctaBg: '#fff', ctaInk: 'var(--color-hero-1)' },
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
            <div key={n} className={`hero-slide ${s.photo ? 'photo' : ''}`} style={{ background: s.field, color: s.ink }} role="group" aria-roledescription="slide" aria-label={`${n + 1} of ${slides.length}`} aria-hidden={n !== i}>
              {s.photo && (
                <img className="hero-photo" {...srcSet(s.photo, [800, 1600])} sizes="(max-width: 1400px) 100vw, 1360px" alt={s.photoAlt}
                  loading={n === 0 ? 'eager' : 'lazy'} fetchPriority={n === 0 ? 'high' : 'auto'} decoding="async" />
              )}
              <div className="hero-copy">
                <h1>{s.title.split('\n').map((l, k) => <span key={k}>{l}<br /></span>)}</h1>
                <p>{s.kicker}</p>
                <Link to={s.to} className="btn btn-lg hero-cta" style={{ background: s.ctaBg, color: s.ctaInk }} tabIndex={n === i ? 0 : -1}>
                  {s.cta} <ArrowRight size={18} />
                </Link>
              </div>
              {s.art && (
                <div className="hero-art" aria-hidden>
                  <div className="hero-disc" />
                  {s.art.map((e, k) => <span key={k} className={`a${k}`}><CatalogIcon name={e} size={k === 0 ? 96 : 56} strokeWidth={1.5} /></span>)}
                </div>
              )}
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
            style={{ background: `var(--tint-${c.tint})`, borderColor: `var(--tint-${c.tint}-border)`, ['--tint-line' as string]: `var(--tint-${c.tint}-border)` }}>
            <div className="cat-emoji">{c.image ? <img {...srcSet(c.image, [400, 800])} sizes="88px" alt="" loading="lazy" decoding="async" /> : <CatalogIcon name={c.icon} size={34} strokeWidth={1.6} />}</div>
            <h3>{c.name}</h3>
            <p>{c.blurb}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

function OurFarm() {
  return (
    <section className="section our-farm">
      <div className="of-copy">
        <p className="eyebrow">Our farm</p>
        <h2>Grown by us, not just sold by us.</h2>
        <p>
          Our bell peppers and vegetables grow in greenhouses and shade-net houses on the Goldenshak farm. Every plant is
          trellised, drip-fed and picked by hand, then packed into crates the same day.
        </p>
        <ul>
          <li><span className="check-dot"><Check size={13} strokeWidth={3} /></span>Protected growing under greenhouse and shade net</li>
          <li><span className="check-dot"><Check size={13} strokeWidth={3} /></span>Hand-picked at the right ripeness</li>
          <li><span className="check-dot"><Check size={13} strokeWidth={3} /></span>Packed and delivered fresh from the farm</li>
        </ul>
        <Link to="/about" className="btn btn-primary">Learn about our farm <ArrowRight size={16} /></Link>
      </div>
      <div className="of-photos">
        <img {...srcSet('farm/tunnel-portrait', [600, 1000])} sizes="(max-width: 720px) 50vw, 320px" alt="Young pepper plants in rows inside the Goldenshak greenhouse" loading="lazy" decoding="async" />
        <img {...srcSet('farm/net-portrait', [600, 1000])} sizes="(max-width: 720px) 50vw, 320px" alt="A farm worker carrying a crate of bell peppers through the shade-net pepper farm" loading="lazy" decoding="async" />
      </div>
    </section>
  );
}

function WholesaleStrip() {
  return (
    <section className="section wholesale">
      <div className="wholesale-icon"><Tractor size={32} strokeWidth={1.75} /></div>
      <div>
        <h3>Buying for a farm, restaurant or shop?</h3>
        <p>Get wholesale prices, monthly supply plans and delivery to your farm gate.</p>
      </div>
      <Link to="/contact?topic=wholesale" className="btn btn-primary">Talk to our sales team</Link>
    </section>
  );
}

function DealCard() {
  return (
    <Link to="/shop?tag=fresh" className="deal-card">
      <span className="deal-tag">Deal of the week</span>
      <div className="deal-art" aria-hidden><span><Egg size={22} /></span><span><Cherry size={22} /></span><span><LeafyGreen size={22} /></span></div>
      <h3>Up to 15% off fresh produce</h3>
      <p>Ends Sunday night</p>
      <Countdown to={endOfWeek()} />
    </Link>
  );
}

const props = [
  { icon: Leaf, title: 'Straight from the farm', body: 'Grown by Goldenshak Farms and partner farmers we know by name.', to: '/about', cta: 'Our story' },
  { icon: Wallet, title: 'Instant refunds', body: 'If an item is unavailable, we refund it to your wallet right away.', to: '/policies/returns', cta: 'Refund policy' },
  { icon: CalendarClock, title: 'Scheduled delivery', body: 'Pick the day and time window that suits you.', to: '/policies/delivery', cta: 'Delivery times and fees' },
  { icon: Truck, title: 'Bulk & farm orders', body: 'Bigger orders for restaurants, shops and growers.', to: '/contact?topic=wholesale', cta: 'Get a wholesale quote' },
];

const steps = [
  { icon: ShoppingBasket, title: 'Fill your basket', body: 'Browse without an account. Add what you need and sign up only when you pay.', to: '/shop', cta: 'Browse the shop' },
  { icon: CalendarClock, title: 'Choose a delivery slot', body: 'Early, midday or evening. Early deliveries cost less, and orders over ₦50,000 ship free.', to: '/policies/delivery', cta: 'See delivery fees' },
  { icon: PackageCheck, title: 'Receive it fresh', body: 'We pack to order and deliver to your door, home or farm gate. Pay online or on delivery.', to: '/faq', cta: 'Read the FAQ' },
];

function ValueProps() {
  return (
    <section className="section value-props" aria-label="Why shop with us">
      {props.map(({ icon: Icon, title, body, to, cta }) => (
        <Link to={to} className="vp" key={title}>
          <div className="vp-icon"><Icon size={20} /></div>
          <div>
            <h3>{title}</h3>
            <p>{body}</p>
            <span className="vp-link">{cta} <ArrowRight size={14} /></span>
          </div>
        </Link>
      ))}
    </section>
  );
}

function HowItWorks() {
  return (
    <section className="section how" aria-labelledby="how-title">
      <h2 id="how-title">How Goldenshak Farms works</h2>
      <p className="how-sub">From our farm to your door in three steps.</p>
      <ol className="how-steps">
        {steps.map((s, n) => (
          <li key={s.title}>
            <Link to={s.to} className="how-step">
              <div className="how-num">{n + 1}</div>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
              <span className="link">{s.cta} <ArrowRight size={14} /></span>
            </Link>
          </li>
        ))}
      </ol>
      <div className="how-cta">
        <Link to="/shop" className="btn btn-primary btn-lg">Start shopping <ArrowRight size={18} /></Link>
        <Link to="/register" className="btn btn-outline btn-lg">Create a free account</Link>
      </div>
    </section>
  );
}

function FaqPreview() {
  return (
    <section className="section faq-preview" aria-labelledby="faq-title">
      <div className="faq-intro">
        <p className="eyebrow">Questions</p>
        <h2 id="faq-title">Good to know before you order</h2>
        <p className="muted">Delivery, payment and refunds in short. Still unsure? Our team replies within one working day.</p>
        <div className="faq-actions">
          <Link to="/faq" className="btn btn-outline">All questions</Link>
          <Link to="/contact" className="btn btn-ghost">Contact us <ArrowRight size={16} /></Link>
        </div>
      </div>
      <div className="faq-list card">
        {faqs.slice(0, 4).map(([q, a], n) => (
          <details className="faq" key={q} open={n === 0}><summary>{q}</summary><p>{a}</p></details>
        ))}
      </div>
    </section>
  );
}

function Newsletter() {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [error, setError] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!isEmail(email)) { setError('Enter a valid email address.'); return; }
    setState('busy');
    try {
      await subscribe(email);
      setState('done');
      toast.success('You’re on the list', { description: `Harvest alerts will go to ${email.trim()}.` });
    } catch (err) {
      setError((err as Error).message);
      setState('idle');
    }
  };
  return (
    <section className="section cta-band" aria-labelledby="news-title">
      <img className="cta-photo" {...srcSet('farm/peppers-wide', [800, 1600])} sizes="(max-width: 1400px) 100vw, 1360px" alt="" loading="lazy" decoding="async" />
      <div className="cta-inner">
        <div className="cta-copy">
          <p className="cta-kicker">Harvest alerts</p>
          <h2 id="news-title">Get first pick of every harvest.</h2>
          <p>Join our list for fresh-harvest alerts, weekly deals and planting-season offers on farm inputs. New subscribers get <strong>5% off</strong> their first order.</p>
        </div>
        {state === 'done' ? (
          <div className="cta-done" role="status">
            <CircleCheck size={28} />
            <div><strong>You’re subscribed.</strong><span>Use code <b>{WELCOME_CODE}</b> at checkout for 5% off.</span></div>
            <Link to="/shop" className="btn btn-accent">Shop now <ArrowRight size={16} /></Link>
          </div>
        ) : (
          <form className="cta-form" onSubmit={submit} noValidate>
            <label htmlFor="news-email" className="sr-only">Email address</label>
            <div className="cta-field">
              <Mail size={18} aria-hidden />
              <input id="news-email" type="email" inputMode="email" autoComplete="email" placeholder="Your email address" value={email}
                onChange={(e) => setEmail(e.target.value)} aria-invalid={!!error} aria-describedby={error ? 'news-error' : undefined} />
              <button className="btn btn-accent" disabled={state === 'busy'}>{state === 'busy' ? 'Joining…' : 'Subscribe'}</button>
            </div>
            {error ? <p className="cta-error" id="news-error">{error}</p> : <p className="cta-note">No spam. Unsubscribe any time. See our <Link to="/policies/privacy">privacy policy</Link>.</p>}
          </form>
        )}
      </div>
    </section>
  );
}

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
            {idx === 0 && <OurFarm />}
            {idx === 1 && <WholesaleStrip />}
          </Reveal>
        );
      })}
      <Reveal><ValueProps /></Reveal>
      <Reveal><HowItWorks /></Reveal>
      <Reveal><FaqPreview /></Reveal>
      <Reveal><Newsletter /></Reveal>
    </>
  );
}
