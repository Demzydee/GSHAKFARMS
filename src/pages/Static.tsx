import { srcSet } from '../utils/img';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, NavLink, useParams, useSearchParams } from 'react-router-dom';
import { CircleCheck, Clock, Mail, MapPin, Phone, Wheat } from 'lucide-react';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { Field } from '../ui';
import { faqs } from '../data/faq';
import { sendEnquiry, type Enquiry, type EnquiryTopic } from '../api/forms';

// Placeholder copy for Goldenshak Farms. Replace with final wording.
export function About() {
  return (
    <div className="about">
      <figure className="about-hero">
        <img {...srcSet('farm/net-wide', [800, 1600])} sizes="(max-width: 1400px) 100vw, 1360px" alt="Harvesting bell peppers in the Goldenshak shade-net farm" decoding="async" />
      </figure>
      <div className="prose">
        <h1 className="page-title">About Goldenshak Farms</h1>
        <p>Goldenshak Farms grows fresh produce, led by bell peppers raised in our own greenhouses and shade-net houses. Alongside what we grow, we supply the seeds, feed, fertilizer and tools other farmers need.</p>
        <p>Our online store brings both sides together: households and businesses can order fresh food straight from the farm, and growers can stock up on inputs, all with scheduled delivery.</p>
        <h2>How we grow</h2>
        <p>Plants are grown on raised, mulched beds with drip lines and trellis strings, under greenhouse film or shade net that protects them from harsh sun and pests. Peppers are picked by hand and packed into crates the same day.</p>
      </div>
      <div className="about-grid">
        <img {...srcSet('farm/tunnel-portrait', [600, 1000])} sizes="(max-width: 720px) 100vw, 33vw" alt="Inside a Goldenshak greenhouse" loading="lazy" decoding="async" />
        <img {...srcSet('farm/peppers-square', [400, 800])} sizes="(max-width: 720px) 100vw, 33vw" alt="Freshly picked bell peppers" loading="lazy" decoding="async" />
        <img {...srcSet('farm/net-portrait', [600, 1000])} sizes="(max-width: 720px) 100vw, 33vw" alt="Shade-net pepper farm during harvest" loading="lazy" decoding="async" />
      </div>
      <div className="prose">
        <h2>What we stand for</h2>
        <p>Fair prices for buyers and farmers, honest grading of produce, and dependable delivery.</p>
      </div>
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
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Contact us' }]} />
      <h1 className="page-title">Contact us</h1>
      <div className="two-col contact">
        <div className="card">
          {sentId ? (
            <div className="status-card m-0" role="status">
              <CircleCheck size={48} className="success" />
              <h2>Thanks, {form.name.split(' ')[0] || 'we got it'}!</h2>
              <p className="muted">Your message reference is <strong>{sentId}</strong>. We reply within one working day.</p>
              <Link to="/shop" className="btn btn-primary">Continue shopping</Link>
            </div>
          ) : (
            <form onSubmit={submit} className="stack">
              <h2>Send us a message</h2>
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
          <h2>Other ways to reach us</h2>
          <ul className="contact-list">
            <li><Phone size={18} /><div><strong>Phone and WhatsApp</strong><span className="muted">Number to be added</span></div></li>
            <li><Mail size={18} /><div><strong>Email</strong><span className="muted">Address to be added</span></div></li>
            <li><MapPin size={18} /><div><strong>Farm office</strong><span className="muted">Address to be added</span></div></li>
            <li><Clock size={18} /><div><strong>Opening hours</strong><span className="muted">Monday to Saturday, 8am to 6pm</span></div></li>
          </ul>
          <hr className="divider" />
          <p className="muted text-sm">Looking for a quick answer? <Link className="link" to="/faq">Read the FAQ</Link></p>
        </aside>
      </div>
    </>
  );
}

export function FAQ() {
  return (
    <>
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'FAQ' }]} />
      <div className="prose">
        <h1 className="page-title">Frequently asked questions</h1>
        {faqs.map(([q, a]) => (
          <details className="faq" key={q}><summary>{q}</summary><p>{a}</p></details>
        ))}
        <div className="card card-flat mt-4">
          <h2 className="m-0">Still have a question?</h2>
          <p className="muted">Send us a message and we’ll reply within one working day.</p>
          <Link to="/contact" className="btn btn-primary">Contact us</Link>
        </div>
      </div>
    </>
  );
}

// Draft policy text based on how the store works today. Review with your team before launch.
const policies: Record<string, { title: string; body: [string, string][] }> = {
  delivery: { title: 'Delivery Policy', body: [
    ['Where we deliver', 'Lagos, Abuja, Ibadan and Port Harcourt. Farm-gate delivery is available for bulk and farm-input orders.'],
    ['Delivery windows and fees', 'Choose a date and a window at checkout: Early (7am to 10am) ₦1,500, Midday (11am to 3pm) ₦2,000 or Evening (4pm to 7pm) ₦2,500. Delivery is free on orders of ₦50,000 or more.'],
    ['Cut-off time', 'Orders placed before 6pm can be delivered the next day.'],
    ['If you are not available', 'Our rider will call you. If we cannot reach you, we will rebook the delivery for the next available window.'],
  ] },
  returns: { title: 'Returns & Refunds', body: [
    ['Unavailable items', 'If an item you ordered is unavailable, we refund its value to your wallet immediately.'],
    ['Quality issues', 'If fresh produce arrives damaged or below standard, tell us within 24 hours with a photo and we will replace it or refund it.'],
    ['Farm inputs', 'Unopened seeds, feed, fertilizer and tools can be returned within 7 days of delivery.'],
    ['How refunds are paid', 'Refunds go to your wallet straight away, or to your bank account within 5 working days if you ask.'],
  ] },
  privacy: { title: 'Privacy Policy', body: [
    ['What we collect', 'Your name, contact details and delivery address, plus your order history, so we can deliver your orders.'],
    ['How we use it', 'To process and deliver orders, contact you about them and, if you subscribe, send harvest alerts and offers.'],
    ['Sharing', 'We share delivery details only with our delivery partners. We never sell your data.'],
    ['Your choices', 'You can unsubscribe from emails at any time and ask us to delete your account by contacting us.'],
  ] },
  terms: { title: 'Terms & Conditions', body: [
    ['Orders', 'An order is confirmed once you receive an order reference. Prices are shown in naira and include VAT where it applies.'],
    ['Produce', 'Fresh produce is natural, so size and colour can vary slightly from the photos.'],
    ['Payment', 'Pay by card, bank transfer or on delivery. Bank-transfer orders are processed once payment is received.'],
    ['Changes', 'We may update these terms. The version on this page applies to new orders.'],
  ] },
};
const policyLinks = Object.entries(policies).map(([slug, p]) => ({ slug, title: p.title }));

export function Policy() {
  const { slug = '' } = useParams();
  const p = policies[slug];
  if (!p) return <NotFound />;
  return (
    <>
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: p.title }]} />
      <div className="policy">
        <nav className="policy-nav card" aria-label="Policies">
          {policyLinks.map((l) => <NavLink key={l.slug} to={`/policies/${l.slug}`}>{l.title}</NavLink>)}
        </nav>
        <article className="prose">
          <h1 className="page-title">{p.title}</h1>
          {p.body.map(([h, t]) => <section key={h}><h2>{h}</h2><p>{t}</p></section>)}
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
