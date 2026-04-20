import { isValidElement } from 'react';
import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';

/**
 * Empty state placeholder — shown when a list has no data.
 */
export function EmptyState({
  title = 'Nothing here yet',
  subtitle,
  description,
  icon: Icon = Inbox,
  action,
  compact = false,
  className = '',
}) {
  const body = description ?? subtitle;
  const classes = [
    'empty-state',
    'animate-in',
    compact ? 'empty-state--compact' : '',
    className,
  ].filter(Boolean).join(' ');

  const actionContent = isValidElement(action)
    ? action
    : action?.label && typeof action?.onClick === 'function'
      ? (
        <button className="btn btn-gold btn--sm" onClick={action.onClick}>
          {action.label}
        </button>
      )
      : action || null;

  return (
    <div className={classes}>
      <div className="empty-state__icon">
        <Icon size={22} />
      </div>
      <div className="empty-state__title">{title}</div>
      {body && <div className="empty-state__description">{body}</div>}
      {actionContent && (
        <div className="empty-state__action">
          {actionContent}
        </div>
      )}
    </div>
  );
}

/**
 * Error state placeholder — shown when data fails to load.
 */
export function ErrorState({ message = 'Something went wrong loading this data.', onRetry }) {
  return (
    <div className="empty-state animate-in">
      <div className="empty-state__icon" style={{ background: 'rgba(248,113,113,0.1)', color: 'var(--danger)' }}>
        <AlertTriangle size={22} />
      </div>
      <div className="empty-state__title">Failed to load</div>
      <div className="empty-state__description">{message}</div>
      {onRetry && (
        <div className="empty-state__action">
          <button className="btn btn-subtle btn--sm" onClick={onRetry} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <RefreshCw size={14} /> Try again
          </button>
        </div>
      )}
    </div>
  );
}
