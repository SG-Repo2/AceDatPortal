import { Link } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { usePortalWithToast } from '../../hooks/usePortalWithToast';
import { getCoachDashboardSnapshot } from '../../utils/selectors';
import { formatCurrency } from '../../utils/formatters';
import { Clock3, DollarSign } from 'lucide-react';

export function CoachDashboardPage() {
  const {
    students,
    sessions,
    payments,
    weeklyPlans,
    practiceTests,
    mqlEntries,
    getLastActive,
    saveSession,
    saveStudentPayment,
  } = usePortalWithToast();
  const dashboard = getCoachDashboardSnapshot({ students, sessions, payments, weeklyPlans, practiceTests, mqlEntries });
  const [sessionForm, setSessionForm] = useState({
    studentId: '',
    date: new Date().toISOString().slice(0, 16),
    durationValue: '1',
    durationUnit: 'hours',
    note: '',
  });
  const [paymentForm, setPaymentForm] = useState({
    studentId: '',
    amount: '',
    date: new Date().toISOString().slice(0, 10),
    note: '',
  });

  useEffect(() => {
    if (students.length === 0) return;
    setSessionForm((current) => (
      current.studentId ? current : { ...current, studentId: students[0].id }
    ));
    setPaymentForm((current) => (
      current.studentId ? current : { ...current, studentId: students[0].id }
    ));
  }, [students]);

  const recentActivity = useMemo(() => {
    const studentMap = {};
    students.forEach((student) => { studentMap[student.id] = student.name; });

    const activities = [
      ...sessions.map((session) => ({
        key: `session-${session.id}`,
        studentName: session.studentName || studentMap[session.studentId] || session.studentId,
        description: `logged a ${session.hours}h session`,
        date: new Date(session.date || 0),
      })),
      ...payments.map((payment) => ({
        key: `payment-${payment.id}`,
        studentName: studentMap[payment.studentId] || payment.studentId,
        description: `logged ${formatCurrency(payment.amount)} payment`,
        date: new Date(payment.date || 0),
      })),
    ].filter((item) => !Number.isNaN(item.date.getTime()));

    activities.sort((left, right) => right.date - left.date);

    const now = Date.now();
    return activities.map((item) => {
      const diff = now - item.date.getTime();
      let timeAgo = '';
      if (diff < 3600000) timeAgo = `${Math.max(1, Math.round(diff / 60000))}m ago`;
      else if (diff < 86400000) timeAgo = `${Math.round(diff / 3600000)}h ago`;
      else timeAgo = `${Math.round(diff / 86400000)}d ago`;
      return { ...item, timeAgo };
    });
  }, [students, sessions, payments]);

  const recentSessions = useMemo(
    () => sessions.slice(0, 5),
    [sessions],
  );

  const handleSessionSubmit = async (event) => {
    event.preventDefault();
    if (!sessionForm.studentId) return;

    const durationValue = Number(sessionForm.durationValue) || 0;
    if (durationValue <= 0) return;

    const student = students.find((entry) => entry.id === sessionForm.studentId);
    const hours = sessionForm.durationUnit === 'minutes'
      ? Number((durationValue / 60).toFixed(2))
      : durationValue;

    await saveSession({
      studentId: sessionForm.studentId,
      studentName: student?.name || '',
      date: sessionForm.date,
      hours,
      note: sessionForm.note.trim(),
      topicSummary: sessionForm.note.trim() || 'Coaching session',
      status: 'Completed',
    });

    setSessionForm((current) => ({
      ...current,
      date: new Date().toISOString().slice(0, 16),
      durationValue: '1',
      durationUnit: 'hours',
      note: '',
    }));
  };

  const handlePaymentSubmit = async (event) => {
    event.preventDefault();
    if (!paymentForm.studentId || !paymentForm.amount) return;

    await saveStudentPayment(paymentForm.studentId, {
      amount: Number(paymentForm.amount) || 0,
      date: paymentForm.date,
      method: 'Manual',
      kind: 'Payment',
      note: paymentForm.note.trim(),
    });

    setPaymentForm((current) => ({
      ...current,
      amount: '',
      date: new Date().toISOString().slice(0, 10),
      note: '',
    }));
  };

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
          Roster, plans, practice tests, MQLs, and fast post-session logging. Sessions and payments update package usage automatically.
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

      <div className="dashboard-grid">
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
              <span className="panel-title">Log Recent Session</span>
            </div>
            <form onSubmit={handleSessionSubmit} style={{ display: 'grid', gap: 10 }}>
              <label>
                <div className="form-label">Student</div>
                <select
                  className="form-select"
                  value={sessionForm.studentId}
                  onChange={(event) => setSessionForm((current) => ({ ...current, studentId: event.target.value }))}
                >
                  <option value="">Select student</option>
                  {students.map((student) => (
                    <option key={student.id} value={student.id}>{student.name}</option>
                  ))}
                </select>
              </label>
              <label>
                <div className="form-label">Date</div>
                <input
                  className="form-input"
                  type="datetime-local"
                  value={sessionForm.date}
                  onChange={(event) => setSessionForm((current) => ({ ...current, date: event.target.value }))}
                />
              </label>
              <div className="resp-grid-2col" style={{ gap: 10 }}>
                <label>
                  <div className="form-label">Duration</div>
                  <input
                    className="form-input"
                    type="number"
                    min="0"
                    step="0.25"
                    value={sessionForm.durationValue}
                    onChange={(event) => setSessionForm((current) => ({ ...current, durationValue: event.target.value }))}
                  />
                </label>
                <label>
                  <div className="form-label">Unit</div>
                  <select
                    className="form-select"
                    value={sessionForm.durationUnit}
                    onChange={(event) => setSessionForm((current) => ({ ...current, durationUnit: event.target.value }))}
                  >
                    <option value="hours">Hours</option>
                    <option value="minutes">Minutes</option>
                  </select>
                </label>
              </div>
              <label>
                <div className="form-label">Session Notes</div>
                <textarea
                  className="form-textarea"
                  rows={4}
                  placeholder="Paste Zoom summary or quick notes..."
                  value={sessionForm.note}
                  onChange={(event) => setSessionForm((current) => ({ ...current, note: event.target.value }))}
                />
              </label>
              <button className="btn btn-gold" type="submit">
                <Clock3 size={14} /> Log Session
              </button>
            </form>
          </div>

          <div className="panel">
            <div className="panel-header">
              <span className="panel-title">Log Payment</span>
            </div>
            <form onSubmit={handlePaymentSubmit} style={{ display: 'grid', gap: 10 }}>
              <label>
                <div className="form-label">Student</div>
                <select
                  className="form-select"
                  value={paymentForm.studentId}
                  onChange={(event) => setPaymentForm((current) => ({ ...current, studentId: event.target.value }))}
                >
                  <option value="">Select student</option>
                  {students.map((student) => (
                    <option key={student.id} value={student.id}>{student.name}</option>
                  ))}
                </select>
              </label>
              <label>
                <div className="form-label">Amount Paid</div>
                <input
                  className="form-input"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={paymentForm.amount}
                  onChange={(event) => setPaymentForm((current) => ({ ...current, amount: event.target.value }))}
                />
              </label>
              <label>
                <div className="form-label">Date</div>
                <input
                  className="form-input"
                  type="date"
                  value={paymentForm.date}
                  onChange={(event) => setPaymentForm((current) => ({ ...current, date: event.target.value }))}
                />
              </label>
              <label>
                <div className="form-label">Notes</div>
                <textarea
                  className="form-textarea"
                  rows={3}
                  placeholder="Optional payment notes..."
                  value={paymentForm.note}
                  onChange={(event) => setPaymentForm((current) => ({ ...current, note: event.target.value }))}
                />
              </label>
              <button className="btn btn-gold" type="submit">
                <DollarSign size={14} /> Log Payment
              </button>
              <Link className="btn btn-subtle" to="/coach/payments">Open Full Payment Tracker</Link>
            </form>
          </div>

          <div className="panel">
            <div className="panel-header">
              <span className="panel-title">Recent Sessions</span>
            </div>
            {recentSessions.length > 0 ? (
              <div style={{ display: 'grid', gap: 8 }}>
                {recentSessions.map((session) => (
                  <div
                    key={session.id}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 12,
                      border: '1px solid var(--border)',
                      background: 'var(--bg-panel-hover)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-hi)' }}>
                        {session.studentName}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--gold)' }}>
                        {session.hours}h
                      </div>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-lo)', marginTop: 4 }}>
                      {session.date} {session.note ? `· ${session.note}` : ''}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                No sessions logged yet.
              </div>
            )}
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
          <span className="panel-title">Recent Sessions & Payments</span>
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
