import { useEffect, useState, type ReactNode } from 'react';
import { Check, LoaderCircle, Save } from 'lucide-react';

/** Editable copy of a server value, with an "unsaved changes" flag and a browser warning before leaving. */
export function useDraft<T>(source: T | undefined) {
  const [draft, setDraft] = useState<T | undefined>(source);
  const [base, setBase] = useState<T | undefined>(source);
  if (source !== base) {
    // New data from the server (first load or after saving): start again from it.
    setBase(source);
    setDraft(source);
  }
  const dirty = draft !== undefined && JSON.stringify(draft) !== JSON.stringify(base);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  return { draft, setDraft, dirty, reset: () => setDraft(base) };
}

export function PageHead({ title, intro, actions }: { title: ReactNode; intro?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="ad-head">
      <div>
        <h1>{title}</h1>
        {intro && <p className="muted">{intro}</p>}
      </div>
      {actions && <div className="ad-head-actions">{actions}</div>}
    </div>
  );
}

/** Sticky bar at the bottom of an edit screen. */
export function SaveBar({ dirty, saving, onSave, onDiscard, error, extra }: {
  dirty: boolean; saving: boolean; onSave: () => void; onDiscard: () => void; error?: string; extra?: ReactNode;
}) {
  return (
    <div className={`ad-savebar ${dirty ? 'dirty' : ''}`} role="region" aria-label="Save changes">
      <div className="ad-savebar-status" aria-live="polite">
        {error ? <span className="error">{error}</span> : dirty ? 'You have unsaved changes.' : <span className="success"><Check size={16} /> All changes saved</span>}
      </div>
      {extra}
      <button type="button" className="btn btn-ghost" onClick={onDiscard} disabled={!dirty || saving}>Discard</button>
      <button type="button" className="btn btn-primary" onClick={onSave} disabled={!dirty || saving}>
        {saving ? <LoaderCircle size={16} className="spin" /> : <Save size={16} />} {saving ? 'Saving…' : 'Save changes'}
      </button>
    </div>
  );
}

export const when = (iso: string) =>
  new Date(iso).toLocaleString('en-NG', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Lagos' });

export function Loading() {
  return <div className="ad-loading"><LoaderCircle size={20} className="spin" /> Loading…</div>;
}
