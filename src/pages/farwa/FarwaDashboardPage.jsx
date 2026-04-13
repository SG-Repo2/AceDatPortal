import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePortal } from '../../app/providers/PortalProvider';
import { DashboardSkeleton } from '../../components/LoadingSkeleton';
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
import {
  createStudentNameResolver,
  buildFarwaStats,
  buildFarwaUrgentItems,
  buildFarwaStudentSnapshots,
  buildFarwaActivityFeed,
  buildFarwaEarnings,
} from '../../utils/dashboardPresenters';

const ICON_MAP = {
  Calendar, AlertTriangle, Target, FileText, MessageSquare, CheckCircle, School,
};

export function FarwaDashboardPage() {
  const navigate = useNavigate();
  const {
    students,
    farwaStudentIds,
    sessions,
    meetingNotes,
    payments,
    teamPayments,
    schoolLists,
    milestones,
    coachFlags,
    cycleStages,
    personalStatements,
    loading,
  } = usePortal();

  const farwaStudents = useMemo(
    () => students.filter((s) => farwaStudentIds.includes(s.id)),
    [students, farwaStudentIds],
  );

  const nameOf = useMemo(
    () => createStudentNameResolver(students),
    [students],
  );

  const stats = useMemo(
    () => buildFarwaStats({ farwaStudents, farwaStudentIds, schoolLists, milestones, personalStatements, coachFlags }),
    [farwaStudents, farwaStudentIds, schoolLists, milestones, personalStatements, coachFlags],
  );

  const urgentItems = useMemo(
    () => buildFarwaUrgentItems({ farwaStudentIds, schoolLists, milestones, personalStatements, coachFlags, nameOf }),
    [farwaStudentIds, schoolLists, milestones, personalStatements, coachFlags, nameOf],
  );

  const studentSnapshots = useMemo(
    () => buildFarwaStudentSnapshots(farwaStudents, { schoolLists, milestones, cycleStages, meetingNotes }),
    [farwaStudents, schoolLists, milestones, cycleStages, meetingNotes],
  );

  const recentActivity = useMemo(
    () => buildFarwaActivityFeed({ farwaStudentIds, meetingNotes, schoolLists, milestones, personalStatements, nameOf }),
    [farwaStudentIds, meetingNotes, schoolLists, milestones, personalStatements, nameOf],
  );

  const earnings = useMemo(
    () => buildFarwaEarnings({ farwaStudentIds, payments, teamPayments, sessions, meetingNotes }),
    [farwaStudentIds, payments, teamPayments, sessions, meetingNotes],
  );

  const quickActions = [
    { label: 'Log a Session', icon: MessageSquare, to: '/coach/farwa/sessions' },
    { label: 'Add School for Student', icon: School, to: '/coach/farwa/school-list' },
    { label: 'Review a Document', icon: FileText, to: '/coach/farwa/doc-review' },
    { label: 'View Action Items', icon: Target, to: '/coach/farwa/action-items' },
    { label: 'Check Timeline', icon: Calendar, to: '/coach/farwa/timeline' },
  ];

  if (loading) return <DashboardSkeleton />;

  return (
    <div className="fw-page" style={{ maxWidth: 1000 }}>
      {/* Header */}
      <div className="fw-label">Ace The DAT · Coach Portal</div>
      <h1 className="fw-title">Welcome back, <em>Farwa.</em></h1>
      <p className="fw-subtitle">Your application and admissions command center.</p>

      {/* ── Stats Row ── */}
      <div className="fw-stat-row">
        <FwStatCard label="Active Students" value={stats.activeStudentCount} sub="in program" onClick={() => navigate('/coach/farwa/students')} />
        <FwStatCard label="Due in 14 Days" value={stats.totalUpcoming} sub="deadlines & milestones" highlight={stats.totalUpcoming > 0} highlightColor="var(--fw-amber)" onClick={() => navigate('/coach/farwa/timeline')} />
        <FwStatCard label="Docs to Review" value={stats.pendingDocs} sub="awaiting feedback" highlight={stats.pendingDocs > 0} highlightColor="var(--fw-amber)" onClick={() => navigate('/coach/farwa/doc-review')} />
        <FwStatCard label="Open Actions" value={stats.unresolvedActions} sub="unresolved items" highlight={stats.unresolvedActions > 0} highlightColor="var(--fw-red)" onClick={() => navigate('/coach/farwa/action-items')} />
      </div>

      {/* ── Urgent Items Panel ── */}
      {urgentItems.length > 0 && (
        <div className="fw-card fw-urgent-panel">
          <div className="fw-card-label fw-urgent-label">
            <AlertTriangle size={12} style={{ color: 'var(--fw-red)' }} />
            Needs Your Attention
          </div>
          <div className="fw-urgent-list">
            {urgentItems.map((item, i) => {
              const Icon = ICON_MAP[item.iconName] || Target;
              return (
                <div
                  key={i}
                  className={`fw-urgent-item ${item.urgent ? 'fw-urgent-item--danger' : ''}`}
                  onClick={() => navigate(item.link)}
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

      {/* ── Quick Actions ── */}
      <div className="fw-quick-actions">
        {quickActions.map((action, i) => {
          const Icon = action.icon;
          return (
            <button key={i} className="fw-btn fw-btn-ghost" onClick={() => navigate(action.to)}>
              <Icon size={13} /> {action.label}
            </button>
          );
        })}
      </div>

      {/* ── Two-column layout: Students + Activity ── */}
      <div className="fw-grid-2col">
        {/* Left: Student Snapshots */}
        <div>
          <div className="fw-card-label fw-section-label">
            <Users size={11} /> Student Overview
          </div>
          <div className="fw-snapshot-list">
            {studentSnapshots.length === 0 && (
              <div className="fw-note">No students assigned yet.</div>
            )}
            {studentSnapshots.map((snap) => (
              <FwStudentCard key={snap.id} snap={snap} onClick={() => navigate('/coach/farwa/students')} />
            ))}
          </div>
        </div>

        {/* Right: Recent Activity + Stats */}
        <div>
          <div className="fw-card-label fw-section-label">
            <Clock size={11} /> Recent Activity
          </div>
          <FwActivityCard activities={recentActivity} />

          {/* Sessions This Month */}
          <div className="fw-card fw-mini-card">
            <div className="fw-card-label">Sessions This Month</div>
            <div className="fw-stat-pair">
              <FwMiniStat value={earnings.sessionsThisMonth} label="sessions" />
              <div className="fw-stat-divider" />
              <FwMiniStat value={earnings.hoursThisMonth.toFixed(1)} label="hours" />
            </div>
          </div>

          {/* Earnings */}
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

      {/* ── Footer Note ── */}
      <div className="fw-note" style={{ marginTop: '1.5rem' }}>
        <strong>Tip:</strong> Cards with a red left border indicate students who need attention — either no session in 14+ days or overdue milestones. Click any card or stat to jump to the relevant page.
      </div>
    </div>
  );
}

// ─── Farwa Sub-Components ────────────────────────────────────────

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

function FwStudentCard({ snap, onClick }) {
  return (
    <div
      className="fw-card fw-student-card"
      style={{ borderLeft: `3px solid var(${snap.isAtRisk ? '--fw-red' : '--fw-green'})` }}
      onClick={onClick}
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
    </div>
  );
}

function FwActivityCard({ activities }) {
  return (
    <div className="fw-card fw-activity-card">
      {activities.length === 0 && (
        <div className="fw-activity-empty">No recent activity to show.</div>
      )}
      {activities.map((activity, i) => {
        const Icon = ICON_MAP[activity.iconName] || Clock;
        return (
          <div key={i} className="fw-activity-item" style={{ borderBottom: i < activities.length - 1 ? '1px solid var(--fw-cd)' : 'none' }}>
            <Icon size={13} className="fw-activity-icon" />
            <div className="fw-activity-content">
              <div className="fw-activity-text">{activity.text}</div>
              <div className="fw-activity-date">{activity.dateStr}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function FwMiniStat({ value, label }) {
  return (
    <div>
      <div className="fw-mini-stat__value">{value}</div>
      <div className="fw-mini-stat__label">{label}</div>
    </div>
  );
}
