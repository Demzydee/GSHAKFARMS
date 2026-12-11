import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { Schema } from '../../content/schema';
import { SchemaForm } from '../form/SchemaForm';

/** A form in a dialog, for short records such as categories and coupons. */
export function EditDialog({ title, schema, initial, onClose, onSave, saving, error, lock }: {
  title: string; schema: Schema; initial: Record<string, unknown>; onClose: () => void; onSave: (v: Record<string, unknown>) => void;
  saving: boolean; error?: string; lock?: string[];
}) {
  const [value, setValue] = useState(initial);
  const fields = schema.map((f) => (lock?.includes(f.key) ? { ...f, hidden: true } : f));
  return (
    <Dialog.Root open onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className="af-dialog" aria-describedby={undefined}>
          <div className="af-dialog-head">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close className="icon-btn" aria-label="Close"><X size={18} /></Dialog.Close>
          </div>
          <form className="af-dialog-body" onSubmit={(e) => { e.preventDefault(); onSave(value); }}>
            <SchemaForm schema={fields} value={value} onChange={setValue} />
            {error && <p className="error" role="alert">{error}</p>}
            <div className="af-dialog-foot">
              <Dialog.Close className="btn btn-ghost" type="button">Cancel</Dialog.Close>
              <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
