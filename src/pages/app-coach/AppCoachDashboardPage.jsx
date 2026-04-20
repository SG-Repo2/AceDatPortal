import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  CheckCircle,
  Clock,
  FileText,
  MessageSquare,
  School,
  Target,
  Users,
  ChevronRight,
} from 'lucide-react';
import { DashboardSkeleton } from '../../components/LoadingSkeleton';
import { useDashboardData } from '../../hooks/useDashboardData';
import { usePortal } from '../../app/providers/PortalProvider';
import { COACH_SPECIALTIES } from '../../config/coachProfiles';

const ICON_MAP = {
  Calendar,
  AlertTriangle,
  Target,
  FileText,
  MessageSquare,
  CheckCircle,
  School,
};

function getStudentProgressPath(routeBasePath, studentId) {
  return `${routeBasePath}/progress?studentId=${encodeURIComponent(studentId)}`;
}

export function AppCoachDashboardPage({ routeBasePath = '/coach/app' }) {
  const navigate = useNavigate();
  const { coachProfile, session } = usePortal();
  const dashboardData = useDashboardData({ specialty: COACH_SPECIALTIES.APP_COACH });
  const {
    stats,
    urgentItems,
    studentSnapshots,
    recentActivity,
    earnings,
    loading,
  } = dashboardData || {};

  const coachName = coachProfile?.displayName || session?.name || 'Coach';
  const isMasterView = Boolean(coachProfile?.isMaster);

  const quickActions = [
    { label: 'Log a Session', icon: MessageSquare, to: `${routeBasePath}/sessions` },
    { label: 'Add School for Student', icon: School, to: `${routeBasePath}/school-list` },
    { label: 'Review a Document', icon: FileText, to: `${routeBasePath}/doc-review` },
    { label: 'View Action Items', icon: Target, to: `${routeBasePath}/action-items` },
    { label: 'Check Timeline', icon: Calendar, to: `${routeBasePath}/timeline` },
  ];

  if (loading) return <DashboardSkeleton />;

  return (
    <div className="fw-page" style={{ maxWidth: 1000 }}>
      <div className="fw-label">Ace The DAT · Coach Portal</div>
      <h1 className="fw-title">Welcome back, <em>{coachName}.</em></h1>
      <p className="fw-subtitle">
        {isMasterView
          ? 'Your application coaching command center across all app coaches.'
          : 'Your application and admissions command center.'}
      </p>

      <div className="fw-stat-row">
        <FwStatCard label="Active Students" value={stats.activeStudentCount} sub="in program" onClick={() => navigate(`${routeBasePath}/students`)} />
        <FwStatCard label="Due in 14 Days" value={stats.totalUpcoming} sub="deadlines & milestones" highlight={stats.totalUpcoming > 0} highlightColor="var(--fw-amber)" onClick={() => navigate(`${routeBasePath}/timeline`)} />
        <FwStatCard label="Docs to Review" value={stats.pendingDocs} sub="awaiting feedback" highlight={stats.pendingDocs > 0} highlightColor="var(--fw-amber)" onClick={() => navigate(`${routeBasePath}/doc-review`)} />
        <FwStatCard label="Open Actions" value={stats.unresolvedActions} sub="unresolved items" highlight={stats.unresolvedActions > 0} highlightColor="var(--fw-red)" onClick={() => navigate(`${routeBasePath}/action-items`)} />
      </div>

      {urgentItems.length > 0 && (
        <div className="fw-card fw-urgent-panel">
          <div className="fw-card-label fw-urgent-label">
            <AlertTriangle size={12} style={{ color: 'var(--fw-red)' }} />
            Needs Your Attention
          </div>
          <div className="fw-urgent-list">
            {urgentItems.map((item, index) => {
              const Icon = ICON_MAP[item.iconName] || Target;
              return (
                <div
                  key={index}
                  className={`fw-urgent-item ${item.urgent ? 'fw-urgent-item--danger' : ''}`}
                  onClick={() => navigate(item.link.replace('/coach/farwa', routeBasePath))}
                >
                  <Icon size={14} className={item.urgent ? 'fw-urgent-icon--danger' : 'fw-urgent-icon--warning'} />
                  <span className="fw-urgent-item__label">{item.label}</span>
                  <span className={`fw-urgent-item__date ${item.urgent ? 'fw-urgent-item__date--danger' : ''}`}>
                    {item.dateStr}
                  </span>
                  <ChevronRight size={13} className="fw-urgent-chevron" />
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="fw-quick-actions">
        {quickActions.map((action, index) => {
          const Icon = action.icon;
          return (
            <button key={index} className="fw-btn fw-btn-ghost" onClick={() => navigate(action.to)}>
              <Icon size={13} /> {action.label}
            </button>
          );
        })}
      </div>

      <div className="fw-grid-2col">
        <div>
          <div className="fw-card-label fw-section-label">
            <Users size={11} /> Student Overview
          </div>
          <div className="fw-snapshot-list">
            {studentSnapshots.length === 0 && (
              <div className="fw-note">No students assigned yet.</div>
            )}
            {studentSnapshots.map((snapshot) => (
              <FwStudentCard
                key={snapshot.id}
                snap={snapshot}
                to={getStudentProgressPath(routeBasePath, snapshot.id)}
              />
            ))}
          </div>
        </div>

        <div>
          <div className="fw-card-label fw-section-label">
            <Clock size={11} /> Recent Activity
          </div>
          <FwActivityCard activities={recentActivity} />

          <div className="fw-card fw-mini-card">
            <div className="fw-card-label">Sessions This Month</div>
            <div className="fw-stat-pair">
              <FwMiniStat value={earnings.sessionsThisMonth} label="sessions" />
              <div className="fw-stat-divider" />
              <FwMiniStat value={earnings.hoursThisMonth.toFixed(1)} label="hours" />
            </div>
          </div>

          <div className="fw-card fw-mini-card">
            <div className="fw-card-label">Earnings (60% split)</div>
            <div className="fw-stat-pair">
              <FwMiniStat value={`$${earnings.totalEarnings.toFixed(0)}`} label="owed (all time)" />
              <div className="fw-stat-divider" />
              <FwMiniStat value={`$${earnings.thisMonthEarnings.toFixed(0)}`} label="this month" />
              <div className="fw-stat-divider" />
              <FwMiniStat value={`$${earnings.directPayouts.toFixed(0)}`} label="paid out" />
            </div>
          </div>
        </div>
      </div>

      <div className="fw-note" style={{ marginTop: '1.5rem' }}>
        <strong>Tip:</strong> Cards with a red left border indicate students who need attention. Click any card or stat to jump to the relevant page.
      </div>
    </div>
  );
}

function FwStatCard({ label, value, sub, onClick, highlight, highlightColor }) {
  return (
    <div className="fw-stat-card" style={{ cursor: 'pointer' }} onClick={onClick}>
      <div className="fw-stat-label">{label}</div>
      <div className="fw-stat-value" style={highlight ? { color: highlightColor } : undefined}>
        {value}
      </div>
      <div className="fw-stat-sub">{sub}</div>
    </div>
  );
}

function FwStudentCard({ snap, to }) {
  return (
    <Link
      className="fw-card fw-student-card"
      style={{ borderLeft: `3px solid var(${snap.isAtRisk ? '--fw-red' : '--fw-green'})` }}
      to={to}
    >
      <div className="fw-student-card__header">
        <span className="fw-student-card__name">{snap.name}</span>
        <span
          className="fw-badge"
          style={{
            background: snap.currentStage === 'Not started' ? 'var(--fw-cd)' : 'var(--fw-eml)',
            color: snap.currentStage === 'Not started' ? 'var(--fw-hint)' : 'var(--fw-em)',
          }}
        >
          {snap.currentStage}
        </span>
      </div>

      {snap.totalMilestones > 0 && (
        <div className="fw-student-card__progress">
          <div className="fw-student-card__progress-labels">
            <span>Milestones</span>
            <span>{snap.completedMilestones}/{snap.totalMilestones} ({snap.milestonePercent}%)</span>
          </div>
          <div className="fw-progress-bar">
            <div className="fw-progress-fill" style={{ width: `${snap.milestonePercent}%` }} />
          </div>
        </div>
      )}

      <div className="fw-student-card__footer">
        <span className="fw-student-card__stat">
          <School size={11} /> {snap.schools} school{snap.schools !== 1 ? 's' : ''}
        </span>
        <span className="fw-student-card__stat">
          <Clock size={11} /> {snap.lastSession ? `${snap.daysSinceSession}d ago` : 'No sessions'}
        </span>
        {snap.daysSinceSession > 14 && (
          <span className="fw-student-card__alert">
            <AlertTriangle size={11} /> Inactive
          </span>
        )}
        {snap.overdueMilestones > 0 && (
          <span className="fw-student-card__alert">
            <AlertTriangle size={11} /> {snap.overdueMilestones} overdue
          </span>
        )}
      </div>
    </Link>
  );
}

function FwActivityCard({ activities }) {
  if (!activities.length) {
    return <div className="fw-note">No recent activity yet.</div>;
  }

  return (
    <div className="fw-card fw-mini-card" style={{ marginBottom: '1rem' }}>
      <div style={{ display: 'grid', gap: '0.85rem' }}>
        {activities.map((activity) => (
          <div key={activity.id} style={{ display: 'grid', gap: 4 }}>
            <div style={{ color: 'var(--fw-ink)', fontWeight: 600, fontSize: 13 }}>{activity.label}</div>
            <div style={{ color: 'var(--fw-hint)', fontSize: 12 }}>{activity.dateStr}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function FwMiniStat({ value, label }) {
  return (
    <div className="fw-mini-stat">
      <div className="fw-mini-stat__value">{value}</div>
      <div className="fw-mini-stat__label">{label}</div>
    </div>
  );
}
