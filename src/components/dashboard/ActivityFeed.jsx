/**
 * ActivityFeed — shared component for displaying a chronological
 * list of recent activity items across coach dashboards.
 *
 * Works with the output of buildActivityFeed / buildCoachActivityFeed /
 * buildFarwaActivityFeed from dashboardPresenters.
 */

export function ActivityFeed({ items, title = 'Recent Activity', emptyMessage = 'No recent activity yet.' }) {
  return (
    <div className="panel">
      <div className="panel-header">
        <span className="panel-title">{title}</span>
      </div>
      {items.length > 0 ? (
        <div style={{ display: 'grid', gap: 8 }}>
          {items.map((item) => (
            <div key={item.key} className="activity-item">
              <div>
                <span className="activity-item__name">{item.text}</span>
              </div>
              <span className="activity-item__time">{item.timeAgo}</span>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>{emptyMessage}</div>
      )}
    </div>
  );
}
