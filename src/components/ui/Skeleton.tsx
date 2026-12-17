interface Props {
  width?: string | number;
  height?: string | number;
  radius?: number;
  className?: string;
}

export function Skeleton({ width = '100%', height = 16, radius = 8, className = '' }: Props) {
  return <div className={`skeleton ${className}`} style={{ width, height, borderRadius: radius }} />;
}

export function MovieCardSkeleton() {
  return (
    <div className="movie-card movie-card--skeleton">
      <Skeleton height="auto" radius={16} className="skeleton--poster" />
      <Skeleton width="80%" height={16} />
      <Skeleton width="40%" height={12} />
    </div>
  );
}

export function MovieGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className="movie-grid">
      {Array.from({ length: count }, (_, i) => (
        <MovieCardSkeleton key={i} />
      ))}
    </div>
  );
}
