import { Link } from 'react-router-dom';
import mark from '../../assets/logo.png';

export function Logo() {
  return (
    <Link to="/" className="logo" aria-label="CineKG">
      <img className="logo__mark" src={mark} alt="" width={38} height={38} />
      <span>
        Cine<span className="logo__accent">KG</span>
      </span>
    </Link>
  );
}
