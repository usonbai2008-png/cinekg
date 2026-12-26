import { Link } from 'react-router-dom';

// Логотип — билет в кино: вырезы по бокам и линия отрыва перед KG
export function Logo() {
  return (
    <Link to="/" className="logo" aria-label="CineKG">
      <span className="logo__ticket" aria-hidden="true">
        <span>Cine</span>
        <span className="logo__stub">KG</span>
      </span>
    </Link>
  );
}
