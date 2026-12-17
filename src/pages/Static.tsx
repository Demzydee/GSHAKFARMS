import { srcSet } from '../utils/img';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, NavLink, useParams, useSearchParams } from 'react-router-dom';
import { CircleCheck, Clock, Droplets, Leaf, Mail, MapPin, MessageCircle, Phone, Sprout, Wheat } from 'lucide-react';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { Field } from '../ui';
import { useContent } from '../api/queries';
import * as m from 'motion/react-m';
import type { AboutBlock } from '../content/types';
import { sendEnquiry, type Enquiry, type EnquiryTopic } from '../api/forms';

const paras = (text: string) => text.split(/\n\s*\n/).filter(Boolean);

type AboutText = Extract<AboutBlock, { kind: 'text' }>;
type AboutPhoto = Extract<AboutBlock, { kind: 'photo' }>;
const featureIcons = [Sprout, Droplets, Leaf, Wheat];
const ease = [0.22, 1, 0.36, 1] as const;
// Fades and lifts a block in once as it scrolls into view (reduced motion is respected app-wide).
const rise = (delay = 0) => ({
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.6, ease, delay },
});

// Groups the About blocks into one connected flow. A text block without a heading is the lead, shown in a bordered
// section of its own. Headed text blocks in a row become a group of bordered cards shown below the lead's own section, with a photo before them on top.
// A single headed text block on its own is the deep maroon band.
type Segment =
  | { kind: 'lead'; block: AboutText }
  | { kind: 'panel'; lead?: AboutText; photo?: AboutPhoto; blocks: AboutText[] }
  | { kind: 'photo'; block: AboutPhoto }
  | { kind: 'band'; block: AboutText }
  | { kind: 'gallery'; block: Extract<AboutBlock, { kind: 'gallery' }> };
function aboutSegments(blocks: AboutBlock[]): Segment[] {
  const out: Segment[] = [];
  let run: AboutText[] = [];
  const flush = () => {
    if (run.length === 1) out.push({ kind: 'band', block: run[0] });
    else if (run.length > 1) {
      // The intro and a photo just before the feature columns become the top of the same panel.
      let photo: AboutPhoto | undefined;
      let lead: AboutText | undefined;
      let last = out[out.length - 1];
      if (last?.kind === 'photo') { photo = last.block; out.pop(); last = out[out.length - 1]; }
      if (last?.kind === 'lead') { lead = last.block; out.pop(); }
      out.push({ kind: 'panel', lead, photo, blocks: run });
    }
    run = [];
  };
  for (const b of blocks) {
    if (b.kind === 'text' && b.heading) { run.push(b); continue; }
    flush();
    if (b.kind === 'gallery') out.push({ kind: 'gallery', block: b });
    else if (b.kind === 'photo') out.push({ kind: 'photo', block: b });
    else out.push({ kind: 'lead', block: b });
  }
  flush();
  return out;
}

const panelPhoto = (p: AboutPhoto) => (
  <figure className="about-panel-photo">
    <img {...srcSet(p.image, [800, 1600])} sizes="(max-width: 1400px) 100vw, 1360px" alt={p.alt} loading="lazy" decoding="async" />
  </figure>
);

// Content comes from the admin panel (Content › About page).
export function About() {
  const a = useContent('about');
  const segments = aboutSegments(a.blocks.filter((b) => b.enabled));
  return (
    <div className="about">
      {a.heroImage ? (
        <figure className="about-hero">
          <m.img {...srcSet(a.heroImage, [800, 1600])} sizes="(max-width: 1400px) 100vw, 1360px" alt={a.heroAlt} decoding="async"
            initial={{ scale: 1.08 }} animate={{ scale: 1 }} transition={{ duration: 1.6, ease }} />
          <figcaption className="about-hero-copy">
            <m.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease, delay: 0.2 }}>{a.title}</m.h1>
            <m.span className="about-hero-rule" aria-hidden="true"
              initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.6, ease, delay: 0.6 }} />
          </figcaption>
        </figure>
      ) : (
        <h1 className="page-title">{a.title}</h1>
      )}
      {segments.map((s) => {
        if (s.kind === 'gallery') return (
          <div className="about-grid" key={s.block.id}>
            {s.block.images.map((img, i) => (
              <m.figure className="about-photo" key={img.image} {...rise(i * 0.1)}>
                <img {...srcSet(img.image, [600, 1000])} sizes="(max-width: 720px) 100vw, 33vw" alt={img.alt} loading="lazy" decoding="async" />
              </m.figure>
            ))}
          </div>
        );
        if (s.kind === 'lead') return (
          <m.section className="about-intro about-intro-solo" key={s.block.id} {...rise()}>
            <div className="about-lead">
              {paras(s.block.body).map((t, k) => <p key={k}>{t}</p>)}
            </div>
          </m.section>
        );
        if (s.kind === 'band') return (
          <m.section className="about-band" key={s.block.id} {...rise()}>
            <Wheat className="about-band-mark" aria-hidden="true" />
            <h2>{s.block.heading}</h2>
            <div>{paras(s.block.body).map((t, k) => <p key={k}>{t}</p>)}</div>
          </m.section>
        );
        if (s.kind === 'photo') return (
          <m.div className="about-panel" key={s.block.id} {...rise()}>
            {panelPhoto(s.block)}
          </m.div>
        );
        return (
          <m.div className="about-story" key={s.blocks[0].id} {...rise()}>
            {s.photo && panelPhoto(s.photo)}
            {s.lead && (
              <section className="about-intro">
                <div className="about-lead">
                  {paras(s.lead.body).map((t, k) => <p key={k}>{t}</p>)}
                </div>
              </section>
            )}
            <div className="about-cards">
              {s.blocks.map((b, i) => {
                const Icon = featureIcons[i % featureIcons.length];
                return (
                  <section className="about-card" key={b.id}>
                    <span className="about-feature-icon" aria-hidden="true"><Icon size={22} /></span>
                    <h2>{b.heading}</h2>
                    {paras(b.body).map((t, k) => <p key={k}>{t}</p>)}
                  </section>
                );
              })}
            </div>
          </m.div>
        );
      })}
    </div>
  );
}

const topics: { id: EnquiryTopic; label: string }[] = [
  { id: 'order', label: 'An order I placed' },
  { id: 'wholesale', label: 'Wholesale or bulk supply' },
  { id: 'farm-inputs', label: 'Seeds, feed or farm inputs' },
  { id: 'partnership', label: 'Partnering with Goldenshak' },
  { id: 'other', label: 'Something else' },
];

export function Contact() {
  const page = useContent('contact');
  const { contact } = useContent('settings');
  const [params] = useSearchParams();
  const initial = (topics.find((t) => t.id === params.get('topic'))?.id ?? 'order') as EnquiryTopic;
  const [form, setForm] = useState<Enquiry>({ name: '', email: '', phone: '', topic: initial, message: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sentId, setSentId] = useState('');
  const set = (k: keyof Enquiry) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { id } = await sendEnquiry(form);
      setSentId(id);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: page.title }]} />
      <h1 className="page-title">{page.title}</h1>
      <div className="two-col contact">
        <div className="card">
          {sentId ? (
            <div className="status-card m-0" role="status">
              <CircleCheck size={48} className="success" />
              <h2>Thanks, {form.name.split(' ')[0] || 'we got it'}!</h2>
              <p className="muted">Your message reference is <strong>{sentId}</strong>. {page.replyNote}</p>
              <Link to="/shop" className="btn btn-primary">Continue shopping</Link>
            </div>
          ) : (
            <form onSubmit={submit} className="stack">
              <h2>{page.formTitle}</h2>
              <div className="form-grid">
                <Field label="Full name"><input required value={form.name} onChange={set('name')} autoComplete="name" /></Field>
                <Field label="Email"><input required type="email" value={form.email} onChange={set('email')} autoComplete="email" /></Field>
                <Field label="Phone (optional)"><input type="tel" value={form.phone} onChange={set('phone')} autoComplete="tel" placeholder="080…" /></Field>
                <Field label="What is it about?">
                  <select value={form.topic} onChange={set('topic')}>{topics.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select>
                </Field>
                <Field label="Message" className="full" hint={form.topic === 'wholesale' ? 'Tell us what you need, roughly how much and how often, and where to deliver.' : undefined}>
                  <textarea required rows={5} value={form.message} onChange={set('message')} />
                </Field>
              </div>
              {error && <p className="error">{error}</p>}
              <div><button className="btn btn-primary btn-lg" disabled={busy}>{busy ? 'Sending…' : 'Send message'}</button></div>
            </form>
          )}
        </div>
        <aside className="card contact-side" aria-label="Other ways to reach us">
          <h2>{page.sideTitle}</h2>
          <ul className="contact-list">
            {contact.phone && <li><Phone size={18} /><div><strong>Phone</strong><a className="muted" href={`tel:${contact.phone.replace(/\s/g, '')}`}>{contact.phone}</a></div></li>}
            {contact.whatsapp && <li><MessageCircle size={18} /><div><strong>WhatsApp</strong><a className="muted" href={`https://wa.me/${contact.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer">Chat with us</a></div></li>}
            {contact.email && <li><Mail size={18} /><div><strong>Email</strong><a className="muted" href={`mailto:${contact.email}`}>{contact.email}</a></div></li>}
            {contact.address && <li><MapPin size={18} /><div><strong>Farm office</strong><span className="muted pre-line">{contact.address}</span></div></li>}
            {contact.hours && <li><Clock size={18} /><div><strong>Opening hours</strong><span className="muted">{contact.hours}</span></div></li>}
          </ul>
          <hr className="divider" />
          <p className="muted text-sm">Looking for a quick answer? <Link className="link" to="/faq">Read the FAQ</Link></p>
        </aside>
      </div>
    </>
  );
}

export function FAQ() {
  const { items } = useContent('faq');
  const { replyNote } = useContent('contact');
  return (
    <>
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'FAQ' }]} />
      <div className="prose">
        <h1 className="page-title">Frequently asked questions</h1>
        {items.map(({ q, a }) => (
          <details className="faq" key={q}><summary>{q}</summary><p>{a}</p></details>
        ))}
        <div className="card card-flat mt-4">
          <h2 className="m-0">Still have a question?</h2>
          <p className="muted">Send us a message. {replyNote}</p>
          <Link to="/contact" className="btn btn-primary">Contact us</Link>
        </div>
      </div>
    </>
  );
}

export function Policy() {
  const { slug = '' } = useParams();
  const { items } = useContent('policies');
  const p = items.find((x) => x.slug === slug);
  if (!p) return <NotFound />;
  return (
    <>
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: p.title }]} />
      <div className="policy">
        <nav className="policy-nav card" aria-label="Policies">
          {items.map((l) => <NavLink key={l.slug} to={`/policies/${l.slug}`}>{l.title}</NavLink>)}
        </nav>
        <article className="prose">
          <h1 className="page-title">{p.title}</h1>
          {p.sections.map(({ heading, body }) => <section key={heading}><h2>{heading}</h2>{paras(body).map((t, k) => <p key={k}>{t}</p>)}</section>)}
          <p className="note">Questions about this policy? <Link className="link" to="/contact">Contact us</Link>.</p>
        </article>
      </div>
    </>
  );
}

export function NotFound() {
  return (
    <div className="empty">
      <div className="empty-icon"><Wheat size={34} strokeWidth={1.6} /></div>
      <p>That page doesn’t exist.</p>
      <Link to="/" className="btn btn-primary mt-4">Go home</Link>
    </div>
  );
}
