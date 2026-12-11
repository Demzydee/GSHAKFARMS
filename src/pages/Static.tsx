import { Link, useParams } from 'react-router-dom';

// Placeholder copy for Goldenshak Farms. Replace with final wording.
export function About() {
  return (
    <div className="prose">
      <h1 className="page-title">About Goldenshak Farms</h1>
      <p>Goldenshak Farms grows and sources fresh produce, poultry and fish, and supplies the seeds, feed, fertilizer and tools other farmers need.</p>
      <p>Our online store brings both sides together: households and businesses can order fresh food, and growers can stock up on inputs, all with scheduled delivery.</p>
      <h2>What we stand for</h2>
      <p>Fair prices for buyers and farmers, honest grading of produce, and dependable delivery.</p>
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
