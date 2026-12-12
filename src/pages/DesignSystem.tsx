import { useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Plus, X } from 'lucide-react';
import { Button, Card, Chip, Field, IconButton, SectionHeader, Tag } from '../ui';
import { ProductCard } from '../components/ProductCard';
import { Stepper } from '../components/Stepper';
import { products } from '../data/catalog';

// Living reference for the Goldenshak design system. Every swatch and sample reads the real tokens and classes,
// so this page always shows what the site actually uses. Not linked from navigation.

const colorGroups: { title: string; note: string; items: [string, string][] }[] = [
  { title: 'Brand', note: 'Red leads every action. Maroon is for dark sections. Coral is a highlight, never a button.', items: [
    ['--color-primary', 'Primary (Goldenshak red)'], ['--color-primary-hover', 'Primary hover'], ['--color-primary-soft', 'Primary soft'],
    ['--color-deep', 'Deep maroon'], ['--color-accent', 'Accent (coral)'], ['--color-accent-soft', 'Accent soft'],
  ] },
  { title: 'Status', note: 'Only for meaning: done, needs attention, went wrong. Always paired with words or an icon.', items: [
    ['--color-success', 'Success'], ['--color-success-soft', 'Success soft'], ['--color-warning', 'Warning'],
    ['--color-warning-soft', 'Warning soft'], ['--color-danger', 'Danger'], ['--color-danger-soft', 'Danger soft'],
  ] },
  { title: 'Neutrals', note: 'Clean greys. No cream, beige or yellow.', items: [
    ['--color-bg', 'Page background'], ['--color-surface', 'Surface'], ['--color-surface-muted', 'Surface muted'],
    ['--color-text', 'Text'], ['--color-text-muted', 'Text muted'], ['--color-text-subtle', 'Text subtle'],
  ] },
];

// Text and background pairs the site uses, with their contrast. 4.5 is the minimum for text (WCAG AA).
const pairings: { bg: string; fg: string; label: string; ratio: string }[] = [
  { bg: '--color-primary', fg: '--color-primary-contrast', label: 'Primary button', ratio: '8.1' },
  { bg: '--color-surface', fg: '--color-primary', label: 'Outline button, links', ratio: '8.1' },
  { bg: '--color-deep', fg: '--color-on-deep', label: 'Dark sections, footer', ratio: '16.7' },
  { bg: '--color-on-deep', fg: '--color-deep', label: 'Inverse button on dark', ratio: '16.7' },
  { bg: '--color-accent', fg: '--color-accent-ink', label: '"New" pill, coupon', ratio: '6.1' },
  { bg: '--color-accent-soft', fg: '--color-text-on-tint', label: 'Coral panels', ratio: '8.7' },
  { bg: '--color-success-soft', fg: '--color-success', label: 'Paid, delivered', ratio: '4.7' },
  { bg: '--color-warning-soft', fg: '--color-warning-ink', label: 'Unpaid, out for delivery', ratio: '7.6' },
  { bg: '--color-danger-soft', fg: '--color-danger', label: 'Failed, cancelled', ratio: '4.7' },
  { bg: '--color-danger', fg: '--color-on-deep', label: 'Delete button', ratio: '5.4' },
];
const borders: [string, string][] = [
  ['--color-border-subtle', 'Subtle: image wells, list dividers'], ['--color-border', 'Default: cards, panels, header'],
  ['--color-border-strong', 'Strong: inputs, outlined icon buttons'], ['--color-primary-line', 'Primary line: red tinted panels'],
  ['--color-accent-line', 'Accent line: coral tinted panels'],
];
const type: [string, string, string][] = [
  ['--fs-display', 'Display', 'Hero headline'], ['--fs-h1', 'H1', 'Page titles'], ['--fs-3xl', '3XL 30', 'Feature headings'],
  ['--fs-2xl', '2XL 24', 'Section headings'], ['--fs-xl', 'XL 20', 'Card titles'], ['--fs-lg', 'LG 18', 'Lead text'],
  ['--fs-md', 'MD 16', 'Body'], ['--fs-sm', 'SM 14', 'Secondary, controls'], ['--fs-xs', 'XS 12', 'Meta, captions'],
];
const space = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16];
const radii: [string, string][] = [['--radius-xs', 'XS 4 tags'], ['--radius-sm', 'SM 6 menu items'], ['--radius-md', 'MD 10 tiles, inputs'],
  ['--radius-lg', 'LG 16 cards'], ['--radius-xl', 'XL 22 feature blocks'], ['--radius-pill', 'Pill buttons, chips']];
const shadows: [string, string][] = [['--shadow-none', 'None: default, surfaces use borders'], ['--shadow-sm', 'SM: hover lift, sticky header'],
  ['--shadow-md', 'MD: popovers, menus'], ['--shadow-lg', 'LG: drawers, dialogs']];

export function DesignSystem() {
  const [qty, setQty] = useState(2);
  const [size, setSize] = useState('a');
  const sample = products.find((p) => p.image) ?? products[0];
  return (
    <div className="ds">
      <p className="eyebrow">Goldenshak Farms</p>
      <h1 className="page-title">Design system</h1>
      <p className="muted ds-lead">Tokens and components used across the store. Change values in <code>src/theme/tokens.css</code>; never hard-code colours, sizes or borders in pages.</p>

      <section className="section">
        <SectionHeader title="Colour" subtitle="Brand palette from the logo, plus status and neutrals." />
        {colorGroups.map((g) => (
          <div key={g.title} className="ds-group">
            <div className="ds-sub">{g.title}</div>
            <p className="muted text-sm">{g.note}</p>
            <div className="ds-swatches">
              {g.items.map(([v, n]) => (
                <div key={v} className="ds-swatch"><i style={{ background: `var(${v})` }} /><strong>{n}</strong><code>{v}</code></div>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className="section">
        <SectionHeader title="Colour pairings" subtitle="Use these text-on-background combinations. All pass WCAG AA for text." />
        <div className="ds-pairs">
          {pairings.map((p) => (
            <div key={p.label} className="ds-pair" style={{ background: `var(${p.bg})`, color: `var(${p.fg})` }}>
              <strong>{p.label}</strong><span>{p.ratio}:1</span>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <SectionHeader title="Borders" subtitle="Every surface has a 1px hairline. Selected options use 1.5px." />
        <div className="ds-grid">
          {borders.map(([v, n]) => (
            <div key={v} className="ds-border" style={{ borderColor: `var(${v})` }}><strong>{n}</strong><code>{v}</code></div>
          ))}
        </div>
      </section>

      <section className="section">
        <SectionHeader title="Typography" subtitle="Outfit for headings, Plus Jakarta Sans for text." />
        <Card>
          {type.map(([v, n, use]) => (
            <div key={v} className="ds-type">
              <span className="ds-type-meta"><strong>{n}</strong><code>{v}</code><em>{use}</em></span>
              <span style={{ fontSize: `var(${v})`, fontFamily: v === '--fs-md' || v === '--fs-sm' || v === '--fs-xs' ? 'var(--font-sans)' : 'var(--font-display)', fontWeight: 700 }}>
                Fresh from our farm
              </span>
            </div>
          ))}
        </Card>
      </section>

      <section className="section ds-two">
        <div>
          <SectionHeader title="Spacing" subtitle="4px grid. Use --space-N." />
          <Card>
            {space.map((n) => (
              <div key={n} className="ds-space"><code>--space-{n}</code><i style={{ width: `var(--space-${n})` }} /></div>
            ))}
          </Card>
        </div>
        <div>
          <SectionHeader title="Radius and elevation" subtitle="Flat surfaces; shadows only on floating layers." />
          <div className="ds-grid">
            {radii.map(([v, n]) => <div key={v} className="ds-radius" style={{ borderRadius: `var(${v})` }}><code>{n}</code></div>)}
            {shadows.map(([v, n]) => <div key={v} className="ds-radius" style={{ boxShadow: `var(${v})` }}><code>{n}</code></div>)}
          </div>
        </div>
      </section>

      <section className="section">
        <SectionHeader title="Buttons" subtitle="Pill shaped. Heights 32, 40 and 48px. One primary button per screen or panel." />
        <Card>
          <div className="ds-btn-table">
            {([
              ['primary', 'Primary', 'The main action: Add to cart, Place order, Save'],
              ['outline', 'Outline', 'A second, still important action: Log in, View details'],
              ['secondary', 'Secondary', 'Neutral actions in tools and forms: Export, Filters'],
              ['ghost', 'Ghost', 'Quiet actions: Cancel, Continue shopping'],
              ['danger', 'Danger', 'Only for deleting or cancelling something'],
            ] as const).map(([v, n, use]) => (
              <div key={v} className="ds-btn-row">
                <Button variant={v}>{n}</Button>
                <Button variant={v} disabled>{n}</Button>
                <span className="muted text-sm">{use}</span>
              </div>
            ))}
            <div className="ds-btn-row">
              <button type="button" className="btn btn-ghost danger">Delete</button>
              <span />
              <span className="muted text-sm">Quiet destructive action, e.g. Delete in a product's header</span>
            </div>
          </div>
          <p className="muted text-sm mt-4">Hover darkens or tints the button, pressing nudges it down 1px, keyboard focus shows a red ring, and disabled buttons fade to half strength.</p>
        </Card>
        <div className="ds-dark">
          <Button variant="inverse">Inverse</Button>
          <Button variant="inverse" disabled>Inverse</Button>
          <span className="text-sm">On deep maroon or photos, use Inverse (white) as the main action. Focus shows a white ring.</span>
        </div>
        <Card className="ds-row">
          <Button size="sm">Small</Button>
          <Button>Medium</Button>
          <Button size="lg">Large <ArrowRight size={18} /></Button>
          <IconButton label="Previous"><ChevronLeft size={18} /></IconButton>
          <IconButton label="Next"><ChevronRight size={18} /></IconButton>
          <button className="add-fab ds-static" aria-label="Add"><Plus size={22} /></button>
        </Card>
      </section>

      <section className="section">
        <SectionHeader title="Forms" subtitle="48px controls, strong border, red focus ring." />
        <Card>
          <div className="form-grid">
            <Field label="Full name"><input placeholder="Ada Obi" /></Field>
            <Field label="State" hint="Choose where we should deliver."><select><option>Lagos</option><option>Ogun</option></select></Field>
            <Field label="Delivery notes" className="full"><textarea placeholder="Landmark, gate code…" /></Field>
          </div>
          <div className="ds-sub">Option cards</div>
          <div className="size-grid">
            {[['a', '1 kg', '₦4,500'], ['b', '5 kg', '₦21,000'], ['c', 'Crate', '₦58,000']].map(([id, l, p]) => (
              <label key={id} className={`size ${size === id ? 'on' : ''}`}>
                <input type="radio" name="ds-size" checked={size === id} onChange={() => setSize(id)} />
                <span>{l}</span><strong>{p}</strong>
              </label>
            ))}
          </div>
          <div className="ds-sub">Stepper</div>
          <div className="ds-row"><div style={{ width: 160 }}><Stepper value={qty} onChange={setQty} min={1} /></div><Stepper value={qty} onChange={setQty} min={1} small /></div>
        </Card>
      </section>

      <section className="section ds-two">
        <div>
          <SectionHeader title="Badges, tags and chips" />
          <Card className="ds-row">
            {['In Season', 'Off Season', 'New', 'Bestseller'].map((b) => (
              <span key={b} className="ds-badge"><span className={`badge ${b.toLowerCase().replace(' ', '-')}`}>{b}</span></span>
            ))}
            <span className="pill-new">New</span>
            <Tag>Organic</Tag>
            <Chip>In stock <X size={14} /></Chip>
          </Card>
        </div>
        <div>
          <SectionHeader title="Product card" />
          <div className="ds-product"><ProductCard product={sample} /></div>
        </div>
      </section>
    </div>
  );
}
