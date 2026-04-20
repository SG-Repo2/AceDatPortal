/**
 * QuickActions — shared row of quick-action buttons for coach dashboards.
 *
 * Each action is { label, icon: LucideIcon, to: string } or { label, icon, onClick }.
 */
import { Link } from 'react-router-dom';

export function QuickActions({ actions, title = 'Quick Actions' }) {
  return (
    <div className="panel">
      <div className="panel-header">
        <span className="panel-title">{title}</span>
      </div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        {actions.map((action, i) => {
          const Icon = action.icon;
          const content = (
            <>
              {Icon && <Icon size={14} />}
              {action.label}
            </>
          );

          if (action.to) {
            return (
              <Link key={i} className={`btn ${action.tone || 'btn-gold'}`} to={action.to}>
                {content}
              </Link>
            );
          }
          return (
            <button key={i} className={`btn ${action.tone || 'btn-gold'}`} onClick={action.onClick}>
              {content}
            </button>
          );
        })}
      </div>
    </div>
  );
}
