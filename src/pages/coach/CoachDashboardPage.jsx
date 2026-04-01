import { Link } from 'react-router-dom';
import { useMemo } from 'react';
import { usePortal } from '../../app/providers/PortalProvider';
import { useToast } from '../../components/Toast';
import { getCoachDashboardSnapshot } from '../../utils/selectors';
import { formatCurrency } from '../../utils/formatters';
import { Download, Target } from 'lucide-react';
import { PageShell } from '../../components/common/PageShell';

export function CoachDashboardPage() {
  const { showToast } = useToast();
  const { students, payments, weeklyPlans, practiceTests, mqlEntries, getLastActive } = usePortal();
  const dashboard = getCoachDashboardSnapshot({ students, payments, weeklyPlans, practiceTests, mqlEntries });

  const handleExportAll = () => {
    const csvify = (headers, rows) => [headers, ...rows].map(r => r.map(c => `"${String(c || '').replace(/"/g, '""')}"`).join(',')).join('\n');

    const studentsCsv = csvify(
      ['Portal ID', 'Name', 'Email', 'Phone', 'Program', 'Phase', 'Status', 'Test Date', 'Hours Used', 'Hours Remaining', 'Amount Paid', 'Balance'],
      students.map(s => [s.id, s.name, s.email, s.phone, s.program, s.phase, s.status, s.testDate, s.usedHours || 0, s.remainingHours || 0, s.amountPaid || 0, s.remainingBalance || 0])
    );

    const mqlCsv = csvify(
      ['Student ID', 'Section', 'Error Type', 'Question Ref', 'Explanation', 'Action Item', 'Date'],
      mqlEntries.map(e => [e.studentId, e.section, e.errorType, e.questionReference, e.explanation, e.actionItem, e.date])
    );

    const paymentsCsv = csvify(
      ['Student ID', 'Date', 'Amount', 'Method', 'Kind', 'Note'],
      payments.map(p => [p.studentId, p.date, p.amount, p.method, p.kind, p.note])
    );

    const files = [
      { name: 'students.csv', content: studentsCsv },
      { name: 'mql-entries.csv', content: mqlCsv },
      { name: 'payments.csv', content: paymentsCsv },
    ];

    files.forEach(f => {
      const blob = new Blob([f.content], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `AceTheDAT-${f.name}-${new Date().toISOString().slice(0,10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    });

    showToast('All data exported as CSV files!', 'success');
  };

  const recentActivity = useMemo(() => {
    const activities = [];
    const studentMap = {};
    students.forEach(s => { studentMap[s.id] = s.name; });

    mqlEntries.forEach(e => {
      activities.push({
        studentName: studentMap[e.studentId] || e.studentId,
        description: `logged MQL entry in ${e.section || 'unknown section'}`,
        date: new Date(e.createdAt || e.date || 0),
        timeAgo: '',
      });
    });

    practiceTests.forEach(t => {
      activities.push({
        studentName: studentMap[t.studentId] || t.studentId,
        description: `logged Practice Test ${t.testNumber || ''}`,
        date: new Date(t.createdAt || t.takenOn || 0),
        timeAgo: '',
      });
    });

    activities.sort((a, b) => b.date - a.date);

    const now = Date.now();
    activities.forEach(a => {
      const diff = now - a.date.getTime();
      if (diff < 3600000) a.timeAgo = `${Math.max(1, Math.round(diff / 60000))}m ago`;
      else if (diff < 86400000) a.timeAgo = `${Math.round(diff / 3600000)}h ago`;
      else a.timeAgo = `${Math.round(diff / 86400000)}d ago`;
    });

    return activities;
  }, [students, mqlEntries, practiceTests]);

  const inactiveStudents = useMemo(() => {
    const now = Date.now();
    const WEEK = 7 * 24 * 60 * 60 * 1000;

    const lastDataActivity = {};
    mqlEntries.forEach(e => {
      const ts = new Date(e.createdAt || e.date || 0).getTime();
      if (!lastDataActivity[e.studentId] || ts > lastDataActivity[e.studentId]) {
        lastDataActivity[e.studentId] = ts;
      }
    });
    practiceTests.forEach(t => {
      const ts = new Date(t.createdAt || t.takenOn || 0).getTime();
      if (!lastDataActivity[t.studentId] || ts > lastDataActivity[t.studentId]) {
        lastDataActivity[t.studentId] = ts;
      }
    });

    return students.filter(s => {
      const loginTs = getLastActive(s.email);
      const dataTs = lastDataActivity[s.id] || 0;
      const mostRecent = Math.max(loginTs || 0, dataTs);
      return !mostRecent || (now - mostRecent > WEEK);
    });
  }, [students, mqlEntries, practiceTests, getLastActive]);

  // Today's Focus items
  const focusItems = useMemo(() => {
    const items = [];

    // Students with upcoming payment due dates
    students.forEach(s => {
      if (s.nextPaymentDate) {
        const due = new Date(s.nextPaymentDate + 'T12:00:00');
        const diff = due.getTime() - Date.now();
        const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
        if (days <= 7 && days >= -3) {
          items.push({
            text: days <= 0
              ? `${s.name}'s payment was due ${Math.abs(days)} day${Math.abs(days) !== 1 ? 's' : ''} ago`
              : `${s.name}'s next payment is due in ${days} day${days !== 1 ? 's' : ''}`,
            dot: days <= 0 ? 'danger' : 'warning',
            priority: days <= 0 ? 0 : 1,
          });
        }
      }
    });

    // Inactive students
    if (inactiveStudents.length > 0) {
      items.push({
        text: `${inactiveStudents.map(s => s.name).join(', ')} ${inactiveStudents.length === 1 ? "hasn't" : "haven't"} logged in this week`,
        dot: 'warning',
        priority: 2,
      });
    }

    // Students with outstanding balance
    students.forEach(s => {
      if ((s.remainingBalance || 0) > 500) {
        items.push({
          text: `${s.name} has ${formatCurrency(s.remainingBalance)} outstanding`,
          dot: 'danger',
          priority: 3,
        });
      }
    });

    items.sort((a, b) => a.priority - b.priority);
    return items.slice(0, 5);
  }, [students, inactiveStudents]);

  return (
    <PageShell
      variant="dashboard"
      eyebrow="Coach Dashboard"
      title="Manual DAT Operations"
      subtitle="Roster, plans, practice tests, MQLs, and payments. No predictions, no demo analytics, no generated summaries."
      actions={
        <button className="btn btn-subtle btn--sm" onClick={handleExportAll} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Download size={14} /> Export All Data
        </button>
      }
    >

      {/* Today's Focus */}
      {focusItems.length > 0 && (
        <div className="focus-card">
          <div className="focus-card__header">
            <Target size={16} /> Today's Focus
          </div>
          <div className="focus-card__items">
            {focusItems.map((item, i) => (
              <div key={i} className="focus-card__item">
                <span className={`focus-card__dot focus-card__dot--${item.dot}`} />
                <span>{item.text}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="stat-grid stat-grid-4 mb-md">
        {dashboard.metrics.map((metric) => (
          <div key={metric.label} className="stat-card">
            <div className="stat-card-label">{metric.label}</div>
            <div className="stat-card-value" style={{ color: metric.label === 'Outstanding balance' ? 'var(--danger)' : 'var(--gold)' }}>
              {typeof metric.value === 'number' && metric.label !== 'Student roster' && metric.label !== 'Practice tests logged'
                ? formatCurrency(metric.value)
                : metric.value}
            </div>
            <div className="stat-card-sub">{metric.helper}</div>
          </div>
        ))}
      </div>

      <div className="resp-grid-2col">
        {/* Student Roster */}
        <div className="panel">
          <div className="panel-header">
            <span className="panel-title">Student Roster</span>
            <Link className="btn btn-gold" to="/coach/students">Manage Students</Link>
          </div>
          <div style={{ display: 'grid', gap: 10 }}>
            {dashboard.roster.map((student) => (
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
                    <div className="roster-card__stat" style={{ color: (student.remainingBalance || 0) > 0 ? 'var(--danger)' : 'var(--success)', marginTop: 4 }}>
                      {formatCurrency(student.remainingBalance || 0)}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gap: 18 }}>
          {/* Planning */}
          <div className="panel">
            <div className="panel-header">
              <span className="panel-title">Planning</span>
            </div>
            <div style={{ display: 'grid', gap: 10 }}>
              <Link className="btn btn-subtle" to="/coach/planning-hub">Open Planning Hub</Link>
              <p style={{ fontSize: 13, color: 'var(--text-lo)', lineHeight: 1.7, margin: 0 }}>
                Use Planning Hub to assign Monday-Sunday tasks and review DAT-aware suggested section hours before saving.
              </p>
            </div>
          </div>

          {/* Payments & Calendar */}
          <div className="panel">
            <div className="panel-header">
              <span className="panel-title">Payments & Calendar</span>
            </div>
            <div style={{ display: 'grid', gap: 10 }}>
              <Link className="btn btn-subtle" to="/coach/payments">Open Payment Tracker</Link>
              <div style={{
                padding: '12px 14px',
                borderRadius: 12,
                border: '1px dashed var(--border)',
                background: 'var(--bg-panel-hover)',
                color: 'var(--text-lo)',
                fontSize: 13,
                lineHeight: 1.7,
              }}>
                Calendar integration remains a placeholder.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Inactive Students Warning */}
      {inactiveStudents.length > 0 && (
        <div className="warning-banner mt-md">
          <div className="warning-banner__label">Inactive Students</div>
          <div className="warning-banner__text">
            {inactiveStudents.map(s => s.name).join(', ')} {inactiveStudents.length === 1 ? "hasn't" : "haven't"} logged in this week.
          </div>
        </div>
      )}

      {/* Recent Activity */}
      <div className="panel mt-md">
        <div className="panel-header">
          <span className="panel-title">Recent Student Activity</span>
        </div>
        {recentActivity.length > 0 ? (
          <div style={{ display: 'grid', gap: 8 }}>
            {recentActivity.slice(0, 10).map((item, idx) => (
              <div key={idx} className="activity-item">
                <div>
                  <span className="activity-item__name">{item.studentName}</span>
                  <span className="activity-item__desc">{item.description}</span>
                </div>
                <span className="activity-item__time">{item.timeAgo}</span>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>No recent activity yet.</div>
        )}
      </div>
    </PageShell>
  );
}
