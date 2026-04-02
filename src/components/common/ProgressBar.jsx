/**
 * Horizontal progress bar with optional label.
 * @param {{ value: number, max?: number, variant?: 'default'|'success'|'danger'|'warning', label?: string, showPercent?: boolean }} props
 */
export function ProgressBar({ value = 0, max = 100, variant = 'default', label, showPercent = false }) {
  const percent = Math.min(100, Math.max(0, (value / max) * 100));
  const fillClass = variant !== 'default' ? `progress-bar__fill--${variant}` : '';

  return (
    <div>
      {(label || showPercent) && (
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
          {label && <span style={{ fontSize: 12, color: 'var(--text-lo)' }}>{label}</span>}
          {showPercent && <span style={{ fontSize: 12, color: 'var(--text-mid)', fontWeight: 600 }}>{Math.round(percent)}%</span>}
        </div>
      )}
      <div className="progress-bar">
        <div
          className={`progress-bar__fill ${fillClass}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

/**
 * Completion ring (SVG-based circular progress).
 * @param {{ percent: number, size?: number, strokeWidth?: number, color?: string }} props
 */
export function CompletionRing({ percent = 0, size = 48, strokeWidth = 4, color = 'var(--gold)' }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percent / 100) * circumference;

  return (
    <div className="completion-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.6s ease' }}
        />
      </svg>
      <span className="completion-ring__text">{Math.round(percent)}%</span>
    </div>
  );
}
