import { useState } from 'react';
import { Star } from 'lucide-react';

interface Props {
  value: number; // 0..5
  onChange?: (v: number) => void;
  size?: number;
}

// Звёздный рейтинг: только чтение или ввод (если передан onChange)
export function Rating({ value, onChange, size = 18 }: Props) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <div className={`rating ${onChange ? 'rating--input' : ''}`} onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={!onChange}
          aria-label={`${n}`}
          onMouseEnter={() => onChange && setHover(n)}
          onClick={() => onChange?.(n)}
        >
          <Star size={size} className={n <= Math.round(shown) ? 'star star--on' : 'star'} />
        </button>
      ))}
    </div>
  );
}

export function ScoreBadge({ score }: { score: number }) {
  const tone = score >= 7.5 ? 'good' : score >= 6 ? 'mid' : 'low';
  return <span className={`score score--${tone}`}>{score.toFixed(1)}</span>;
}
