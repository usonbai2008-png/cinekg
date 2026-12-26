import { Link } from 'react-router-dom';

// Түндүк (верх юрты) и бобина с киноплёнкой. Фон прозрачный, цвет берётся из .logo__mark под тему
const DOTS = [[24, 4], [24, 44], [4, 24], [44, 24], [9.9, 9.9], [38.1, 9.9], [9.9, 38.1], [38.1, 38.1]];

export function Logo() {
  return (
    <Link to="/" className="logo" aria-label="CineKG">
      <svg className="logo__mark" viewBox="1 1 46 46" aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round">
          <circle cx={24} cy={24} r={15} />
          <path d="M12.5 14.5Q24 22 35.5 14.5M10 20Q24 27 38 20M12.5 33.5Q24 26 35.5 33.5M10 28Q24 21 38 28" />
        </g>
        {DOTS.map(([cx, cy]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={2.2} fill="currentColor" />)}
      </svg>
      <span>
        Cine<span className="logo__accent">KG</span>
      </span>
    </Link>
  );
}
