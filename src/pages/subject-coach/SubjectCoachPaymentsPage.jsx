import { useMemo } from 'react';
import { DollarSign, Clock } from 'lucide-react';
import { PageShell } from '../../components/common/PageShell';
import { MetricCard } from '../../components/common/MetricCard';
import { SectionCard } from '../../components/common/SectionCard';
import { EmptyState } from '../../components/EmptyState';
import { formatCurrency, formatHours } from '../../utils/formatters';
import { isSessionCountedForUsage } from '../../utils/selectors';
import { useSubjectCoachScope } from '../../hooks/useSubjectCoachScope';

export function SubjectCoachPaymentsPage() {
  const {
    coachName,
    isMasterView,
    loading,
    activeStudents,
    activeSessions,
    activePayments,
  } = useSubjectCoachScope();

  const totalHours = useMemo(() => (
    activeSessions.reduce(
      (sum, session) => sum + (isSessionCountedForUsage(session) ? (Number(session.hours) || 0) : 0),
      0,
    )
  ), [activeSessions]);

  const totalEarned = useMemo(() => (
    activePayments.reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0)
  ), [activePayments]);

  const studentHours = useMemo(() => {
    const map = {};
    activeStudents.forEach((student) => {
      map[student.id] = { name: student.name, hours: 0, sessions: 0 };
    });
    activeSessions.forEach((session) => {
      if (!map[session.studentId]) return;
      map[session.studentId].sessions += 1;
      if (isSessionCountedForUsage(session)) map[session.studentId].hours += Number(session.hours) || 0;
    });
    return Object.values(map).sort((left, right) => right.hours - left.hours);
  }, [activeStudents, activeSessions]);

  if (loading) {
    return (
      <PageShell icon={DollarSign} title="Hours & Payments" subtitle="Track hours delivered and payouts">
        <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-lo)' }}>Loading...</div>
      </PageShell>
    );
  }

  return (
    <PageShell
      icon={DollarSign}
      title="Hours & Payments"
      subtitle={
        isMasterView
          ? 'Track hours delivered and subject-coach payouts'
          : `Track hours delivered and payments received by ${coachName}`
      }
    >
      <div className="metric-grid metric-grid--three">
        <MetricCard label="Total Hours" value={formatHours(totalHours)} helper="All completed sessions" />
        <MetricCard
          label={isMasterView ? 'Total Payouts' : 'Total Earned'}
          value={formatCurrency(totalEarned)}
          helper={isMasterView ? 'Across subject coaching' : 'Payments from Thomas'}
        />
        <MetricCard label="Total Sessions" value={activeSessions.length} helper="Across all students" />
      </div>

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
                {studentHours.map((student) => (
                  <tr key={student.name}>
                    <td style={{ fontWeight: 600 }}>{student.name}</td>
                    <td style={{ textAlign: 'right' }} className="tabular-nums">{student.sessions}</td>
                    <td style={{ textAlign: 'right', fontWeight: 600, color: 'var(--gold)' }} className="tabular-nums">
                      {formatHours(student.hours)}
                    </td>
                  </tr>
                ))}
                <tr style={{ borderTop: '2px solid var(--border)' }}>
                  <td style={{ fontWeight: 700 }}>Total</td>
                  <td style={{ textAlign: 'right', fontWeight: 700 }} className="tabular-nums">{activeSessions.length}</td>
                  <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--gold)' }} className="tabular-nums">
                    {formatHours(totalHours)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <SectionCard title={isMasterView ? 'Subject Coach Payout Log' : 'Payment Log from Thomas'} className="mt-md">
        {activePayments.length === 0 ? (
          <EmptyState
            icon={DollarSign}
            title="No payments recorded"
            subtitle={
              isMasterView
                ? 'Internal payouts for subject coaches will appear here.'
                : `Payments logged with payee '${coachName}' will appear here.`
            }
          />
        ) : (
          <div className="table-shell">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  {isMasterView && <th>Payee</th>}
                  <th style={{ textAlign: 'right' }}>Amount</th>
                  <th>Note</th>
                </tr>
              </thead>
              <tbody>
                {activePayments.map((payment) => (
                  <tr key={payment.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {payment.date
                        ? new Date(`${payment.date}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                        : '\u2014'}
                    </td>
                    {isMasterView && <td>{payment.payee || '\u2014'}</td>}
                    <td style={{ textAlign: 'right', fontWeight: 600, color: 'var(--success)' }} className="tabular-nums">
                      {formatCurrency(payment.amount)}
                    </td>
                    <td style={{ color: 'var(--text-lo)' }}>{payment.note || '\u2014'}</td>
                  </tr>
                ))}
                <tr style={{ borderTop: '2px solid var(--border)' }}>
                  <td style={{ fontWeight: 700 }}>Total</td>
                  {isMasterView && <td />}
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
