import { ChevronLeft, ChevronRight } from 'lucide-react';

interface Props {
  page: number;
  totalPages: number;
  onChange: (p: number) => void;
}

// Возвращает страницы вида: 1 … 4 5 [6] 7 8 … 20
function range(page: number, total: number): (number | '…')[] {
  const out: (number | '…')[] = [];
  const from = Math.max(2, page - 2);
  const to = Math.min(total - 1, page + 2);
  out.push(1);
  if (from > 2) out.push('…');
  for (let i = from; i <= to; i++) out.push(i);
  if (to < total - 1) out.push('…');
  if (total > 1) out.push(total);
  return out;
}

export function Pagination({ page, totalPages, onChange }: Props) {
  if (totalPages <= 1) return null;
  return (
    <nav className="pagination" aria-label="pagination">
      <button className="page-btn" disabled={page === 1} onClick={() => onChange(page - 1)} aria-label="prev">
        <ChevronLeft size={18} />
      </button>
      {range(page, totalPages).map((p, i) =>
        p === '…' ? (
          <span key={`d${i}`} className="page-dots">…</span>
        ) : (
          <button key={p} className={`page-btn ${p === page ? 'page-btn--active' : ''}`} onClick={() => onChange(p)}>
            {p}
          </button>
        ),
      )}
      <button className="page-btn" disabled={page === totalPages} onClick={() => onChange(page + 1)} aria-label="next">
        <ChevronRight size={18} />
      </button>
    </nav>
  );
}
