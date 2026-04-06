import { useMemo } from 'react';
import { DollarSign, Clock } from 'lucide-react';
import { usePortalWithToast } from '../../hooks/usePortalWithToast';
import { usePortal } from '../../app/providers/PortalProvider';
import { PageShell } from '../../components/common/PageShell';
import { MetricCard } from '../../components/common/MetricCard';
import { SectionCard } from '../../components/common/SectionCard';
import { EmptyState } from '../../components/EmptyState';
import { formatCurrency, formatHours } from '../../utils/formatters';
import { isSessionCountedForUsage } from '../../utils/selectors';

export function SarahPaymentsPage() {
  const { sessions, students, teamPayments, loading } = usePortalWithToast();
  const { sarahStudentIds } = usePortal();

  const myStudents = useMemo(
    () => students.filter((s) => sarahStudentIds.includes(s.id)),
    [students, sarahStudentIds],
  );
  const myStudentIds = useMemo(() => new Set(myStudents.map((s) => s.id)), [myStudents]);

  const mySessions = useMemo(
    () => sessions.filter((s) => myStudentIds.has(s.studentId) || s.coach === 'Sarah'),
    [sessions, myStudentIds],
  );

  // Payments from Thomas to Sarah
  const myPayments = useMemo(
    () => [...teamPayments.filter((p) => (p.payee || '').toLowerCase().includes('sarah'))]
      .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0)),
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

  // Per-student hours breakdown
  const studentHours = useMemo(() => {
    const map = {};
    myStudents.forEach((s) => { map[s.id] = { name: s.name, hours: 0, sessions: 0 }; });
    mySessions.forEach((s) => {
      if (!map[s.studentId]) return;
      map[s.studentId].sessions++;
      if (isSessionCountedForUsage(s)) map[s.studentId].hours += Number(s.hours) || 0;
    });
    return Object.values(map).sort((a, b) => b.hours - a.hours);
  }, [myStudents, mySessions]);

  if (loading) {
    return (
      <PageShell icon={DollarSign} title="Hours & Payments" subtitle="Track hours delivered and payments from Thomas">
        <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-lo)' }}>Loading...</div>
      </PageShell>
    );
  }

  return (
    <PageShell
      icon={DollarSign}
      title="Hours & Payments"
      subtitle="Track hours delivered and payments received from Thomas"
    >
      <div className="metric-grid metric-grid--three">
        <MetricCard label="Total Hours" value={formatHours(totalHours)} helper="All completed sessions" />
        <MetricCard label="Total Earned" value={formatCurrency(totalEarned)} helper="Payments from Thomas" />
        <MetricCard label="Total Sessions" value={mySessions.length} helper="Across all students" />
      </div>

      {/* Hours breakdown by student */}
      <SectionCard title="Hours by Student">
        {studentHours.length === 0 ? (
          <EmptyState icon={Clock} title="No sessions logged" subtitle="Log sessions to see hours breakdown." />
        ) : (
          <div className="table-shell">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th style={{ textAlign: 'right' }}>Sessions</th>
                  <th style={{ textAlign: 'right' }}>Hours Delivered</th>
                </tr>
              </thead>
              <tbody>
                {studentHours.map((s) => (
                  <tr key={s.name}>
                    <td style={{ fontWeight: 600 }}>{s.name}</td>
                    <td style={{ textAlign: 'right' }} className="tabular-nums">{s.sessions}</td>
                    <td style={{ textAlign: 'right', fontWeight: 600, color: 'var(--gold)' }} className="tabular-nums">
                      {formatHours(s.hours)}
                    </td>
                  </tr>
                ))}
                <tr style={{ borderTop: '2px solid var(--border)' }}>
                  <td style={{ fontWeight: 700 }}>Total</td>
                  <td style={{ textAlign: 'right', fontWeight: 700 }} className="tabular-nums">{mySessions.length}</td>
                  <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--gold)' }} className="tabular-nums">
                    {formatHours(totalHours)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      {/* Payment log from Thomas */}
      <SectionCard title="Payment Log from Thomas" className="mt-md">
        {myPayments.length === 0 ? (
          <EmptyState
            icon={DollarSign}
            title="No payments recorded"
            subtitle="Payments logged by Thomas under 'Internal Payouts' with payee 'Sarah' will appear here."
          />
        ) : (
          <div className="table-shell">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                  <th>Note</th>
                </tr>
              </thead>
              <tbody>
                {myPayments.map((p) => (
                  <tr key={p.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {p.date
                        ? new Date(`${p.date}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                        : '\u2014'}
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 600, color: 'var(--success)' }} className="tabular-nums">
                      {formatCurrency(p.amount)}
                    </td>
                    <td style={{ color: 'var(--text-lo)' }}>{p.note || '\u2014'}</td>
                  </tr>
                ))}
                <tr style={{ borderTop: '2px solid var(--border)' }}>
                  <td style={{ fontWeight: 700 }}>Total</td>
                  <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--success)' }} className="tabular-nums">
                    {formatCurrency(totalEarned)}
                  </td>
                  <td />
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </PageShell>
  );
}
