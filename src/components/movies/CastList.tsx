import { User } from 'lucide-react';
import type { CastMember } from '../../types';

export function CastList({ cast }: { cast: CastMember[] }) {
  return (
    <div className="cast">
      {cast.map((c) => (
        <div key={c.id} className="cast__item">
          {c.photo ? <img src={c.photo} alt={c.name} loading="lazy" /> : <span className="cast__ph"><User size={28} /></span>}
          <b>{c.name}</b>
          <span className="muted">{c.character}</span>
        </div>
      ))}
    </div>
  );
}
