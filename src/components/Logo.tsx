import { Link } from 'react-router-dom';
// Placeholder wordmark until the real GSHAK Farms logo is supplied.
export function Logo() {
  return (
    <Link to="/" className="logo" aria-label="GSHAK Farms home">
      <span className="logo-mark">🌿</span>
      <span>
        GSHAK Farms
        <small>Farm fresh · Farm supplies</small>
      </span>
    </Link>
  );
}
