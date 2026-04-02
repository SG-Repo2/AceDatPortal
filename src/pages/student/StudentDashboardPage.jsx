import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { usePortal } from '../../app/providers/PortalProvider';
import { DashboardSkeleton } from '../../components/LoadingSkeleton';
import { PracticeTestTrendChart } from '../../components/charts/PracticeTestTrendChart';
import { WelcomeModal } from '../../components/WelcomeModal';
import { getMqlStatsBySection, getMqlStatsBySectionAndErrorType, getStudentTrendSeries, getStudentUsageSummary } from '../../utils/selectors';
import { formatHours } from '../../utils/formatters';
import { PageShell } from '../../components/common/PageShell';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function StudentDashboardPage() {
  const {
    currentStudent,
    sessions,
    weeklyPlan,
    taskCompletion,
    practiceTests,
    mqlEntries,
  } = usePortal();

  const usageSummary = useMemo(
    () => currentStudent ? getStudentUsageSummary(currentStudent, sessions) : null,
    [currentStudent, sessions],
  );

  if (!currentStudent) {
    return <DashboardSkeleton />;
  }

  const allTasks = weeklyPlan?.days?.flatMap((day) => day.tasks || []) || [];
  const completedTasks = allTasks.filter((task) => taskCompletion[`${currentStudent.id}:${task.id}`]).length;
  const studentTests = practiceTests.filter((test) => test.studentId === currentStudent.id);
  const studentTestSeries = getStudentTrendSeries(practiceTests, currentStudent.id);
  const mqlBySection = getMqlStatsBySection(mqlEntries, currentStudent.id);
  const mqlBySectionAndErrorType = getMqlStatsBySectionAndErrorType(mqlEntries, currentStudent.id);

  const greeting = getGreeting();
  const weeklyPct = allTasks.length > 0 ? Math.round((completedTasks / allTasks.length) * 100) : 0;

  return (
    <PageShell
      variant="dashboard"
      eyebrow="Student Dashboard"
      title={`${greeting}, ${currentStudent.name}`}
      subtitle={completedTasks > 0
        ? `You've completed ${completedTasks} of ${allTasks.length} tasks this week — ${weeklyPct >= 70 ? 'keep the momentum going!' : 'keep pushing!'}`
        : 'Track your DAT progress with practice tests, MQL patterns, and your weekly plan.'}
    >
      <WelcomeModal studentName={currentStudent?.name} />

      {/* Coach Note */}
      {currentStudent.coachNote && (
        <div className="coach-card">
          <div className="flex-between mb-sm">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div className="coach-avatar">T</div>
              <div>
                <div style={{ fontSize: 'var(--text-sm, 13px)', fontWeight: 700, color: 'var(--gold)' }}>Coach Note</div>
                <div style={{ fontSize: 11, color: 'var(--text-lo)' }}>From your coach</div>
              </div>
            </div>
          </div>
          <div className="coach-note-text">{currentStudent.coachNote}</div>
        </div>
      )}

      {/* Stats */}
      <div className="stat-grid stat-grid-4 mb-md">
        <div className="stat-card">
          <div className="stat-card-label">Plan Progress</div>
          <div className="stat-card-value" style={{ color: 'var(--gold)' }}>{completedTasks}/{allTasks.length}</div>
          <div className="stat-card-sub">tasks completed this week</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Practice Tests</div>
          <div className="stat-card-value">{studentTests.length}</div>
          <div className="stat-card-sub">{studentTests.length ? `latest PT ${studentTests[studentTests.length - 1].testNumber}` : 'no tests yet'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">MQL Entries</div>
          <div className="stat-card-value" style={{ color: 'var(--success)' }}>{Object.values(mqlBySection).reduce((sum, count) => sum + count, 0)}</div>
          <div className="stat-card-sub">manual missed question logs</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Hours Used</div>
          <div className="stat-card-value" style={{ color: 'var(--gold)' }}>
            {formatHours(usageSummary?.hoursUsed || 0)}
          </div>
          <div className="stat-card-sub">
            {usageSummary?.sessionCount || 0} sessions · {formatHours(usageSummary?.remainingHours || 0)} of {usageSummary?.totalPackageHours || 0} remaining
          </div>
        </div>
      </div>

      {/* Practice Test Trends */}
      <div className="panel mb-md">
        <div className="panel-header">
          <span className="panel-title">Practice Test Trends</span>
          <Link className="btn btn-gold" to="/student/practice-tests">Log Practice Test</Link>
        </div>
        <PracticeTestTrendChart tests={studentTests} />
        {studentTestSeries.length > 0 && (
          <p style={{ marginTop: 12, fontSize: 12, color: 'var(--text-lo)' }}>
            Line chart plots BIO, GCH, OCH, PAT, RCT, and QRT trends across saved practice tests.
          </p>
        )}
      </div>

      {/* Bottom Grid */}
      <div className="resp-grid-2col">
        <div className="panel">
          <div className="panel-header">
            <span className="panel-title">MQL Summary</span>
            <Link className="btn btn-subtle" to="/student/mql">Open MQL</Link>
          </div>
          <div style={{ display: 'grid', gap: 12 }}>
            {Object.keys(mqlBySectionAndErrorType).length > 0 ? Object.entries(mqlBySectionAndErrorType).map(([section, counts]) => (
              <div key={section} className="card-interactive" style={{ padding: '12px 14px', cursor: 'default' }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-hi)', marginBottom: 8 }}>
                  {section} ({mqlBySection[section] || 0})
                </div>
                <div style={{ display: 'grid', gap: 6, fontSize: 12, color: 'var(--text-lo)' }}>
                  {Object.entries(counts).map(([errorType, count]) => (
                    <div key={errorType} className="flex-between">
                      <span>{errorType}</span>
                      <strong style={{ color: 'var(--text-hi)' }}>{count}</strong>
                    </div>
                  ))}
                </div>
              </div>
            )) : (
              <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>No MQL entries yet.</div>
            )}
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <span className="panel-title">Quick Links</span>
          </div>
          <div style={{ display: 'grid', gap: 10 }}>
            <Link className="btn btn-subtle" to="/student/weekly-plan">View Weekly Plan</Link>
            <Link className="btn btn-subtle" to="/student/practice-tests">Add Practice Test</Link>
            <Link className="btn btn-subtle" to="/student/mql">Add MQL Entry</Link>
            <Link className="btn btn-subtle" to="/student/payments">View Payments</Link>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
