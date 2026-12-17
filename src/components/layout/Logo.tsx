import { Link } from 'react-router-dom';
import { Clapperboard } from 'lucide-react';

export function Logo() {
  return (
    <Link to="/" className="logo" aria-label="CineKG">
      <span className="logo__icon">
        <Clapperboard size={20} />
      </span>
      <span>
        Cine<span className="logo__accent">KG</span>
      </span>
    </Link>
  );
}
