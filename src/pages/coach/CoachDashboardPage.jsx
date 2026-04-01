import { Link } from 'react-router-dom';
import { useMemo } from 'react';
import { usePortal } from '../../app/providers/PortalProvider';
import { useToast } from '../../components/Toast';
import { getCoachDashboardSnapshot } from '../../utils/selectors';
import { formatCurrency } from '../../utils/formatters';
import { Download } from 'lucide-react';

export function CoachDashboardPage() {
  const { showToast } = useToast();
  const { students, payments, weeklyPlans, practiceTests, mqlEntries, getLastActive } = usePortal();
  const dashboard = getCoachDashboardSnapshot({ students, payments, weeklyPlans, practiceTests, mqlEntries });

  const handleExportAll = () => {
    const csvify = (headers, rows) => [headers, ...rows].map(r => r.map(c => `"${String(c || '').replace(/"/g, '""')}"`).join(',')).join('\n');

    // Students CSV
    const studentsCsv = csvify(
      ['Portal ID', 'Name', 'Email', 'Phone', 'Program', 'Phase', 'Status', 'Test Date', 'Hours Used', 'Hours Remaining', 'Amount Paid', 'Balance'],
      students.map(s => [s.id, s.name, s.email, s.phone, s.program, s.phase, s.status, s.testDate, s.usedHours || 0, s.remainingHours || 0, s.amountPaid || 0, s.remainingBalance || 0])
    );

    // MQL CSV
    const mqlCsv = csvify(
      ['Student ID', 'Section', 'Error Type', 'Question Ref', 'Explanation', 'Action Item', 'Date'],
      mqlEntries.map(e => [e.studentId, e.section, e.errorType, e.questionReference, e.explanation, e.actionItem, e.date])
    );

    // Payments CSV
    const paymentsCsv = csvify(
      ['Student ID', 'Date', 'Amount', 'Method', 'Kind', 'Note'],
      payments.map(p => [p.studentId, p.date, p.amount, p.method, p.kind, p.note])
    );

    // Create individual downloads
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

    // Build a map of each student's most recent data activity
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

  return (
    <div className="animate-in">
      <div style={{
        background: 'var(--gold-bg)',
        border: '1px solid var(--gold-border)',
        borderRadius: 'var(--r-xl)',
        padding: '30px 34px',
        marginBottom: 24,
      }}
      >
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '2px', textTransform: 'uppercase', color: 'var(--gold-dim)', marginBottom: 12 }}>
          Coach Dashboard
        </div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 700, color: 'var(--text-hi)', marginBottom: 8 }}>
          Manual DAT Operations
        </div>
        <div style={{ fontSize: 14, color: 'var(--text-lo)', lineHeight: 1.7 }}>
          Roster, plans, practice tests, MQLs, and payments. No predictions, no demo analytics, no generated summaries.
        </div>
      </div>

      <div className="stat-grid stat-grid-4" style={{ marginBottom: 18 }}>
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
        <div className="panel">
          <div className="panel-header">
            <span className="panel-title">Student Roster</span>
            <Link className="btn btn-gold" to="/coach/students">Manage Students</Link>
          </div>
          <div style={{ display: 'grid', gap: 10 }}>
            {dashboard.roster.map((student) => (
              <Link
                key={student.id}
                to={`/coach/students/${student.id}`}
                style={{
                  padding: '14px 16px',
                  borderRadius: 14,
                  border: '1px solid var(--border)',
                  background: 'var(--bg-panel-hover)',
                  textDecoration: 'none',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'start' }}>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-hi)' }}>{student.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-lo)', marginTop: 4 }}>
                      Last practice test: {student.latestPracticeTest ? `PT ${student.latestPracticeTest.testNumber} on ${student.latestPracticeTest.date || student.latestPracticeTest.takenOn}` : 'none'}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-lo)' }}>
                      Next payment due: {student.nextPaymentDate || 'not set'}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 13, color: 'var(--text-lo)' }}>
                      {student.currentPlan?.status || 'no plan'}
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: (student.remainingBalance || 0) > 0 ? 'var(--danger)' : 'var(--success)', marginTop: 4 }}>
                      {formatCurrency(student.remainingBalance || 0)}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gap: 18 }}>
          <div className="panel">
            <div className="panel-header">
              <span className="panel-title">Planning</span>
            </div>
            <div style={{ display: 'grid', gap: 10 }}>
              <Link className="btn btn-subtle" to="/coach/planning-hub">Open Planning Hub</Link>
              <div style={{ fontSize: 13, color: 'var(--text-lo)', lineHeight: 1.7 }}>
                Use Planning Hub to assign Monday-Sunday tasks and review DAT-aware suggested section hours before saving.
              </div>
            </div>
          </div>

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
              }}
              >
                Calendar integration remains a placeholder, but the dashboard keeps the link point visible so scheduling can be added later without changing the manual data model.
              </div>
            </div>
          </div>
        </div>
      </div>

      {inactiveStudents.length > 0 && (
        <div style={{
          marginTop: 18, padding: '16px 20px', borderRadius: 'var(--r-md)',
          background: 'var(--warning-bg)', border: '1px solid var(--warning-border)',
        }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--warning)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '1px' }}>
            Inactive Students
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-mid)', lineHeight: 1.7 }}>
            {inactiveStudents.map(s => s.name).join(', ')} {inactiveStudents.length === 1 ? 'hasn\'t' : 'haven\'t'} logged in this week.
          </div>
        </div>
      )}

      <div className="panel" style={{ marginTop: 18 }}>
        <div className="panel-header">
          <span className="panel-title">Recent Student Activity</span>
        </div>
        {recentActivity.length > 0 ? (
          <div style={{ display: 'grid', gap: 8 }}>
            {recentActivity.slice(0, 10).map((item, idx) => (
              <div key={idx} style={{
                padding: '10px 14px', borderRadius: 10,
                border: '1px solid var(--border)', background: 'var(--bg-panel-hover)',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12,
              }}>
                <div>
                  <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-hi)' }}>{item.studentName}</span>
                  <span style={{ fontSize: 12, color: 'var(--text-lo)', marginLeft: 8 }}>{item.description}</span>
                </div>
                <span style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{item.timeAgo}</span>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>No recent activity yet.</div>
        )}
      </div>
    </div>
  );
}
