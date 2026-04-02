import { useMemo } from 'react';
import { DollarSign, Calendar, Clock, CreditCard } from 'lucide-react';
import { usePortal } from '../../app/providers/PortalProvider';
import { PageShell } from '../../components/common/PageShell';
import { formatCurrency } from '../../utils/formatters';
import { getStudentPaymentSummary } from '../../utils/selectors';

function formatDatePretty(dateStr) {
  if (!dateStr) return null;
  try {
    const d = new Date(dateStr + 'T12:00:00');
    return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  } catch {
    return dateStr;
  }
}

function getDaysUntil(dateStr) {
  if (!dateStr) return null;
  try {
    const target = new Date(dateStr + 'T12:00:00');
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    const diff = Math.ceil((target - today) / (1000 * 60 * 60 * 24));
    return diff;
  } catch {
    return null;
  }
}

function getUrgencyColor(daysUntil) {
  if (daysUntil === null) return 'var(--text-lo)';
  if (daysUntil < 0) return 'var(--danger)';
  if (daysUntil <= 7) return '#f59e0b';
  return 'var(--success)';
}

function getUrgencyLabel(daysUntil) {
  if (daysUntil === null) return '';
  if (daysUntil < 0) return `${Math.abs(daysUntil)} day${Math.abs(daysUntil) !== 1 ? 's' : ''} overdue`;
  if (daysUntil === 0) return 'Due today';
  if (daysUntil === 1) return 'Due tomorrow';
  if (daysUntil <= 7) return `Due in ${daysUntil} days`;
  return `Due in ${daysUntil} days`;
}

export function StudentPaymentsPage() {
  const { currentStudent, getStudentPayments, studentPayments: allPayments } = usePortal();

  const payments = useMemo(
    () => (currentStudent ? getStudentPayments(currentStudent.id) : []),
    [currentStudent, getStudentPayments],
  );

  const paymentSummary = useMemo(
    () => currentStudent ? getStudentPaymentSummary(currentStudent, allPayments) : null,
    [currentStudent, allPayments],
  );

  if (!currentStudent) {
    return <div style={{ padding: 30, color: 'var(--text-muted)' }}>Loading your payments...</div>;
  }

  const pkgPrice = paymentSummary?.packagePrice || currentStudent.packagePrice || 0;
  const amtPaid = paymentSummary?.amountPaid || currentStudent.amountPaid || 0;
  const balance = paymentSummary?.outstanding || currentStudent.remainingBalance || 0;
  const installmentCount = Number(currentStudent.installmentCount) || 0;
  const installmentAmount = Number(currentStudent.installmentAmount) || 0;
  const nextInstallmentDate = currentStudent.nextInstallmentDate || '';
  const daysUntil = getDaysUntil(nextInstallmentDate);
  const urgencyColor = getUrgencyColor(daysUntil);
  const paidPct = pkgPrice > 0 ? Math.min(100, (amtPaid / pkgPrice) * 100) : 0;

  return (
    <PageShell
      icon={DollarSign}
      title="Payments"
      subtitle="Your payment summary and installment schedule"
    >

      {/* Payment Overview Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
        {/* Package Total */}
        <div style={{
          padding: '20px 24px',
          borderRadius: 16,
          background: 'linear-gradient(135deg, rgba(201,168,76,0.08) 0%, rgba(201,168,76,0.02) 100%)',
          border: '1px solid rgba(201,168,76,0.15)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <CreditCard size={14} style={{ color: 'var(--gold)' }} />
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-lo)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Package Total</span>
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--text-hi)', fontVariantNumeric: 'tabular-nums' }}>
            {formatCurrency(pkgPrice)}
          </div>
        </div>

        {/* Amount Paid */}
        <div style={{
          padding: '20px 24px',
          borderRadius: 16,
          background: 'linear-gradient(135deg, rgba(34,197,94,0.08) 0%, rgba(34,197,94,0.02) 100%)',
          border: '1px solid rgba(34,197,94,0.15)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <DollarSign size={14} style={{ color: 'var(--success)' }} />
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-lo)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Amount Paid</span>
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--success)', fontVariantNumeric: 'tabular-nums' }}>
            {formatCurrency(amtPaid)}
          </div>
          {/* Progress bar */}
          <div style={{ marginTop: 10, height: 4, borderRadius: 4, background: 'rgba(255,255,255,0.06)' }}>
            <div style={{
              height: '100%',
              borderRadius: 4,
              background: 'var(--success)',
              width: `${paidPct}%`,
              transition: 'width 0.4s ease',
            }} />
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-lo)', marginTop: 4 }}>
            {Math.round(paidPct)}% of package total
          </div>
        </div>

        {/* Remaining Balance */}
        <div style={{
          padding: '20px 24px',
          borderRadius: 16,
          background: balance > 0
            ? 'linear-gradient(135deg, rgba(239,68,68,0.08) 0%, rgba(239,68,68,0.02) 100%)'
            : 'linear-gradient(135deg, rgba(34,197,94,0.08) 0%, rgba(34,197,94,0.02) 100%)',
          border: `1px solid ${balance > 0 ? 'rgba(239,68,68,0.15)' : 'rgba(34,197,94,0.15)'}`,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <Clock size={14} style={{ color: balance > 0 ? 'var(--danger)' : 'var(--success)' }} />
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-lo)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Remaining Balance</span>
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: balance > 0 ? 'var(--danger)' : 'var(--success)', fontVariantNumeric: 'tabular-nums' }}>
            {formatCurrency(balance)}
          </div>
          {balance === 0 && (
            <div style={{ fontSize: 12, color: 'var(--success)', marginTop: 4, fontWeight: 600 }}>
              Paid in full
            </div>
          )}
        </div>
      </div>

      {/* Next Installment Banner */}
      {installmentCount > 0 && balance > 0 && (
        <div style={{
          marginBottom: 24,
          padding: '20px 28px',
          borderRadius: 16,
          background: 'linear-gradient(135deg, var(--bg-panel) 0%, var(--bg-inset) 100%)',
          border: `1px solid ${urgencyColor === 'var(--text-lo)' ? 'var(--border)' : urgencyColor}`,
          position: 'relative',
          overflow: 'hidden',
        }}>
          {/* Accent stripe */}
          <div style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: 4,
            background: urgencyColor,
            borderRadius: '16px 0 0 16px',
          }} />

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-lo)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 6 }}>
                Next Installment
              </div>
              <div style={{ fontSize: 32, fontWeight: 800, color: 'var(--text-hi)', fontVariantNumeric: 'tabular-nums', lineHeight: 1.1 }}>
                {formatCurrency(installmentAmount)}
              </div>
              {nextInstallmentDate && (
                <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Calendar size={13} style={{ color: urgencyColor }} />
                  <span style={{ fontSize: 14, color: 'var(--text-hi)', fontWeight: 600 }}>
                    {formatDatePretty(nextInstallmentDate)}
                  </span>
                  {daysUntil !== null && (
                    <span style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: urgencyColor,
                      background: `${urgencyColor}15`,
                      padding: '2px 8px',
                      borderRadius: 999,
                      marginLeft: 4,
                    }}>
                      {getUrgencyLabel(daysUntil)}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 11, color: 'var(--text-lo)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Payment Plan
              </div>
              <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-hi)', marginTop: 2 }}>
                {installmentCount} installments
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-lo)', marginTop: 2 }}>
                {formatCurrency(installmentAmount)} each
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Installment Schedule (if applicable) */}
      {installmentCount > 0 && (
        <div className="panel" style={{ marginBottom: 24 }}>
          <div className="panel-header">
            <span className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Calendar size={15} /> Installment Schedule
            </span>
          </div>
          <div style={{ display: 'grid', gap: 8 }}>
            {Array.from({ length: installmentCount }, (_, i) => {
              // Figure out which installments are paid based on payments made
              const isPaid = (i + 1) * installmentAmount <= amtPaid;
              const isCurrent = !isPaid && i * installmentAmount < amtPaid;
              const installmentNum = i + 1;

              return (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 16px',
                    borderRadius: 12,
                    background: isPaid ? 'rgba(34,197,94,0.06)' : isCurrent ? 'rgba(201,168,76,0.06)' : 'var(--bg-panel-hover)',
                    border: `1px solid ${isPaid ? 'rgba(34,197,94,0.15)' : isCurrent ? 'rgba(201,168,76,0.2)' : 'var(--border)'}`,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 12,
                      fontWeight: 700,
                      background: isPaid ? 'var(--success)' : isCurrent ? 'var(--gold)' : 'var(--bg-inset)',
                      color: isPaid || isCurrent ? '#fff' : 'var(--text-lo)',
                    }}>
                      {isPaid ? '\u2713' : installmentNum}
                    </div>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-hi)' }}>
                        Installment {installmentNum}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-lo)' }}>
                        {isPaid ? 'Paid' : isCurrent ? 'In progress' : 'Upcoming'}
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{
                      fontSize: 15,
                      fontWeight: 700,
                      color: isPaid ? 'var(--success)' : 'var(--text-hi)',
                      fontVariantNumeric: 'tabular-nums',
                    }}>
                      {formatCurrency(installmentAmount)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Payment Log */}
      <div className="panel">
        <div className="panel-header">
          <span className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <DollarSign size={15} /> Payment History
          </span>
          <span style={{ fontSize: 12, color: 'var(--text-lo)' }}>
            {payments.length} entr{payments.length === 1 ? 'y' : 'ies'}
          </span>
        </div>
        {payments.length > 0 ? (
          <div style={{ display: 'grid', gap: 8 }}>
            {payments.map((payment) => (
              <div
                key={payment.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '14px 16px',
                  borderRadius: 12,
                  background: 'var(--bg-panel-hover)',
                  border: '1px solid var(--border)',
                }}
              >
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-hi)' }}>
                    {formatDatePretty(payment.date) || payment.date}
                  </div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
                    <span style={{
                      fontSize: 11,
                      fontWeight: 600,
                      padding: '2px 8px',
                      borderRadius: 999,
                      background: payment.kind === 'Refund' ? 'rgba(239,68,68,0.1)' : 'rgba(34,197,94,0.1)',
                      color: payment.kind === 'Refund' ? 'var(--danger)' : 'var(--success)',
                    }}>
                      {payment.kind}
                    </span>
                    <span style={{ fontSize: 12, color: 'var(--text-lo)' }}>{payment.method}</span>
                    {payment.note && (
                      <span style={{ fontSize: 12, color: 'var(--text-lo)' }}>{payment.note}</span>
                    )}
                  </div>
                </div>
                <div style={{
                  fontSize: 18,
                  fontWeight: 800,
                  color: payment.kind === 'Refund' ? 'var(--danger)' : 'var(--success)',
                  fontVariantNumeric: 'tabular-nums',
                }}>
                  {payment.kind === 'Refund' ? '-' : '+'}{formatCurrency(payment.amount)}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ padding: '30px 20px', textAlign: 'center', color: 'var(--text-lo)', fontSize: 14 }}>
            No payment entries logged yet. Your coach will update this as payments are received.
          </div>
        )}
      </div>
    </PageShell>
  );
}
