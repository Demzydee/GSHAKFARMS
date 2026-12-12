/*
 * Goldenshak UI primitives. Thin, typed wrappers over the design-system classes in src/styles/components.css,
 * so pages compose the same buttons, fields and surfaces instead of restyling them.
 * See docs/DESIGN_SYSTEM.md and the live reference at /design-system.
 */
import { Children, cloneElement, isValidElement, useId, type ButtonHTMLAttributes, type HTMLAttributes, type ReactElement, type ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';

type Variant = 'primary' | 'outline' | 'secondary' | 'ghost' | 'inverse' | 'danger';
type Size = 'sm' | 'md' | 'lg';
const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');
const btnClass = (variant: Variant, size: Size, block?: boolean, extra?: string) =>
  cx('btn', `btn-${variant}`, size !== 'md' && `btn-${size}`, block && 'btn-block', extra);

export function Button({ variant = 'primary', size = 'md', block, className, ...rest }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size; block?: boolean }) {
  return <button {...rest} className={btnClass(variant, size, block, className)} />;
}

export function ButtonLink({ variant = 'primary', size = 'md', block, className, ...rest }:
  LinkProps & { variant?: Variant; size?: Size; block?: boolean }) {
  return <Link {...rest} className={btnClass(variant, size, block, className)} />;
}

export function IconButton({ label, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button type="button" aria-label={label} {...rest} className={cx('icon-btn', className)}>{children}</button>;
}

export function Card({ tone, className, ...rest }: HTMLAttributes<HTMLDivElement> & { tone?: 'default' | 'flat' }) {
  return <div {...rest} className={cx('card', tone === 'flat' && 'card-flat', className)} />;
}

/** Labelled form control. Links the label (and hint) to the single child input, select or textarea. */
export function Field({ label, hint, className, children }: { label: string; hint?: string; className?: string; children: ReactElement }) {
  const id = useId();
  const child = Children.only(children);
  const control = isValidElement(child)
    ? cloneElement(child as ReactElement<{ id?: string; 'aria-describedby'?: string }>, { id, 'aria-describedby': hint ? `${id}-hint` : undefined })
    : child;
  return (
    <div className={cx('field', className)}>
      <label htmlFor={id}>{label}</label>
      {control}
      {hint && <p className="hint" id={`${id}-hint`}>{hint}</p>}
    </div>
  );
}

export function Chip({ children, className, ...rest }: HTMLAttributes<HTMLSpanElement>) {
  return <span {...rest} className={cx('chip', className)}>{children}</span>;
}

export function Tag({ children }: { children: ReactNode }) {
  return <span className="tag">{children}</span>;
}

export function SectionHeader({ title, subtitle, actions }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="section-head">
      <div>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="row-controls">{actions}</div>}
    </div>
  );
}
