/*
 * Renders an edit form from a field schema (src/content/editors.ts). Every content screen in the admin panel uses this,
 * so a new editable field only needs adding to the schema.
 */
import { useId, useRef, useState, type ReactNode } from 'react';
import * as Popover from '@radix-ui/react-popover';
import { ArrowDown, ArrowUp, ChevronDown, Copy, Eye, EyeOff, Plus, Trash2, X } from 'lucide-react';
import { emptyOf, type FieldDef, type Option, type Schema } from '../../content/schema';
import { CatalogIcon, iconNames, type IconName } from '../../ui/icons';
import { useAdminCategories } from '../api';
import { topLevel, treeOrder } from '../../utils/categories';
import { ImageField } from './ImagePicker';

type Obj = Record<string, unknown>;
const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

export function SchemaForm({ schema, value, onChange }: { schema: Schema; value: Obj; onChange: (v: Obj) => void }) {
  return (
    <div className="af-grid">
      {schema.filter((f) => !f.hidden).map((f) => (
        <FieldView key={f.key} f={f} value={value[f.key]} onChange={(v) => onChange({ ...value, [f.key]: v })} />
      ))}
    </div>
  );
}

function useOptions(f: { options?: Option[]; source?: string }): Option[] {
  const cats = useAdminCategories();
  if (f.options) return f.options;
  if (f.source === 'categories') {
    const all = cats.data ?? [];
    return treeOrder(all).map((c) => ({ value: c.id, label: c.parentId ? `${all.find((t) => t.id === c.parentId)?.name ?? ''} › ${c.name}` : c.name }));
  }
  if (f.source === 'topCategories') return topLevel(cats.data ?? []).map((c) => ({ value: c.id, label: c.name }));
  if (f.source === 'icons') return iconNames.map((n) => ({ value: n, label: n.replace(/-/g, ' ') }));
  return [];
}

function Labelled({ f, id, children, as = 'label' }: { f: FieldDef; id?: string; children: ReactNode; as?: 'label' | 'legend' }) {
  const wide = f.wide || ['textarea', 'list', 'blocks', 'group', 'image', 'strings', 'multiselect'].includes(f.type);
  return (
    <div className={cx('field af-field', wide && 'af-wide')}>
      {as === 'label' ? <label htmlFor={id}>{f.label}{f.required && <span className="af-req" aria-hidden> *</span>}</label>
        : <span className="af-label">{f.label}{f.required && <span className="af-req" aria-hidden> *</span>}</span>}
      {children}
      {f.hint && <p className="hint">{f.hint}</p>}
    </div>
  );
}

function FieldView({ f, value, onChange }: { f: FieldDef; value: unknown; onChange: (v: unknown) => void }) {
  const id = useId();
  const str = typeof value === 'string' ? value : value == null ? '' : String(value);
  switch (f.type) {
    case 'text':
    case 'link':
      return <Labelled f={f} id={id}><input id={id} value={str} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} maxLength={f.type === 'text' ? f.max ?? 300 : 500} /></Labelled>;
    case 'textarea':
      return <Labelled f={f} id={id}><textarea id={id} value={str} rows={f.rows ?? 3} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} /></Labelled>;
    case 'date':
      return <Labelled f={f} id={id}><input id={id} type="date" value={str.slice(0, 10)} onChange={(e) => onChange(e.target.value)} /></Labelled>;
    case 'number':
      return (
        <Labelled f={f} id={id}>
          <div className={cx('af-number', f.money && 'money')}>
            {f.money && <span aria-hidden>₦</span>}
            <input id={id} type="number" inputMode="decimal" value={value === '' || value == null ? '' : Number(value)} min={f.min} max={f.max} step={f.step ?? 1}
              onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))} />
          </div>
        </Labelled>
      );
    case 'boolean':
      return (
        <div className={cx('af-field af-check', f.wide && 'af-wide')}>
          <label className="af-switch">
            <input type="checkbox" checked={value === true} onChange={(e) => onChange(e.target.checked)} />
            <span className="af-switch-track" aria-hidden />
            {f.label}
          </label>
          {f.hint && <p className="hint">{f.hint}</p>}
        </div>
      );
    case 'select':
      return f.source === 'icons'
        ? <Labelled f={f} as="legend"><IconSelect value={str} onChange={onChange} allowEmpty={f.allowEmpty || !f.required} /></Labelled>
        : <Labelled f={f} id={id}><Select id={id} f={f} value={str} onChange={onChange} /></Labelled>;
    case 'multiselect':
      return <Labelled f={f} as="legend">{f.source === 'icons' ? <IconMulti value={value as string[]} onChange={onChange} /> : <ChipMulti f={f} value={value as string[]} onChange={onChange} />}</Labelled>;
    case 'strings':
      return <Labelled f={f} as="legend"><Strings value={(value as string[]) ?? []} onChange={onChange} placeholder={f.placeholder} /></Labelled>;
    case 'image':
      return <Labelled f={f} as="legend"><ImageField value={str} onChange={onChange} /></Labelled>;
    case 'group':
      return (
        <fieldset className="af-group af-wide">
          <legend>{f.label}</legend>
          {f.hint && <p className="hint">{f.hint}</p>}
          <SchemaForm schema={f.fields} value={(value as Obj) ?? {}} onChange={onChange} />
        </fieldset>
      );
    case 'list':
      return <Labelled f={f} as="legend"><ListField f={f} value={(value as Obj[]) ?? []} onChange={onChange} /></Labelled>;
    case 'blocks':
      return <Labelled f={f} as="legend"><BlocksField f={f} value={(value as Obj[]) ?? []} onChange={onChange} /></Labelled>;
  }
}

function Select({ id, f, value, onChange }: { id: string; f: Extract<FieldDef, { type: 'select' }>; value: string; onChange: (v: string) => void }) {
  const options = useOptions(f);
  const known = options.some((o) => o.value === value);
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
      {(f.allowEmpty || !value) && <option value="">{f.allowEmpty ? 'None' : 'Choose…'}</option>}
      {value && !known && <option value={value}>{value}</option>}
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

function ChipMulti({ f, value = [], onChange }: { f: Extract<FieldDef, { type: 'multiselect' }>; value: string[]; onChange: (v: string[]) => void }) {
  const options = useOptions(f);
  const toggle = (v: string) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  return (
    <div className="af-chips" role="group">
      {options.map((o) => (
        <button type="button" key={o.value} className={cx('af-chip', value.includes(o.value) && 'on')} aria-pressed={value.includes(o.value)} onClick={() => toggle(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function IconSelect({ value, onChange, allowEmpty }: { value: string; onChange: (v: string) => void; allowEmpty?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger className="af-icon-trigger" type="button">
        {value ? <><CatalogIcon name={value as IconName} size={20} /> {value.replace(/-/g, ' ')}</> : <span className="muted">No icon</span>}
        <ChevronDown size={14} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className="options-pop af-icon-pop" align="start" sideOffset={6}>
          <div className="af-icon-grid">
            {allowEmpty && <button type="button" className={cx(!value && 'on')} onClick={() => { onChange(''); setOpen(false); }} title="No icon"><X size={18} /></button>}
            {iconNames.map((n) => (
              <button type="button" key={n} title={n} aria-label={n} className={cx(value === n && 'on')} onClick={() => { onChange(n); setOpen(false); }}>
                <CatalogIcon name={n} size={20} />
              </button>
            ))}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function IconMulti({ value = [], onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="af-icon-grid inline">
      {iconNames.map((n) => {
        const on = value.includes(n);
        return (
          <button type="button" key={n} title={n} aria-label={n} aria-pressed={on} className={cx(on && 'on')}
            onClick={() => onChange(on ? value.filter((x) => x !== n) : [...value, n])}>
            <CatalogIcon name={n} size={20} />
            {on && <span className="af-icon-n">{value.indexOf(n) + 1}</span>}
          </button>
        );
      })}
    </div>
  );
}

function Strings({ value, onChange, placeholder }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const [draft, setDraft] = useState('');
  const add = () => {
    const v = draft.trim();
    if (v && !value.includes(v)) onChange([...value, v]);
    setDraft('');
  };
  return (
    <div className="af-strings">
      {value.map((s, i) => (
        <span className="af-chip on" key={s}>
          <input className="af-chip-edit" value={s} aria-label={`Entry ${i + 1}`} size={Math.max(4, s.length)}
            onChange={(e) => onChange(value.map((x, j) => (j === i ? e.target.value : x)))} />
          <button type="button" aria-label={`Remove ${s}`} onClick={() => onChange(value.filter((_, j) => j !== i))}><X size={14} /></button>
        </span>
      ))}
      <span className="af-strings-add">
        <input value={draft} placeholder={placeholder ?? 'Add…'} onChange={(e) => setDraft(e.target.value)} aria-label="Add an entry"
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} onBlur={add} />
        <button type="button" className="btn btn-sm btn-secondary" onClick={add}><Plus size={14} /> Add</button>
      </span>
    </div>
  );
}

/** Stable keys for list items so open/closed state follows an item when it moves. */
function useKeys(length: number) {
  const keys = useRef<string[]>([]);
  const seq = useRef(0);
  while (keys.current.length < length) keys.current.push(`k${seq.current++}`);
  if (keys.current.length > length) keys.current.length = length;
  return {
    keys: keys.current,
    move: (from: number, to: number) => { const k = keys.current; [k[from], k[to]] = [k[to], k[from]]; },
    remove: (i: number) => { keys.current.splice(i, 1); },
    insert: (i: number) => { keys.current.splice(i, 0, `k${seq.current++}`); },
  };
}

function ItemCard({ title, subtitle, index, count, onMove, onRemove, onDuplicate, hidden, onToggleHidden, defaultOpen, children }: {
  title: string; subtitle?: string; index: number; count: number; onMove: (to: number) => void; onRemove: () => void; onDuplicate: () => void;
  hidden?: boolean; onToggleHidden?: () => void; defaultOpen?: boolean; children: ReactNode;
}) {
  const [open, setOpen] = useState(!!defaultOpen);
  return (
    <div className={cx('af-item', hidden && 'is-hidden', open && 'open')}>
      <div className="af-item-head">
        <button type="button" className="af-item-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          <ChevronDown size={16} className="af-caret" />
          <span className="af-item-title">{title || <em className="muted">Untitled</em>}</span>
          {subtitle && <span className="tag">{subtitle}</span>}
          {hidden && <span className="tag">Hidden</span>}
        </button>
        <div className="af-item-tools">
          {onToggleHidden && (
            <button type="button" className="icon-btn sm" onClick={onToggleHidden} aria-label={hidden ? 'Show on the site' : 'Hide from the site'} title={hidden ? 'Show on the site' : 'Hide from the site'}>
              {hidden ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          )}
          <button type="button" className="icon-btn sm" disabled={index === 0} onClick={() => onMove(index - 1)} aria-label="Move up" title="Move up"><ArrowUp size={16} /></button>
          <button type="button" className="icon-btn sm" disabled={index === count - 1} onClick={() => onMove(index + 1)} aria-label="Move down" title="Move down"><ArrowDown size={16} /></button>
          <button type="button" className="icon-btn sm" onClick={onDuplicate} aria-label="Duplicate" title="Duplicate"><Copy size={16} /></button>
          <button type="button" className="icon-btn sm danger" onClick={onRemove} aria-label="Remove" title="Remove"><Trash2 size={16} /></button>
        </div>
      </div>
      {open && <div className="af-item-body">{children}</div>}
    </div>
  );
}

function confirmRemove(what: string) {
  return window.confirm(`Remove this ${what}? You can still undo by leaving without saving.`);
}

function ListField({ f, value, onChange }: { f: Extract<FieldDef, { type: 'list' }>; value: Obj[]; onChange: (v: Obj[]) => void }) {
  const k = useKeys(value.length);
  const [fresh, setFresh] = useState<string>();
  const titleOf = (item: Obj, i: number) => {
    const t = f.titleKey ? String(item[f.titleKey] ?? '') : '';
    return t.split('\n').join(' ') || `${f.itemName[0].toUpperCase()}${f.itemName.slice(1)} ${i + 1}`;
  };
  const move = (i: number, to: number) => { k.move(i, to); const n = [...value]; [n[i], n[to]] = [n[to], n[i]]; onChange(n); };
  const remove = (i: number) => { if (!confirmRemove(f.itemName)) return; k.remove(i); onChange(value.filter((_, j) => j !== i)); };
  const insert = (i: number, item: Obj) => { k.insert(i); setFresh(k.keys[i]); const n = [...value]; n.splice(i, 0, item); onChange(n); };
  const full = f.max != null && value.length >= f.max;
  return (
    <div className="af-list">
      {value.map((item, i) => (
        <ItemCard key={k.keys[i]} title={titleOf(item, i)} index={i} count={value.length} defaultOpen={k.keys[i] === fresh || value.length === 1}
          onMove={(to) => move(i, to)} onRemove={() => remove(i)} onDuplicate={() => !full && insert(i + 1, structuredClone({ ...item, id: '' }))}>
          <SchemaForm schema={f.fields} value={item} onChange={(v) => onChange(value.map((x, j) => (j === i ? v : x)))} />
        </ItemCard>
      ))}
      {!value.length && <p className="muted af-empty">Nothing here yet.</p>}
      <button type="button" className="btn btn-outline btn-sm af-add" disabled={full} onClick={() => insert(value.length, emptyOf(f.fields))}>
        <Plus size={16} /> Add {f.itemName}
      </button>
    </div>
  );
}

function BlocksField({ f, value, onChange }: { f: Extract<FieldDef, { type: 'blocks' }>; value: Obj[]; onChange: (v: Obj[]) => void }) {
  const k = useKeys(value.length);
  const [fresh, setFresh] = useState<string>();
  const [adding, setAdding] = useState(false);
  const move = (i: number, to: number) => { k.move(i, to); const n = [...value]; [n[i], n[to]] = [n[to], n[i]]; onChange(n); };
  const remove = (i: number) => { if (!confirmRemove(f.itemName)) return; k.remove(i); onChange(value.filter((_, j) => j !== i)); };
  const insert = (i: number, item: Obj) => { k.insert(i); setFresh(k.keys[i]); const n = [...value]; n.splice(i, 0, item); onChange(n); };
  const newId = (kind: string) => `${kind}-${Math.random().toString(36).slice(2, 7)}`;
  return (
    <div className="af-list">
      {value.map((item, i) => {
        const def = f.kinds[String(item.kind)];
        if (!def) return null;
        const title = String(item.title ?? item.heading ?? '') || def.label;
        return (
          <ItemCard key={k.keys[i]} title={title} subtitle={def.label} index={i} count={value.length} defaultOpen={k.keys[i] === fresh}
            hidden={item.enabled === false} onToggleHidden={() => onChange(value.map((x, j) => (j === i ? { ...x, enabled: x.enabled === false } : x)))}
            onMove={(to) => move(i, to)} onRemove={() => remove(i)} onDuplicate={() => insert(i + 1, structuredClone({ ...item, id: newId(String(item.kind)) }))}>
            {def.description && <p className="hint af-kind-note">{def.description}</p>}
            <SchemaForm schema={def.fields} value={item} onChange={(v) => onChange(value.map((x, j) => (j === i ? v : x)))} />
          </ItemCard>
        );
      })}
      <Popover.Root open={adding} onOpenChange={setAdding}>
        <Popover.Trigger className="btn btn-outline btn-sm af-add" type="button"><Plus size={16} /> Add {f.itemName}</Popover.Trigger>
        <Popover.Portal>
          <Popover.Content className="options-pop af-kinds" align="start" sideOffset={6}>
            {Object.entries(f.kinds).map(([kind, def]) => (
              <button type="button" key={kind} onClick={() => { insert(value.length, { id: newId(kind), kind, enabled: true, ...emptyOf(def.fields) }); setAdding(false); }}>
                <strong>{def.label}</strong>
                {def.description && <span>{def.description}</span>}
              </button>
            ))}
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
