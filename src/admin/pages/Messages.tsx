import { useState } from 'react';
import { Download } from 'lucide-react';
import { api, useEnquiries, useSave, useSubscribers } from '../api';
import { Loading, PageHead, when } from './common';

const INTERESTS: Record<string, string> = { slaughter: 'Slaughtering days', newsletter: 'Newsletter' };
const TOPICS: Record<string, string> = { order: 'Order', wholesale: 'Wholesale', 'farm-inputs': 'Farm inputs', partnership: 'Partnership', other: 'Other' };

export function Messages() {
  const [tab, setTab] = useState<'messages' | 'subscribers'>('messages');
  const enquiries = useEnquiries();
  const subs = useSubscribers();
  const mark = useSave((v: { id: string; handled: boolean }) => api(`/enquiries/${v.id}`, { method: 'PATCH', json: { handled: v.handled } }), ['admin', 'enquiries']);
  const csv = () => {
    const rows = ['email,phone,updates,subscribed', ...(subs.data ?? []).map((s) =>
      [s.email ?? '', s.phone ?? '', `"${s.interests.map((i) => INTERESTS[i] ?? i).join('; ')}"`, s.created_at].join(','))].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([rows], { type: 'text/csv' }));
    a.download = 'goldenshak-subscribers.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <>
      <PageHead title="Messages" intro="Messages from the contact form, and sign-ups for slaughtering-day updates and the newsletter."
        actions={tab === 'subscribers' && <button className="btn btn-secondary btn-sm" onClick={csv}><Download size={14} /> Download list</button>} />
      <div className="af-tabs ad-tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'messages'} className={tab === 'messages' ? 'on' : ''} onClick={() => setTab('messages')}>
          Contact messages ({enquiries.data?.filter((e) => !e.handled).length ?? 0} new)
        </button>
        <button role="tab" aria-selected={tab === 'subscribers'} className={tab === 'subscribers' ? 'on' : ''} onClick={() => setTab('subscribers')}>
          Subscribers ({subs.data?.length ?? 0})
        </button>
      </div>
      {tab === 'messages' ? (enquiries.isPending ? <Loading /> : (
        <div className="ad-messages">
          {enquiries.data?.map((e) => (
            <article key={e.id} className={`card ad-message ${e.handled ? 'done' : ''}`}>
              <header>
                <div><strong>{e.name}</strong> <span className="tag">{TOPICS[e.topic] ?? e.topic}</span></div>
                <time className="muted text-sm">{when(e.createdAt)} · {e.id}</time>
              </header>
              <p className="pre-line">{e.message}</p>
              <footer>
                <a className="link" href={`mailto:${e.email}?subject=${encodeURIComponent(`Re: your message (${e.id})`)}`}>{e.email}</a>
                {e.phone && <a className="link" href={`tel:${e.phone}`}>{e.phone}</a>}
                <label className="af-switch compact"><input type="checkbox" checked={e.handled} onChange={() => mark.mutate({ id: e.id, handled: !e.handled })} /><span className="af-switch-track" aria-hidden />Dealt with</label>
              </footer>
            </article>
          ))}
          {!enquiries.data?.length && <p className="muted">No messages yet.</p>}
        </div>
      )) : (subs.isPending ? <Loading /> : (
        <div className="card ad-table-card">
          <table className="ad-table">
            <thead><tr><th>Email or phone</th><th>Updates</th><th>Subscribed</th></tr></thead>
            <tbody>
              {subs.data?.map((s) => (
                <tr key={s.id}>
                  <td>{s.email ? <a className="link" href={`mailto:${s.email}`}>{s.email}</a> : <a className="link" href={`tel:${s.phone}`}>{s.phone}</a>}</td>
                  <td>{s.interests.map((i) => INTERESTS[i] ?? i).join(', ')}</td>
                  <td>{when(s.created_at)}</td>
                </tr>
              ))}
              {!subs.data?.length && <tr><td colSpan={3} className="muted">No subscribers yet.</td></tr>}
            </tbody>
          </table>
        </div>
      ))}
    </>
  );
}
