/**
 * Skeleton loading placeholders.
 */
export function Skeleton({ variant = 'text', width, height, style }) {
  const variantClass = `skeleton skeleton--${variant}`;
  return (
    <div
      className={variantClass}
      style={{ width, height, ...style }}
    />
  );
}

/**
 * Skeleton card grid — for loading states on dashboard/list pages.
 */
export function SkeletonGrid({ count = 4, cardHeight = 120 }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} variant="card" height={cardHeight} />
      ))}
    </div>
  );
}
