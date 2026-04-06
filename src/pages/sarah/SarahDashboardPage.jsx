import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Users, DollarSign, BarChart3 } from 'lucide-react';
import { usePortalWithToast } from '../../hooks/usePortalWithToast';
import { PageShell } from '../../components/common/PageShell';
import { MetricCard } from '../../components/common/MetricCard';
import { SectionCard } from '../../components/common/SectionCard';
import { EmptyState } from '../../components/EmptyState';
import { formatCurrency, formatHours } from '../../utils/formatters';
import { formatDate } from '../../utils/date';
import { usePortal } from '../../app/providers/PortalProvider';
import { isSessionCountedForUsage } from '../../utils/selectors';

export function SarahDashboardPage() {
  const { sessions, students, teamPayments, mqlEntries, loading } = usePortalWithToast();
  const { sarahStudentIds } = usePortal();

  // Filter to Sarah's students only
  const myStudents = useMemo(
    () => students.filter((s) => sarahStudentIds.includes(s.id)),
    [students, sarahStudentIds],
  );

  const myStudentIds = useMemo(() => new Set(myStudents.map((s) => s.id)), [myStudents]);

  // Sessions for Sarah's students
  const mySessions = useMemo(
    () => sessions.filter((s) => myStudentIds.has(s.studentId) || s.coach === 'Sarah'),
    [sessions, myStudentIds],
  );

  // MQL entries for PAT & QR only, for Sarah's students
  const myMQL = useMemo(
    () => mqlEntries.filter((e) => myStudentIds.has(e.studentId) && (e.section === 'PAT' || e.section === 'QR')),
    [mqlEntries, myStudentIds],
  );

  // Payments from Thomas to Sarah
  const myPayments = useMemo(
    () => teamPayments.filter((p) => (p.payee || '').toLowerCase().includes('sarah')),
    [teamPayments],
  );

  const totalHours = useMemo(
    () => mySessions.reduce((sum, s) => sum + (isSessionCountedForUsage(s) ? (Number(s.hours) || 0) : 0), 0),
    [mySessions],
  );

  const totalEarned = useMemo(
    () => myPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0),
    [myPayments],
  );

  const recentSessions = useMemo(() => {
    return [...mySessions]
      .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
      .slice(0, 6);
  }, [mySessions]);

  const studentMap = useMemo(() => {
    const map = {};
    students.forEach((s) => { map[s.id] = s.name; });
    return map;
  }, [students]);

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
      title="Sarah's Dashboard"
      subtitle="Overview of your students, sessions, and earnings"
    >
      <div className="metric-grid metric-grid--four">
        <MetricCard label="My Students" value={myStudents.length} helper="Active PAT & QR students" />
        <MetricCard label="Hours Delivered" value={formatHours(totalHours)} helper="From completed sessions" />
        <MetricCard label="Total Earned" value={formatCurrency(totalEarned)} helper="Payments from Thomas" />
        <MetricCard label="MQL Entries" value={myMQL.length} helper="PAT & QR missed questions" />
      </div>

      <div className="resp-grid-2col">
        {/* Student roster */}
        <div className="panel">
          <div className="panel-header">
            <span className="panel-title">My Students</span>
            <Link className="btn btn-gold btn--sm" to="/coach/sarah/students">View All</Link>
          </div>
          {myStudents.length === 0 ? (
            <EmptyState icon={Users} title="No students assigned" subtitle="Students with Coach = Sarah will appear here." />
          ) : (
            <div style={{ display: 'grid', gap: 8 }}>
              {myStudents.map((s) => {
                const studentSessions = mySessions.filter((sess) => sess.studentId === s.id);
                const studentHours = studentSessions.reduce((sum, sess) => sum + (isSessionCountedForUsage(sess) ? (Number(sess.hours) || 0) : 0), 0);
                const studentMQL = myMQL.filter((e) => e.studentId === s.id).length;
                return (
                  <div
                    key={s.id}
                    style={{
                      padding: '10px 14px',
                      borderRadius: 10,
                      border: '1px solid var(--border)',
                      background: 'var(--bg-panel-hover)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-hi)' }}>{s.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--gold)', fontWeight: 600 }}>{formatHours(studentHours)} hrs</div>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-lo)', marginTop: 4 }}>
                      {studentSessions.length} session{studentSessions.length !== 1 ? 's' : ''} · {studentMQL} MQL entr{studentMQL !== 1 ? 'ies' : 'y'}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent sessions */}
        <div className="panel">
          <div className="panel-header">
            <span className="panel-title">Recent Sessions</span>
            <Link className="btn btn-gold btn--sm" to="/coach/sarah/sessions">View All</Link>
          </div>
          {recentSessions.length === 0 ? (
            <EmptyState icon={Clock} title="No sessions yet" subtitle="Log your first session from the Session Log page." />
          ) : (
            <div style={{ display: 'grid', gap: 8 }}>
              {recentSessions.map((s) => (
                <div
                  key={s.id}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: '1px solid var(--border)',
                    background: 'var(--bg-panel-hover)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-hi)' }}>
                      {s.studentName || studentMap[s.studentId] || s.studentId}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--gold)' }}>{formatHours(s.hours)} hrs</div>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-lo)', marginTop: 4 }}>
                    {formatDate(s.date)} {s.topicSummary ? `· ${s.topicSummary}` : ''} {s.note ? `· ${s.note}` : ''}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick links */}
      <div className="panel mt-md">
        <div className="panel-header">
          <span className="panel-title">Quick Actions</span>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link className="btn btn-gold" to="/coach/sarah/sessions">
            <Clock size={14} /> Log Session
          </Link>
          <Link className="btn btn-subtle" to="/coach/sarah/mql">
            <BarChart3 size={14} /> PAT & QR MQL
          </Link>
          <Link className="btn btn-subtle" to="/coach/sarah/payments">
            <DollarSign size={14} /> View Payments
          </Link>
        </div>
      </div>
    </PageShell>
  );
}
