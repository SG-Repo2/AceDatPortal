import { Link } from 'react-router-dom';
import { useMemo } from 'react';
import { Target, CheckCircle2 } from 'lucide-react';
import { usePortalWithToast } from '../../hooks/usePortalWithToast';
import { PageShell } from '../../components/common/PageShell';
import { MetricCard } from '../../components/common/MetricCard';
import { EmptyState } from '../../components/EmptyState';
import { DashboardSkeleton } from '../../components/LoadingSkeleton';
import { DataHealthBanner } from '../../components/DataHealthBanner';
import { ActivityFeed } from '../../components/dashboard/ActivityFeed';
import { SessionLogForm } from '../../components/dashboard/SessionLogForm';
import { PaymentLogForm } from '../../components/dashboard/PaymentLogForm';
import { formatCurrency } from '../../utils/formatters';
import { getStartOfWeek, toISODate } from '../../utils/date';
import {
  buildFocusItems,
  findInactiveStudents,
  buildCoachActivityFeed,
} from '../../utils/dashboardPresenters';

export function CoachDashboardPage() {
  const {
    coachDashboard,
    students,
    sessions,
    payments,
    mqlEntries,
    practiceTests,
    getLastActive,
    saveSession,
    saveStudentPayment,
    taskCompletion,
    getWeeklyPlan,
    loading,
  } = usePortalWithToast();
  const dashboard = coachDashboard || { metrics: [], roster: [] };

  const currentWeekStart = useMemo(() => toISODate(getStartOfWeek()), []);

  function getStudentWeekCompletion(studentId) {
    const plan = getWeeklyPlan(studentId, currentWeekStart);
    if (!plan) return null;
    const allTasks = plan.days.flatMap((d) => d.tasks || []);
    if (allTasks.length === 0) return null;
    const done = allTasks.filter((t) => taskCompletion[`${studentId}:${t.id}`]).length;
    return { done, total: allTasks.length, pct: Math.round((done / allTasks.length) * 100) };
  }

  const inactiveStudents = useMemo(
    () => findInactiveStudents(students, { mqlEntries, practiceTests, sessions, getLastActive }),
    [students, mqlEntries, practiceTests, sessions, getLastActive],
  );

  const focusItems = useMemo(
    () => buildFocusItems(students, inactiveStudents),
    [students, inactiveStudents],
  );

  const recentActivity = useMemo(
    () => buildCoachActivityFeed(students, sessions, payments),
    [students, sessions, payments],
  );

  const recentSessions = useMemo(() => sessions.slice(0, 5), [sessions]);

  if (loading) return <DashboardSkeleton />;

  return (
    <PageShell
      variant="dashboard"
      eyebrow="Coach Dashboard"
      title="Manual DAT Operations"
      subtitle="Roster, plans, practice tests, MQLs, and fast post-session logging. Sessions and payments update package usage automatically."
    >
      <DataHealthBanner />

      {/* ── Focus Items ── */}
      {focusItems.length > 0 && (
        <div className="focus-card">
          <div className="focus-card__header">
            <Target size={16} /> Today's Focus
          </div>
          <div className="focus-card__items">
            {focusItems.map((item, index) => (
              <div key={index} className="focus-card__item">
                <span className={`focus-card__dot focus-card__dot--${item.dot}`} />
                <span>{item.text}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Metrics ── */}
      <div className="metric-grid metric-grid--four mb-md">
        {(dashboard.metrics || []).map((metric) => (
          <MetricCard
            key={metric.label}
            label={metric.label}
            value={
              typeof metric.value === 'number' &&
              metric.label !== 'Student roster' &&
              metric.label !== 'Practice tests logged'
                ? formatCurrency(metric.value)
                : metric.value
            }
            helper={metric.helper}
            tone={metric.label === 'Outstanding balance' ? 'danger' : 'default'}
          />
        ))}
      </div>

      {/* ── Main Content: Roster + Forms ── */}
      <div className="resp-grid-2col">
        {/* Left: Student Roster */}
        <div className="panel">
          <div className="panel-header">
            <span className="panel-title">Student Roster</span>
            <Link className="btn btn-gold" to="/coach/students">Manage Students</Link>
          </div>
          {(dashboard.roster || []).length === 0 ? (
            <EmptyState title="No students yet" subtitle="Add your first student to get started." />
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {(dashboard.roster || []).map((student) => {
                const comp = getStudentWeekCompletion(student.id);
                return (
                  <Link key={student.id} to={`/coach/students/${student.id}`} className="roster-card">
                    <div className="roster-card__row">
                      <div>
                        <div className="roster-card__name">{student.name}</div>
                        <div className="roster-card__meta">
                          Last practice test: {student.latestPracticeTest ? `PT ${student.latestPracticeTest.testNumber} on ${student.latestPracticeTest.date || student.latestPracticeTest.takenOn}` : 'none'}
                        </div>
                        <div className="roster-card__meta">
                          Next payment due: {student.nextPaymentDate || 'not set'}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div className="roster-card__meta">
                          {student.currentPlan?.status || 'no plan'}
                        </div>
                        {comp && (
                          <WeekCompletion done={comp.done} total={comp.total} pct={comp.pct} />
                        )}
                        <div
                          className="roster-card__stat"
                          style={{ color: (student.remainingBalance || 0) > 0 ? 'var(--danger)' : 'var(--success)', marginTop: 4 }}
                        >
                          {formatCurrency(student.remainingBalance || 0)}
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Forms + Recent Sessions */}
        <div style={{ display: 'grid', gap: 18 }}>
          <SessionLogForm students={students} onSubmit={saveSession} />
          <PaymentLogForm students={students} onSubmit={saveStudentPayment} />

          {/* Recent Sessions */}
          <div className="panel">
            <div className="panel-header">
              <span className="panel-title">Recent Sessions</span>
            </div>
            {recentSessions.length > 0 ? (
              <div style={{ display: 'grid', gap: 8 }}>
                {recentSessions.map((session) => (
                  <div key={session.id} className="session-card">
                    <div className="session-card__row">
                      <div className="session-card__name">{session.studentName}</div>
                      <div className="session-card__hours">{session.hours}h</div>
                    </div>
                    <div className="session-card__meta">
                      {session.date} {session.note ? `· ${session.note}` : ''}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>No sessions logged yet.</div>
            )}
          </div>
        </div>
      </div>

      {/* ── Inactive Students Warning ── */}
      {inactiveStudents.length > 0 && (
        <div className="warning-banner mt-md">
          <div className="warning-banner__label">Inactive Students</div>
          <div className="warning-banner__text">
            {inactiveStudents.map((s) => s.name).join(', ')} {inactiveStudents.length === 1 ? "hasn't" : "haven't"} logged in this week.
          </div>
        </div>
      )}

      {/* ── Activity Feed ── */}
      <div className="mt-md">
        <ActivityFeed items={recentActivity} title="Recent Sessions & Payments" />
      </div>
    </PageShell>
  );
}

/** Small inline component for week completion display on roster cards. */
function WeekCompletion({ done, total, pct }) {
  const variant = pct === 100 ? 'done' : pct > 0 ? 'partial' : 'none';
  return (
    <div className="week-completion">
      <div className={`week-completion__label week-completion__label--${variant}`}>
        {pct === 100 && <CheckCircle2 size={12} />} {done}/{total} ({pct}%)
      </div>
      <div className="week-completion__bar">
        <div
          className={`week-completion__fill week-completion__fill--${variant}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
