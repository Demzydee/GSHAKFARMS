import { CatalogIcon } from '../ui/icons';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ChevronLeft, ChevronRight, CircleCheck, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { isEmail, subscribe } from '../api/forms';
import { useCategories, useContent, useProducts } from '../api/queries';
import type { HomeSection, SlideStyle } from '../content/types';
import type { Product } from '../types';
import { ProductRow, ScrollControls } from '../components/ProductRow';
import { CardSkeleton } from '../components/Skeleton';
import { Reveal } from '../components/Reveal';
import { srcSet } from '../utils/img';
import { Countdown, endOfWeek } from '../components/Countdown';

const SLIDE_STYLES: Record<SlideStyle, { field: string; ink: string; ctaBg: string; ctaInk: string }> = {
  maroon: { field: 'var(--color-deep)', ink: '#fff', ctaBg: '#fff', ctaInk: 'var(--color-primary)' },
  'maroon-coral': { field: 'var(--color-deep)', ink: '#fff', ctaBg: 'var(--color-accent)', ctaInk: 'var(--color-deep)' },
  coral: { field: 'var(--color-hero-2)', ink: 'var(--color-deep)', ctaBg: 'var(--color-deep)', ctaInk: '#fff' },
  red: { field: 'var(--color-hero-1)', ink: '#fff', ctaBg: '#fff', ctaInk: 'var(--color-hero-1)' },
  green: { field: 'var(--color-hero-3)', ink: '#fff', ctaBg: 'var(--color-accent)', ctaInk: 'var(--color-deep)' },
};

type Section<K extends HomeSection['kind']> = Extract<HomeSection, { kind: K }>;
const paras = (text: string) => text.split(/\n\s*\n/).filter(Boolean);

function Hero() {
  const { slides } = useContent('home');
  // Embla: touch/swipe-friendly, accessible carousel engine.
  const [ref, api] = useEmblaCarousel({ loop: slides.length > 1, duration: 30 });
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!api) return;
    const onSelect = () => setI(api.selectedScrollSnap());
    api.on('select', onSelect);
    return () => { api.off('select', onSelect); };
  }, [api]);

  useEffect(() => {
    if (!api || paused || slides.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => api.scrollNext(), 6000);
    return () => clearInterval(t);
  }, [api, paused, slides.length]);

  const prev = useCallback(() => api?.scrollPrev(), [api]);
  const next = useCallback(() => api?.scrollNext(), [api]);
  if (!slides.length) return null;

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
          {slides.map((s, n) => {
            const look = SLIDE_STYLES[s.style] ?? SLIDE_STYLES.maroon;
            return (
              <div key={n} className={`hero-slide ${s.photo ? 'photo' : ''}`} style={{ background: look.field, color: look.ink }} role="group" aria-roledescription="slide" aria-label={`${n + 1} of ${slides.length}`} aria-hidden={n !== i}>
                {s.photo && (
                  <img className="hero-photo" {...srcSet(s.photo, [800, 1600])} sizes="(max-width: 1400px) 100vw, 1360px" alt={s.photoAlt}
                    loading={n === 0 ? 'eager' : 'lazy'} fetchPriority={n === 0 ? 'high' : 'auto'} decoding="async" />
                )}
                <div className="hero-copy">
                  <h1>{s.title.split('\n').map((l, k) => <span key={k}>{l}<br /></span>)}</h1>
                  {s.kicker && <p>{s.kicker}</p>}
                  {s.cta && (
                    <Link to={s.to || '/shop'} className="btn btn-lg hero-cta" style={{ background: look.ctaBg, color: look.ctaInk }} tabIndex={n === i ? 0 : -1}>
                      {s.cta} <ArrowRight size={18} />
                    </Link>
                  )}
                </div>
                {!s.photo && s.icons.length > 0 && (
                  <div className="hero-art" aria-hidden>
                    <div className="hero-disc" />
                    {s.icons.slice(0, 6).map((e, k) => <span key={k} className={`a${k}`}><CatalogIcon name={e} size={k === 0 ? 96 : 56} strokeWidth={1.5} /></span>)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      {slides.length > 1 && (
        <>
          <button className="hero-nav prev" aria-label="Previous slide" onClick={prev}><ChevronLeft size={20} /></button>
          <button className="hero-nav next" aria-label="Next slide" onClick={next}><ChevronRight size={20} /></button>
          <div className="hero-dots">
            {slides.map((_, n) => (
              <button key={n} className={n === i ? 'on' : ''} onClick={() => api?.scrollTo(n)} aria-label={`Go to slide ${n + 1}`} aria-current={n === i} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function CategoryStrip({ s }: { s: Section<'categories'> }) {
  const { data: cats = [] } = useCategories();
  const ref = useRef<HTMLDivElement>(null);
  return (
    <section className="section">
      <div className="section-head">
        <h2>{s.title}</h2>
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

function Collection({ s, all }: { s: Section<'collection'>; all: Product[] }) {
  const items = s.tag ? all.filter((p) => p.tags.includes(s.tag)) : all.filter((p) => s.categories.includes(p.categoryId));
  const viewAll = s.tag ? `/shop?tag=${encodeURIComponent(s.tag)}` : s.categories[0] ? `/shop?category=${s.categories[0]}` : '/shop';
  if (!items.length && !s.showDeal) return null;
  return <ProductRow title={s.title} subtitle={s.subtitle} products={items} viewAll={viewAll} isNew={s.isNew} lead={s.showDeal ? <DealCard /> : undefined} />;
}

function OurFarm({ s }: { s: Section<'ourFarm'> }) {
  return (
    <section className="section our-farm">
      <div className="of-copy">
        {s.eyebrow && <p className="eyebrow">{s.eyebrow}</p>}
        <h2>{s.title}</h2>
        {paras(s.body).map((t, k) => <p key={k}>{t}</p>)}
        {s.bullets.length > 0 && (
          <ul>
            {s.bullets.map((b) => <li key={b}><span className="check-dot"><Check size={13} strokeWidth={3} /></span>{b}</li>)}
          </ul>
        )}
        {s.ctaLabel && <Link to={s.ctaLink || '/about'} className="btn btn-primary">{s.ctaLabel} <ArrowRight size={16} /></Link>}
      </div>
      {s.photos.length > 0 && (
        <div className="of-photos">
          {s.photos.slice(0, 2).map((p) => (
            <img key={p.image} {...srcSet(p.image, [600, 1000])} sizes="(max-width: 720px) 50vw, 320px" alt={p.alt} loading="lazy" decoding="async" />
          ))}
        </div>
      )}
    </section>
  );
}

function WholesaleStrip({ s }: { s: Section<'wholesale'> }) {
  return (
    <section className="section wholesale">
      {s.icon && <div className="wholesale-icon"><CatalogIcon name={s.icon} size={32} strokeWidth={1.75} /></div>}
      <div>
        <h3>{s.title}</h3>
        {s.body && <p>{s.body}</p>}
      </div>
      {s.ctaLabel && <Link to={s.ctaLink || '/contact'} className="btn btn-primary">{s.ctaLabel}</Link>}
    </section>
  );
}

function Banner({ s }: { s: Section<'banner'> }) {
  const dark = s.tone !== 'light';
  return (
    <section className={`section promo-banner ${dark ? 'cta-band' : 'light'}`}>
      {s.image && dark && <img className="cta-photo" {...srcSet(s.image, [800, 1600])} sizes="(max-width: 1400px) 100vw, 1360px" alt="" loading="lazy" decoding="async" />}
      <div className="promo-inner">
        <div className="cta-copy">
          <h2>{s.title}</h2>
          {paras(s.body).map((t, k) => <p key={k}>{t}</p>)}
        </div>
        {s.ctaLabel && <Link to={s.ctaLink || '/shop'} className={`btn btn-lg ${dark ? 'btn-accent' : 'btn-primary'}`}>{s.ctaLabel} <ArrowRight size={18} /></Link>}
        {s.image && !dark && <img className="promo-photo" {...srcSet(s.image, [400, 800])} sizes="320px" alt="" loading="lazy" decoding="async" />}
      </div>
    </section>
  );
}

function DealCard() {
  const { deal } = useContent('home');
  return (
    <Link to={deal.link || '/shop'} className="deal-card">
      <span className="deal-tag">Deal of the week</span>
      {deal.icons.length > 0 && <div className="deal-art" aria-hidden>{deal.icons.slice(0, 3).map((n) => <span key={n}><CatalogIcon name={n} size={22} /></span>)}</div>}
      <h3>{deal.title}</h3>
      {deal.subtitle && <p>{deal.subtitle}</p>}
      {deal.countdown && <Countdown to={endOfWeek()} />}
    </Link>
  );
}

function ValueProps({ s }: { s: Section<'valueProps'> }) {
  return (
    <section className="section value-props" aria-label="Why shop with us">
      {s.items.map(({ icon, title, body, ctaLink, ctaLabel }) => (
        <Link to={ctaLink || '/'} className="vp" key={title}>
          <div className="vp-icon">{icon && <CatalogIcon name={icon} size={20} strokeWidth={2} />}</div>
          <div>
            <h3>{title}</h3>
            <p>{body}</p>
            {ctaLabel && <span className="vp-link">{ctaLabel} <ArrowRight size={14} /></span>}
          </div>
        </Link>
      ))}
    </section>
  );
}

function HowItWorks({ s }: { s: Section<'howItWorks'> }) {
  const id = `how-${s.id}`;
  return (
    <section className="section how" aria-labelledby={id}>
      <h2 id={id}>{s.title}</h2>
      {s.subtitle && <p className="how-sub">{s.subtitle}</p>}
      <ol className="how-steps">
        {s.steps.map((st, n) => (
          <li key={st.title}>
            <Link to={st.ctaLink || '/shop'} className="how-step">
              <div className="how-num">{n + 1}</div>
              <h3>{st.title}</h3>
              <p>{st.body}</p>
              {st.ctaLabel && <span className="link">{st.ctaLabel} <ArrowRight size={14} /></span>}
            </Link>
          </li>
        ))}
      </ol>
      <div className="how-cta">
        {s.primaryLabel && <Link to={s.primaryLink || '/shop'} className="btn btn-primary btn-lg">{s.primaryLabel} <ArrowRight size={18} /></Link>}
        {s.secondaryLabel && <Link to={s.secondaryLink || '/register'} className="btn btn-outline btn-lg">{s.secondaryLabel}</Link>}
      </div>
    </section>
  );
}

function FaqPreview({ s }: { s: Section<'faqPreview'> }) {
  const { items } = useContent('faq');
  const id = `faq-${s.id}`;
  return (
    <section className="section faq-preview" aria-labelledby={id}>
      <div className="faq-intro">
        {s.eyebrow && <p className="eyebrow">{s.eyebrow}</p>}
        <h2 id={id}>{s.title}</h2>
        {s.body && <p className="muted">{s.body}</p>}
        <div className="faq-actions">
          <Link to="/faq" className="btn btn-outline">All questions</Link>
          <Link to="/contact" className="btn btn-ghost">Contact us <ArrowRight size={16} /></Link>
        </div>
      </div>
      <div className="faq-list card">
        {items.slice(0, s.count).map(({ q, a }, n) => (
          <details className="faq" key={q} open={n === 0}><summary>{q}</summary><p>{a}</p></details>
        ))}
      </div>
    </section>
  );
}

function Newsletter({ s }: { s: Section<'newsletter'> }) {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [error, setError] = useState('');
  const id = `news-${s.id}`;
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
    <section className="section cta-band" aria-labelledby={id}>
      {s.photo && <img className="cta-photo" {...srcSet(s.photo, [800, 1600])} sizes="(max-width: 1400px) 100vw, 1360px" alt="" loading="lazy" decoding="async" />}
      <div className="cta-inner">
        <div className="cta-copy">
          {s.kicker && <p className="cta-kicker">{s.kicker}</p>}
          <h2 id={id}>{s.title}</h2>
          {paras(s.body).map((t, k) => <p key={k}>{t}</p>)}
        </div>
        {state === 'done' ? (
          <div className="cta-done" role="status">
            <CircleCheck size={28} />
            <div><strong>You’re subscribed.</strong>{s.successText && <span>{s.successText}</span>}</div>
            <Link to="/shop" className="btn btn-accent">Shop now <ArrowRight size={16} /></Link>
          </div>
        ) : (
          <form className="cta-form" onSubmit={submit} noValidate>
            <label htmlFor={`${id}-email`} className="sr-only">Email address</label>
            <div className="cta-field">
              <Mail size={18} aria-hidden />
              <input id={`${id}-email`} type="email" inputMode="email" autoComplete="email" placeholder="Your email address" value={email}
                onChange={(e) => setEmail(e.target.value)} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} />
              <button className="btn btn-accent" disabled={state === 'busy'}>{state === 'busy' ? 'Joining…' : 'Subscribe'}</button>
            </div>
            {error ? <p className="cta-error" id={`${id}-error`}>{error}</p> : <p className="cta-note">No spam. Unsubscribe any time. See our <Link to="/policies/privacy">privacy policy</Link>.</p>}
          </form>
        )}
      </div>
    </section>
  );
}

function renderSection(s: HomeSection, all: Product[]) {
  switch (s.kind) {
    case 'categories': return <CategoryStrip s={s} />;
    case 'collection': return <Collection s={s} all={all} />;
    case 'ourFarm': return <OurFarm s={s} />;
    case 'wholesale': return <WholesaleStrip s={s} />;
    case 'banner': return <Banner s={s} />;
    case 'valueProps': return <ValueProps s={s} />;
    case 'howItWorks': return <HowItWorks s={s} />;
    case 'faqPreview': return <FaqPreview s={s} />;
    case 'newsletter': return <Newsletter s={s} />;
  }
}

/** The home page is a list of sections that staff arrange in the admin panel (Content › Home page). */
export function Home() {
  const { data: all = [], isPending } = useProducts();
  const { sections } = useContent('home');
  const visible = sections.filter((s) => s.enabled);
  const firstRow = visible.findIndex((s) => s.kind === 'collection');
  return (
    <>
      <Hero />
      {visible.map((s, idx) => {
        if (s.kind === 'collection' && isPending) {
          return idx === firstRow ? (
            <section className="section" key={s.id}>
              <div className="scroller product-row">{Array.from({ length: 6 }, (_, k) => <CardSkeleton key={k} />)}</div>
            </section>
          ) : null;
        }
        return s.kind === 'categories' ? <CategoryStrip key={s.id} s={s} /> : <Reveal key={s.id}>{renderSection(s, all)}</Reveal>;
      })}
    </>
  );
}
