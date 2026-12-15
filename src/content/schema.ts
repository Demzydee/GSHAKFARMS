/*
 * A tiny form-schema language shared by the admin panel and the server.
 *
 * Each editable thing on the site (a product, the hero, the footer, a policy page…) is described once as a list of
 * fields. The admin panel renders its forms from these descriptions, and the server validates every save against
 * the same descriptions, so the two can't drift apart.
 */

export type Option = { value: string; label: string };
/** Options that come from live data rather than a fixed list. */
export type OptionSource = 'categories' | 'topCategories' | 'icons' | 'tints' | 'policies';

interface Base {
  key: string;
  label: string;
  hint?: string;
  required?: boolean;
  /** Lay this field out at full width in two-column forms. */
  wide?: boolean;
  /** Kept and validated, but not shown in the admin form (e.g. internal codes). */
  hidden?: boolean;
}

export type FieldDef =
  | (Base & { type: 'text' | 'textarea'; max?: number; rows?: number; placeholder?: string })
  | (Base & { type: 'link'; placeholder?: string })
  | (Base & { type: 'number'; min?: number; max?: number; step?: number; money?: boolean })
  | (Base & { type: 'boolean' })
  | (Base & { type: 'date' })
  | (Base & { type: 'select'; options?: Option[]; source?: OptionSource; allowEmpty?: boolean })
  | (Base & { type: 'multiselect'; options?: Option[]; source?: OptionSource })
  | (Base & { type: 'image' })
  | (Base & { type: 'strings'; placeholder?: string })
  | (Base & { type: 'group'; fields: FieldDef[] })
  | (Base & { type: 'list'; fields: FieldDef[]; itemName: string; titleKey?: string; max?: number })
  | (Base & { type: 'blocks'; kinds: Record<string, { label: string; description?: string; fields: FieldDef[] }>; itemName: string });

export type Schema = FieldDef[];
type Obj = Record<string, unknown>;

export class ValidationError extends Error {
  path: string;
  constructor(path: string, message: string) {
    super(`${path}: ${message}`);
    this.path = path;
  }
}

const SAFE_LINK = /^(\/(?!\/)|https?:\/\/|mailto:|tel:|#)/i;
const IMAGE_REF = /^[a-z0-9][a-z0-9\-/]{0,120}$/;

function str(v: unknown) {
  return typeof v === 'string' ? v.trim() : v == null ? '' : String(v).trim();
}

function field(f: FieldDef, v: unknown, path: string): unknown {
  const p = `${path}${f.label}`;
  const need = (ok: boolean) => {
    if (f.required && !ok) throw new ValidationError(p, 'is required');
  };
  switch (f.type) {
    case 'text':
    case 'textarea': {
      const s = str(v);
      const max = f.max ?? (f.type === 'text' ? 300 : 20000);
      if (s.length > max) throw new ValidationError(p, `must be ${max} characters or fewer`);
      need(!!s);
      return s;
    }
    case 'link': {
      const s = str(v);
      need(!!s);
      if (s && !SAFE_LINK.test(s)) throw new ValidationError(p, 'must start with /, https://, mailto: or tel:');
      return s;
    }
    case 'image': {
      const s = str(v);
      need(!!s);
      if (s && !IMAGE_REF.test(s)) throw new ValidationError(p, 'is not a valid image');
      return s;
    }
    case 'date': {
      const s = str(v);
      need(!!s);
      if (s && Number.isNaN(Date.parse(s))) throw new ValidationError(p, 'is not a valid date');
      return s;
    }
    case 'number': {
      if ((v === '' || v == null) && !f.required) return f.min ?? 0;
      const n = typeof v === 'number' ? v : Number(v);
      if (!Number.isFinite(n)) throw new ValidationError(p, 'must be a number');
      if (f.min != null && n < f.min) throw new ValidationError(p, `must be at least ${f.min}`);
      if (f.max != null && n > f.max) throw new ValidationError(p, `must be at most ${f.max}`);
      return n;
    }
    case 'boolean':
      return v === true || v === 'true';
    case 'select': {
      const s = str(v);
      if (!s) {
        need(false);
        return '';
      }
      if (f.options && !f.options.some((o) => o.value === s)) throw new ValidationError(p, 'is not one of the choices');
      if (!f.options && s.length > 80) throw new ValidationError(p, 'is too long');
      return s;
    }
    case 'multiselect':
    case 'strings': {
      const arr = Array.isArray(v) ? v.map(str).filter(Boolean) : [];
      need(arr.length > 0);
      if (arr.length > 100) throw new ValidationError(p, 'has too many entries');
      if (f.type === 'multiselect' && f.options) {
        const bad = arr.find((s) => !f.options!.some((o) => o.value === s));
        if (bad) throw new ValidationError(p, `“${bad}” is not one of the choices`);
      }
      return [...new Set(arr.map((s) => s.slice(0, 120)))];
    }
    case 'group':
      return object(f.fields, v, `${p} › `);
    case 'list': {
      const arr = Array.isArray(v) ? v : [];
      if (arr.length > (f.max ?? 200)) throw new ValidationError(p, `can have at most ${f.max ?? 200} entries`);
      need(arr.length > 0);
      return arr.map((item, i) => object(f.fields, item, `${p} › ${f.itemName} ${i + 1} › `));
    }
    case 'blocks': {
      const arr = Array.isArray(v) ? v : [];
      if (arr.length > 60) throw new ValidationError(p, 'has too many sections');
      return arr.map((item, i) => {
        const o = (item ?? {}) as Obj;
        const kind = str(o.kind);
        const def = f.kinds[kind];
        if (!def) throw new ValidationError(`${p} › ${f.itemName} ${i + 1}`, 'has an unknown type');
        const id = str(o.id).replace(/[^a-z0-9-]/gi, '').slice(0, 40) || `${kind}-${i + 1}`;
        return { id, kind, enabled: o.enabled !== false, ...object(def.fields, o, `${p} › ${def.label} › `) };
      });
    }
  }
}

function object(fields: Schema, v: unknown, path: string): Obj {
  const src = (v && typeof v === 'object' ? v : {}) as Obj;
  const out: Obj = {};
  for (const f of fields) out[f.key] = field(f, src[f.key], path);
  return out;
}

/** Checks and cleans a value against a schema. Unknown keys are dropped. Throws ValidationError. */
export function validate<T = Obj>(schema: Schema, value: unknown): T {
  return object(schema, value, '') as T;
}

/** An empty value for a schema: used when adding a new list item or section. */
export function emptyOf(fields: Schema): Obj {
  const out: Obj = {};
  for (const f of fields) {
    switch (f.type) {
      case 'number': out[f.key] = f.min ?? 0; break;
      case 'boolean': out[f.key] = false; break;
      case 'multiselect': case 'strings': case 'list': case 'blocks': out[f.key] = []; break;
      case 'group': out[f.key] = emptyOf(f.fields); break;
      case 'select': out[f.key] = f.options && !f.allowEmpty ? f.options[0]?.value ?? '' : ''; break;
      default: out[f.key] = '';
    }
  }
  return out;
}

export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 80);
