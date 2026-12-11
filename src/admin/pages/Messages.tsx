import { useState } from 'react';
import { Download } from 'lucide-react';
import { api, useEnquiries, useSave, useSubscribers } from '../api';
import { Loading, PageHead, when } from './common';

const TOPICS: Record<string, string> = { order: 'Order', wholesale: 'Wholesale', 'farm-inputs': 'Farm inputs', partnership: 'Partnership', other: 'Other' };

export function Messages() {
  const [tab, setTab] = useState<'messages' | 'subscribers'>('messages');
  const enquiries = useEnquiries();
  const subs = useSubscribers();
  const mark = useSave((v: { id: string; handled: boolean }) => api(`/enquiries/${v.id}`, { method: 'PATCH', json: { handled: v.handled } }), ['admin', 'enquiries']);
  const csv = () => {
    const rows = ['email,subscribed', ...(subs.data ?? []).map((s) => `${s.email},${s.created_at}`)].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([rows], { type: 'text/csv' }));
    a.download = 'goldenshak-subscribers.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <>
      <PageHead title="Messages" intro="Messages from the contact form and newsletter sign-ups."
        actions={tab === 'subscribers' && <button className="btn btn-secondary btn-sm" onClick={csv}><Download size={14} /> Download list</button>} />
      <div className="af-tabs ad-tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'messages'} className={tab === 'messages' ? 'on' : ''} onClick={() => setTab('messages')}>
          Contact messages ({enquiries.data?.filter((e) => !e.handled).length ?? 0} new)
        </button>
        <button role="tab" aria-selected={tab === 'subscribers'} className={tab === 'subscribers' ? 'on' : ''} onClick={() => setTab('subscribers')}>
          Newsletter ({subs.data?.length ?? 0})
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
            <thead><tr><th>Email</th><th>Subscribed</th></tr></thead>
            <tbody>
              {subs.data?.map((s) => <tr key={s.email}><td>{s.email}</td><td>{when(s.created_at)}</td></tr>)}
              {!subs.data?.length && <tr><td colSpan={2} className="muted">No subscribers yet.</td></tr>}
            </tbody>
          </table>
        </div>
      ))}
    </>
  );
}
