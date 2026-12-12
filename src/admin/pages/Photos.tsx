import { useState } from 'react';
import { Copy, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { copyText } from '../../utils/copy';
import { api, useMedia, useSave, type MediaItem } from '../api';
import { Thumb, UploadButton } from '../form/ImagePicker';
import { Loading, PageHead, when } from './common';

export function Photos() {
  const { data, isPending } = useMedia();
  const del = useSave((id: string) => api(`/media/${id}`, { method: 'DELETE' }), ['admin', 'media']);
  const alt = useSave((v: { id: string; alt: string }) => api(`/media/${v.id}`, { method: 'PATCH', json: { alt: v.alt } }), ['admin', 'media']);
  return (
    <>
      <PageHead title="Photos" intro="Upload photos once and pick them anywhere: products, categories, hero slides, banners and pages. Large phone photos are resized for you."
        actions={<UploadButton />} />
      {isPending ? <Loading /> : (
        <>
          <div className="ad-media-grid">
            {data?.uploads.map((m) => <MediaCard key={m.id} m={m} onDelete={() => window.confirm('Delete this photo? Anywhere it is used will show the product icon or no photo instead.') &&
              del.mutate(m.id, { onSuccess: () => toast.success('Photo deleted') })} onAlt={(v) => alt.mutate({ id: m.id, alt: v })} />)}
          </div>
          {!data?.uploads.length && <p className="muted">No uploads yet. The site’s built-in photos are still available in every photo picker.</p>}
        </>
      )}
    </>
  );
}

function MediaCard({ m, onDelete, onAlt }: { m: MediaItem; onDelete: () => void; onAlt: (v: string) => void }) {
  const [text, setText] = useState(m.alt);
  return (
    <div className="card ad-media">
      <Thumb image={m.ref} size={240} />
      <div className="ad-media-meta">
        <strong title={m.name}>{m.name}</strong>
        <span className="muted text-sm">{m.width}×{m.height} · {when(m.created_at)}</span>
        <input className="input" placeholder="Describe the photo" value={text} onChange={(e) => setText(e.target.value)} onBlur={() => text !== m.alt && onAlt(text)} aria-label="Describe the photo" />
        <div className="ad-row-actions">
          <button className="icon-btn sm" title="Copy photo link" aria-label="Copy photo link" onClick={() => { const url = new URL(`/api/media/${m.id}-1600.webp`, location.href).href; copyText(url).then((ok) => (ok ? toast.success('Link copied') : toast('Photo link', { description: url }))); }}><Copy size={16} /></button>
          <button className="icon-btn sm danger" title="Delete" aria-label="Delete photo" onClick={onDelete}><Trash2 size={16} /></button>
        </div>
      </div>
    </div>
  );
}
