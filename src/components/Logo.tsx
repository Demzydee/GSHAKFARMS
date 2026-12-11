import { Link } from 'react-router-dom';

/** Goldenshak "G" mark, rebuilt as vector from the brand logo. Inherits colour via currentColor. */
export function LogoMark({ size = 40, className = '' }: { size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeLinecap="round" aria-hidden>
      <path d="M44.68 8.16A27 27 0 0 1 58.98 32.94 M55.84 44.68A27 27 0 0 1 31.06 58.98 M19.32 55.84A27 27 0 0 1 5.02 31.06 M8.16 19.32A27 27 0 0 1 32.94 5.02" strokeWidth="6"/><path d="M47.50 32.00A15.5 15.5 0 1 1 39.75 18.58" strokeWidth="6"/><path d="M33 32H47.5" strokeWidth="6"/>
    </svg>
  );
}

export function Logo() {
  return (
    <Link to="/" className="logo" aria-label="Goldenshak Farms home">
      <LogoMark size={38} className="logo-mark" />
      <span className="logo-word">Goldenshak <span>farms</span></span>
    </Link>
  );
}
