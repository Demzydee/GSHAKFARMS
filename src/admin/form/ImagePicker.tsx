// Photo field and picker: choose an uploaded photo, one of the site's built-in photos, or upload a new one.
import { useRef, useState, type ChangeEvent } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { ImagePlus, Search, Upload, X } from 'lucide-react';
import { toast } from 'sonner';
import { srcSet } from '../../utils/img';
import { uploadPhoto, useMedia, useSave } from '../api';

export function Thumb({ image, size = 120 }: { image: string; size?: number }) {
  return <img className="af-thumb" {...srcSet(image, [400, 800])} sizes={`${size}px`} alt="" loading="lazy" decoding="async" />;
}

/** Upload button used by the picker and the Photos page. Accepts several files. */
export function UploadButton({ onUploaded, label = 'Upload photos', multiple = true }: { onUploaded?: (ref: string) => void; label?: string; multiple?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);
  const save = useSave(uploadPhoto, ['admin', 'media']);
  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])];
    e.target.value = '';
    setBusy(files.length);
    for (const f of files) {
      try {
        const { ref } = await save.mutateAsync(f);
        onUploaded?.(ref);
      } catch (err) {
        toast.error(`${f.name} wasn’t uploaded`, { description: (err as Error).message });
      }
      setBusy((n) => n - 1);
    }
  };
  return (
    <>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" multiple={multiple} hidden onChange={pick} />
      <button type="button" className="btn btn-primary" onClick={() => input.current?.click()} disabled={busy > 0}>
        <Upload size={16} /> {busy > 0 ? `Uploading ${busy}…` : label}
      </button>
    </>
  );
}

export function ImagePicker({ open, onOpenChange, onPick, current }: { open: boolean; onOpenChange: (o: boolean) => void; onPick: (ref: string) => void; current?: string }) {
  const { data, isPending } = useMedia();
  const [tab, setTab] = useState<'uploads' | 'bundled'>('uploads');
  const [q, setQ] = useState('');
  const choose = (ref: string) => { onPick(ref); onOpenChange(false); };
  const ql = q.trim().toLowerCase();
  const uploads = (data?.uploads ?? []).filter((m) => !ql || m.name.toLowerCase().includes(ql) || m.alt.toLowerCase().includes(ql));
  const bundled = (data?.bundled ?? []).filter((b) => !ql || b.includes(ql));
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className="af-dialog af-picker" aria-describedby={undefined}>
          <div className="af-dialog-head">
            <Dialog.Title>Choose a photo</Dialog.Title>
            <Dialog.Close className="icon-btn" aria-label="Close"><X size={18} /></Dialog.Close>
          </div>
          <div className="af-picker-bar">
            <div className="af-tabs" role="tablist">
              <button type="button" role="tab" aria-selected={tab === 'uploads'} className={tab === 'uploads' ? 'on' : ''} onClick={() => setTab('uploads')}>Your uploads</button>
              <button type="button" role="tab" aria-selected={tab === 'bundled'} className={tab === 'bundled' ? 'on' : ''} onClick={() => setTab('bundled')}>Built-in photos</button>
            </div>
            <label className="af-search"><Search size={16} /><input placeholder="Search photos" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search photos" /></label>
            <UploadButton multiple={false} label="Upload new" onUploaded={choose} />
          </div>
          <div className="af-picker-grid">
            {isPending && <p className="muted">Loading photos…</p>}
            {tab === 'uploads' && !isPending && !uploads.length && <p className="muted">No uploads yet. Use “Upload new” to add a photo from your computer or phone.</p>}
            {(tab === 'uploads' ? uploads.map((m) => ({ ref: m.ref, label: m.alt || m.name })) : bundled.map((b) => ({ ref: b, label: b.split('/').pop()!.replace(/-/g, ' ') })))
              .map((m) => (
                <button type="button" key={m.ref} className={`af-tile ${current === m.ref ? 'on' : ''}`} onClick={() => choose(m.ref)}>
                  <Thumb image={m.ref} size={160} />
                  <span>{m.label}</span>
                </button>
              ))}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function ImageField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="af-image">
      {value ? <Thumb image={value} /> : <div className="af-thumb empty"><ImagePlus size={28} /></div>}
      <div className="af-image-actions">
        <button type="button" className="btn btn-outline btn-sm" onClick={() => setOpen(true)}>{value ? 'Change photo' : 'Choose photo'}</button>
        {value && <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange('')}>Remove</button>}
      </div>
      <ImagePicker open={open} onOpenChange={setOpen} onPick={onChange} current={value} />
    </div>
  );
}
