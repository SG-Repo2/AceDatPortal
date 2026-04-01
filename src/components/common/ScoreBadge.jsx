/**
 * Displays a DAT score (200-600 scale) with color-coded badge.
 * Elite: 500+  |  Strong: 400-490  |  Average: 330-390  |  Weak: 200-320
 */
export function ScoreBadge({ score }) {
  if (score == null) return <span style={{ color: 'var(--text-muted)' }}>—</span>;

  const num = Number(score);
  let tier = 'weak';
  if (num >= 500) tier = 'elite';
  else if (num >= 400) tier = 'strong';
  else if (num >= 330) tier = 'average';

  return <span className={`score-badge score-badge--${tier}`}>{num}</span>;
}

/**
 * Trend indicator arrow with +/- value.
 */
export function TrendIndicator({ current, previous }) {
  if (current == null || previous == null) return null;
  const diff = current - previous;
  if (diff === 0) return <span className="card-stat__trend card-stat__trend--flat">—</span>;
  const direction = diff > 0 ? 'up' : 'down';
  const arrow = diff > 0 ? '↑' : '↓';
  return (
    <span className={`card-stat__trend card-stat__trend--${direction}`}>
      {arrow} {Math.abs(diff)}
    </span>
  );
}
