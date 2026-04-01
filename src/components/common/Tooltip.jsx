/**
 * Tooltip — CSS-only tooltip using data-tooltip attribute.
 * Wraps children in a span with the data-tooltip attribute.
 *
 * Usage: <Tooltip text="Academic Average: 480">480</Tooltip>
 */
export function Tooltip({ text, children, className = '' }) {
  if (!text) return children;
  return (
    <span data-tooltip={text} className={className} style={{ display: 'inline-block' }}>
      {children}
    </span>
  );
}
