import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Users, DollarSign, BarChart3 } from 'lucide-react';
import { PageShell } from '../../components/common/PageShell';
import { MetricCard } from '../../components/common/MetricCard';
import { EmptyState } from '../../components/EmptyState';
import { formatCurrency, formatHours } from '../../utils/formatters';
import { formatDate } from '../../utils/date';
import { useSubjectCoachScope } from '../../hooks/useSubjectCoachScope';

export function SubjectCoachDashboardPage() {
  const {
    coachName,
    isMasterView,
    loading,
    activeStudents,
    activeSessions,
    activeMqlEntries,
    activePayments,
    totalHours,
    totalEarned,
    studentStats,
  } = useSubjectCoachScope();

  const recentSessions = useMemo(() => (
    [...activeSessions]
      .sort((left, right) => new Date(right.date || 0) - new Date(left.date || 0))
      .slice(0, 6)
  ), [activeSessions]);

  if (loading) {
    return (
      <PageShell variant="dashboard" eyebrow="PAT & QR Coaching" title="Dashboard">
        <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-lo)' }}>Loading...</div>
      </PageShell>
    );
  }

  return (
    <PageShell
      variant="dashboard"
      eyebrow="PAT & QR Coaching"
      title={isMasterView ? 'Subject Coaching Dashboard' : `${coachName}'s Dashboard`}
      subtitle={
        isMasterView
          ? 'Overview of PAT & QR coaching across all subject coaches'
          : 'Overview of your students, sessions, and earnings'
      }
    >
      <div className="metric-grid metric-grid--four">
        <MetricCard
          label={isMasterView ? 'Subject Students' : 'My Students'}
          value={activeStudents.length}
          helper={isMasterView ? 'Across all subject coaches' : 'Active PAT & QR students'}
        />
        <MetricCard label="Hours Delivered" value={formatHours(totalHours)} helper="From completed sessions" />
        <MetricCard
          label={isMasterView ? 'Payouts Logged' : 'Total Earned'}
          value={formatCurrency(totalEarned)}
          helper={isMasterView ? 'Across subject coaching' : 'Payments from Thomas'}
        />
        <MetricCard label="MQL Entries" value={activeMqlEntries.length} helper="PAT & QR missed questions" />
      </div>

      <div className="resp-grid-2col">
        <div className="panel">
          <div className="panel-header">
            <span className="panel-title">{isMasterView ? 'Subject Coaching Students' : 'My Students'}</span>
            <Link className="btn btn-gold btn--sm" to="/coach/subject/students">View All</Link>
          </div>
          {activeStudents.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No students assigned"
              subtitle={
                isMasterView
                  ? 'Assign a subject coach to students to populate this dashboard.'
                  : `Students assigned to ${coachName} will appear here.`
              }
            />
          ) : (
            <div style={{ display: 'grid', gap: 8 }}>
              {activeStudents.map((student) => {
                const stat = studentStats[student.id] || {};
                const mqlCount = (stat.mqlPAT || 0) + (stat.mqlQR || 0);

                return (
                  <div
                    key={student.id}
                    style={{
                      padding: '10px 14px',
                      borderRadius: 10,
                      border: '1px solid var(--border)',
                      background: 'var(--bg-panel-hover)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-hi)' }}>{student.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--gold)', fontWeight: 600 }}>{formatHours(stat.hours || 0)} hrs</div>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-lo)', marginTop: 4 }}>
                      {stat.sessions || 0} session{(stat.sessions || 0) !== 1 ? 's' : ''} · {mqlCount} MQL entr{mqlCount !== 1 ? 'ies' : 'y'}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="panel">
          <div className="panel-header">
            <span className="panel-title">Recent Sessions</span>
            <Link className="btn btn-gold btn--sm" to="/coach/subject/sessions">View All</Link>
          </div>
          {recentSessions.length === 0 ? (
            <EmptyState icon={Clock} title="No sessions yet" subtitle="Log your first session from the Session Log page." />
          ) : (
            <div style={{ display: 'grid', gap: 8 }}>
              {recentSessions.map((session) => (
                <div
                  key={session.id}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: '1px solid var(--border)',
                    background: 'var(--bg-panel-hover)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-hi)' }}>
                      {session.studentName || studentStats[session.studentId]?.name || session.studentId}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--gold)' }}>{formatHours(session.hours)} hrs</div>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-lo)', marginTop: 4 }}>
                    {formatDate(session.date)} {session.topicSummary ? `· ${session.topicSummary}` : ''} {session.note ? `· ${session.note}` : ''}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="panel mt-md">
        <div className="panel-header">
          <span className="panel-title">Quick Actions</span>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link className="btn btn-gold" to="/coach/subject/sessions">
            <Clock size={14} /> Log Session
          </Link>
          <Link className="btn btn-subtle" to="/coach/subject/mql">
            <BarChart3 size={14} /> PAT & QR MQL
          </Link>
          <Link className="btn btn-subtle" to="/coach/subject/payments">
            <DollarSign size={14} /> View Payments
          </Link>
        </div>
      </div>
    </PageShell>
  );
}
