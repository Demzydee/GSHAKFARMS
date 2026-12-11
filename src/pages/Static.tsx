import { srcSet } from '../utils/img';
import { Link, useParams } from 'react-router-dom';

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

export function Contact() {
  return (
    <div className="prose">
      <h1 className="page-title">Contact us</h1>
      <p>Phone / WhatsApp: +234 000 000 0000 (placeholder)</p>
      <p>Email: hello@goldenshakfarms.example (placeholder)</p>
      <p>Farm office: address to be added.</p>
    </div>
  );
}

const faqs = [
  ['Where do you deliver?', 'Lagos, Abuja, Ibadan and Port Harcourt for now, with more cities coming.'],
  ['When will my order arrive?', 'On the date and time window you choose at checkout. Orders placed before 6pm can be delivered the next day.'],
  ['What if an item is unavailable?', 'We refund the value of that item to your wallet straight away.'],
  ['Do you sell in bulk?', 'Yes. Grains, feed and fertilizer come in larger bags, and you can contact us for wholesale orders.'],
  ['Can I pay on delivery?', 'Yes, by cash or POS at your door.'],
];
export function FAQ() {
  return (
    <div className="prose">
      <h1 className="page-title">Frequently asked questions</h1>
      {faqs.map(([q, a]) => (
        <details className="faq" key={q}><summary>{q}</summary><p>{a}</p></details>
      ))}
    </div>
  );
}

const policies: Record<string, string> = {
  returns: 'Returns & Refunds',
  delivery: 'Delivery Policy',
  privacy: 'Privacy Policy',
  terms: 'Terms & Conditions',
};
export function Policy() {
  const { slug = '' } = useParams();
  return (
    <div className="prose">
      <h1 className="page-title">{policies[slug] ?? 'Policy'}</h1>
      <p>This policy is a placeholder. The final text will be added before launch.</p>
    </div>
  );
}

export function NotFound() {
  return (
    <div className="empty">
      <div className="big">🌾</div>
      <p>That page doesn’t exist.</p>
      <Link to="/" className="btn btn-primary" style={{ marginTop: 16 }}>Go home</Link>
    </div>
  );
}
