import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

interface Props {
  children: ReactNode;
  link?: { to: string; label: string };
}

export function SectionTitle({ children, link }: Props) {
  return (
    <div className="section-title">
      <h2>{children}</h2>
      {link && (
        <Link to={link.to} className="link-arrow">
          {link.label} <ArrowRight size={16} />
        </Link>
      )}
    </div>
  );
}
