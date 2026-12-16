import { Link } from 'react-router-dom';
import { FileText, Home, Images, Inbox, Package, ReceiptText, Settings, Tag } from 'lucide-react';
import { useOverview } from '../api';
import { money } from '../../utils/format';
import { Loading, PageHead, when } from './common';

const SHORTCUTS = [
  { to: '/admin/products/new', icon: Package, title: 'Add a product', body: 'Name, photo, sizes and prices.' },
  { to: '/admin/content/home', icon: Home, title: 'Edit the home page', body: 'Hero slides, product rows, banners.' },
  { to: '/admin/coupons', icon: Tag, title: 'Create a coupon', body: 'Discount codes for checkout.' },
  { to: '/admin/photos', icon: Images, title: 'Upload photos', body: 'Use them anywhere on the site.' },
  { to: '/admin/pages', icon: FileText, title: 'Edit pages', body: 'About, FAQ, policies, contact.' },
  { to: '/admin/content/settings', icon: Settings, title: 'Store settings', body: 'Contact details, delivery fees.' },
];

export function Dashboard() {
  const { data, isPending } = useOverview();
  if (isPending || !data) return <Loading />;
  const stats = [
    { label: 'Products', value: data.products, note: `${data.outOfStock} out of stock · ${data.hiddenProducts} hidden`, to: '/admin/products' },
    { label: 'Orders waiting', value: data.pendingOrders, note: `${data.orders} orders in total · ${data.paidOrders} paid (${money(data.revenue)})`, to: '/admin/orders', icon: ReceiptText },
    { label: 'New messages', value: data.newMessages, note: `${data.subscribers} subscribers for updates`, to: '/admin/messages', icon: Inbox },
    { label: 'Categories', value: data.categories, note: 'Shown in the menu and shop', to: '/admin/categories' },
  ];
  return (
    <>
      <PageHead title="Overview" intro="Everything on the website can be changed from this panel. Changes go live as soon as you save." />
      <div className="ad-stats">
        {stats.map((s) => (
          <Link key={s.label} to={s.to} className="card ad-stat">
            <span className="muted text-sm">{s.label}</span>
            <strong>{s.value}</strong>
            <span className="muted text-sm">{s.note}</span>
          </Link>
        ))}
      </div>
      <div className="ad-two">
        <section className="card">
          <h2>Quick actions</h2>
          <div className="ad-shortcuts">
            {SHORTCUTS.map(({ to, icon: Icon, title, body }) => (
              <Link key={to} to={to} className="ad-shortcut">
                <span className="vp-icon"><Icon size={18} /></span>
                <span><strong>{title}</strong><span className="muted text-sm">{body}</span></span>
              </Link>
            ))}
          </div>
        </section>
        <section className="card">
          <h2>Recent changes</h2>
          {data.activity.length ? (
            <ul className="ad-activity">
              {data.activity.map((a, i) => <li key={i}><span><strong>{a.who}</strong> {a.action} {a.target}</span><time className="muted text-sm">{when(a.at)}</time></li>)}
            </ul>
          ) : <p className="muted">Nothing yet.</p>}
        </section>
      </div>
    </>
  );
}
