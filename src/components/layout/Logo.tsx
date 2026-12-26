import { Link } from 'react-router-dom';
import mark from '../../assets/logo.svg';

export function Logo() {
  return (
    <Link to="/" className="logo" aria-label="CineKG">
      <img src={mark} alt="" width={42} height={42} />
      <span>
        Cine<span className="logo__accent">KG</span>
      </span>
    </Link>
  );
}
