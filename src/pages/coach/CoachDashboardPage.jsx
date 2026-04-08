import { Link } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { Clock3, DollarSign, Target, CheckCircle2 } from 'lucide-react';
import { usePortalWithToast } from '../../hooks/usePortalWithToast';
import { PageShell } from '../../components/common/PageShell';
import { DataHealthBanner } from '../../components/DataHealthBanner';
import { formatCurrency } from '../../utils/formatters';
import { getStartOfWeek, toISODate } from '../../utils/date';

export function CoachDashboardPage() {
  const {
    coachDashboard,
    students,
    sessions,
    payments,
    weeklyPlans,
    practiceTests,
    mqlEntries,
    getLastActive,
    saveSession,
    saveStudentPayment,
    taskCompletion,
    getWeeklyPlan,
  } = usePortalWithToast();
  const dashboard = coachDashboard || { metrics: [], roster: [] };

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
    students.forEach((student) => {
      studentMap[student.id] = student.name;
    });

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

  const recentSessions = useMemo(() => sessions.slice(0, 5), [sessions]);

  const currentWeekStart = useMemo(() => toISODate(getStartOfWeek()), []);

  function getStudentWeekCompletion(studentId) {
    const plan = getWeeklyPlan(studentId, currentWeekStart);
    if (!plan) return null;
    const allTasks = plan.days.flatMap((d) => d.tasks || []);
    if (allTasks.length === 0) return null;
    const done = allTasks.filter((t) => taskCompletion[`${studentId}:${t.id}`]).length;
    return { done, total: allTasks.length, pct: Math.round((done / allTasks.length) * 100) };
  }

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
    const week = 7 * 24 * 60 * 60 * 1000;
    const lastDataActivity = {};

    mqlEntries.forEach((entry) => {
      const ts = new Date(entry.createdAt || entry.date || 0).getTime();
      if (!lastDataActivity[entry.studentId] || ts > lastDataActivity[entry.studentId]) {
        lastDataActivity[entry.studentId] = ts;
      }
    });

    practiceTests.forEach((test) => {
      const ts = new Date(test.createdAt || test.takenOn || 0).getTime();
      if (!lastDataActivity[test.studentId] || ts > lastDataActivity[test.studentId]) {
        lastDataActivity[test.studentId] = ts;
      }
    });

    return students.filter((student) => {
      const loginTs = getLastActive(student.email);
      const dataTs = lastDataActivity[student.id] || 0;
      const mostRecent = Math.max(loginTs || 0, dataTs);
      return !mostRecent || (now - mostRecent > week);
    });
  }, [students, mqlEntries, practiceTests, getLastActive]);

  const focusItems = useMemo(() => {
    const items = [];

    students.forEach((student) => {
      if (!student.nextPaymentDate) return;
      const due = new Date(`${student.nextPaymentDate}T12:00:00`);
      const diff = due.getTime() - Date.now();
      const days = Math.ceil(diff / (1000 * 60 * 60 * 24));

      if (days <= 7 && days >= -3) {
        items.push({
          text: days <= 0
            ? `${student.name}'s payment was due ${Math.abs(days)} day${Math.abs(days) !== 1 ? 's' : ''} ago`
            : `${student.name}'s next payment is due in ${days} day${days !== 1 ? 's' : ''}`,
          dot: days <= 0 ? 'danger' : 'warning',
          priority: days <= 0 ? 0 : 1,
        });
      }
    });

    if (inactiveStudents.length > 0) {
      items.push({
        text: `${inactiveStudents.map((student) => student.name).join(', ')} ${inactiveStudents.length === 1 ? "hasn't" : "haven't"} logged in this week`,
        dot: 'warning',
        priority: 2,
      });
    }

    students.forEach((student) => {
      if ((student.remainingBalance || 0) > 500) {
        items.push({
          text: `${student.name} has ${formatCurrency(student.remainingBalance)} outstanding`,
          dot: 'danger',
          priority: 3,
        });
      }
    });

    items.sort((left, right) => left.priority - right.priority);
    return items.slice(0, 5);
  }, [students, inactiveStudents]);

  return (
    <PageShell
      variant="dashboard"
      eyebrow="Coach Dashboard"
      title="Manual DAT Operations"
      subtitle="Roster, plans, practice tests, MQLs, and fast post-session logging. Sessions and payments update package usage automatically."
    >
      <DataHealthBanner />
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

      <div className="stat-grid stat-grid-4 mb-md">
        {(dashboard.metrics || []).map((metric) => (
          <div key={metric.label} className="stat-card">
            <div className="stat-card-label">{metric.label}</div>
            <div
              className="stat-card-value"
              style={{ color: metric.label === 'Outstanding balance' ? 'var(--danger)' : 'var(--gold)' }}
            >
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
            {(dashboard.roster || []).map((student) => (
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
                    {(() => { const comp = getStudentWeekCompletion(student.id); return comp ? (
                      <div style={{ marginTop: 4 }}>
                        <div style={{ fontSize: 11, fontWeight: 700, color: comp.pct === 100 ? 'var(--success)' : comp.pct > 0 ? 'var(--gold)' : 'var(--text-lo)', display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'flex-end' }}>
                          {comp.pct === 100 && <CheckCircle2 size={12} />} {comp.done}/{comp.total} ({comp.pct}%)
                        </div>
                        <div style={{ marginTop: 3, height: 4, borderRadius: 999, background: 'var(--border)', overflow: 'hidden', width: 80, marginLeft: 'auto' }}>
                          <div style={{ height: '100%', borderRadius: 999, width: `${comp.pct}%`, background: comp.pct === 100 ? 'var(--success)' : 'var(--gold)', transition: 'width 0.3s' }} />
                        </div>
                      </div>
                    ) : null; })()}
                    <div
                      className="roster-card__stat"
                      style={{ color: (student.remainingBalance || 0) > 0 ? 'var(--danger)' : 'var(--success)', marginTop: 4 }}
                    >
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
        <div className="warning-banner mt-md">
          <div className="warning-banner__label">Inactive Students</div>
          <div className="warning-banner__text">
            {inactiveStudents.map((student) => student.name).join(', ')} {inactiveStudents.length === 1 ? "hasn't" : "haven't"} logged in this week.
          </div>
        </div>
      )}

      <div className="panel mt-md">
        <div className="panel-header">
          <span className="panel-title">Recent Sessions & Payments</span>
        </div>
        {recentActivity.length > 0 ? (
          <div style={{ display: 'grid', gap: 8 }}>
            {recentActivity.slice(0, 10).map((item) => (
              <div key={item.key} className="activity-item">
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
