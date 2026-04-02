import { useEffect, useMemo, useState, useCallback } from 'react';
import { DollarSign, Plus, Trash2, Users, CreditCard } from 'lucide-react';
import { usePortalWithToast } from '../../hooks/usePortalWithToast';
import { formatCurrency } from '../../utils/formatters';
import { EmptyState } from '../../components/EmptyState';
import { PageShell } from '../../components/common/PageShell';
import { TableSkeleton } from '../../components/LoadingSkeleton';

const PAYMENT_METHODS = ['Zelle', 'Venmo', 'Cash', 'Check', 'PayPal', 'Wire', 'Other'];
const PAYMENT_KINDS = ['Payment', 'Deposit', 'Refund', 'Adjustment', 'Charge'];

function emptyPaymentForm() {
  return { date: new Date().toISOString().slice(0, 10), amount: '', method: 'Zelle', kind: 'Payment', note: '' };
}

function emptyTeamForm() {
  return { payee: '', date: new Date().toISOString().slice(0, 10), amount: '', note: '' };
}

export function CoachPaymentsPage() {
  const {
    students,
    studentPayments,
    teamPayments,
    saveStudentPayment,
    deleteStudentPayment,
    saveTeamPayment,
    deleteTeamPayment,
    loading,
  } = usePortalWithToast();

  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [paymentForm, setPaymentForm] = useState(emptyPaymentForm());
  const [teamForm, setTeamForm] = useState(emptyTeamForm());
  const [showAddPayment, setShowAddPayment] = useState(false);
  const [showAddTeam, setShowAddTeam] = useState(false);
  const [tab, setTab] = useState('students');
  const [paymentErrors, setPaymentErrors] = useState({});
  const [teamErrors, setTeamErrors] = useState({});
  const [saving, setSaving] = useState(null);

  const selectedStudent = students.find((student) => student.id === selectedStudentId) || null;

  useEffect(() => {
    if (!selectedStudentId && students.length > 0) setSelectedStudentId(students[0].id);
  }, [selectedStudentId, students]);

  const totalOutstanding = useMemo(
    () => students.reduce((sum, student) => sum + (Number(student.remainingBalance) || 0), 0),
    [students],
  );
  const totalCollected = useMemo(
    () => students.reduce((sum, student) => sum + (Number(student.amountPaid) || 0), 0),
    [students],
  );
  const totalTeamPaid = useMemo(
    () => teamPayments.reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0),
    [teamPayments],
  );

  const filteredPayments = useMemo(() => {
    if (!selectedStudentId) return studentPayments;
    return studentPayments.filter((payment) => payment.studentId === selectedStudentId);
  }, [studentPayments, selectedStudentId]);

  const duplicateIds = useMemo(() => {
    const seen = {};
    const dupes = new Set();

    studentPayments.forEach((payment) => {
      const key = `${payment.studentId}|${payment.date}|${Number(payment.amount).toFixed(2)}`;
      if (seen[key]) {
        dupes.add(payment.id);
        dupes.add(seen[key]);
      } else {
        seen[key] = payment.id;
      }
    });

    return dupes;
  }, [studentPayments]);

  const handleAddPayment = useCallback(() => {
    const errors = {};
    if (!paymentForm.date) errors.date = 'Date is required';
    if (!paymentForm.amount || Number(paymentForm.amount) <= 0) errors.amount = 'Enter a valid amount';
    if (!selectedStudent) errors.student = 'Select a student first';
    setPaymentErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving('payment');
    saveStudentPayment(selectedStudent.id, { ...paymentForm, amount: Number(paymentForm.amount) || 0 });
    setTimeout(() => {
      setSaving(null);
      setPaymentForm(emptyPaymentForm());
      setShowAddPayment(false);
      setPaymentErrors({});
    }, 400);
  }, [selectedStudent, paymentForm, saveStudentPayment]);

  const handleAddTeamPayment = useCallback(() => {
    const errors = {};
    if (!teamForm.payee?.trim()) errors.payee = 'Payee name is required';
    if (!teamForm.amount || Number(teamForm.amount) <= 0) errors.amount = 'Enter a valid amount';
    if (!teamForm.date) errors.date = 'Date is required';
    setTeamErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving('team');
    saveTeamPayment({ ...teamForm, amount: Number(teamForm.amount) || 0 });
    setTimeout(() => {
      setSaving(null);
      setTeamForm(emptyTeamForm());
      setShowAddTeam(false);
      setTeamErrors({});
    }, 400);
  }, [teamForm, saveTeamPayment]);

  const getName = (studentId) => students.find((student) => student.id === studentId)?.name || studentId;

  const getKindClass = (kind) => {
    const normalizedKind = (kind || '').toLowerCase();
    if (normalizedKind === 'refund') return 'kind-badge kind-badge--refund';
    if (normalizedKind === 'adjustment') return 'kind-badge kind-badge--adjustment';
    if (normalizedKind === 'deposit') return 'kind-badge kind-badge--deposit';
    if (normalizedKind === 'charge') return 'kind-badge kind-badge--charge';
    return 'kind-badge kind-badge--payment';
  };

  if (loading) {
    return (
      <PageShell icon={DollarSign} title="Payment Tracking" subtitle="Student payments and internal team payouts">
        <TableSkeleton rows={6} />
      </PageShell>
    );
  }

  return (
    <PageShell
      icon={DollarSign}
      title="Payment Tracking"
      subtitle="Student payments and internal team payouts"
    >
      <div className="stat-grid stat-grid-4 stagger mb-lg">
        <div className="card-stat">
          <div className="card-stat__label">Students</div>
          <div className="card-stat__value" style={{ color: 'var(--gold)' }}>{students.length}</div>
        </div>
        <div className="card-stat">
          <div className="card-stat__label">Collected</div>
          <div className="card-stat__value" style={{ color: 'var(--success)' }}>{formatCurrency(totalCollected)}</div>
        </div>
        <div className="card-stat">
          <div className="card-stat__label">Outstanding</div>
          <div className="card-stat__value" style={{ color: totalOutstanding > 0 ? 'var(--danger)' : 'var(--success)' }}>
            {formatCurrency(totalOutstanding)}
          </div>
        </div>
        <div className="card-stat">
          <div className="card-stat__label">Team Payouts</div>
          <div className="card-stat__value">{formatCurrency(totalTeamPaid)}</div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 0, marginBottom: 20, borderBottom: '1px solid var(--border)' }}>
        <button
          className={`tab-btn ${tab === 'students' ? 'tab-btn--active' : ''}`}
          onClick={() => setTab('students')}
          style={{ display: 'flex', alignItems: 'center', gap: 6 }}
        >
          <Users size={15} /> Student Payments
        </button>
        <button
          className={`tab-btn ${tab === 'team' ? 'tab-btn--active' : ''}`}
          onClick={() => setTab('team')}
          style={{ display: 'flex', alignItems: 'center', gap: 6 }}
        >
          <CreditCard size={15} /> Internal Payouts
        </button>
      </div>

      {tab === 'students' && (
        <div className="animate-fade">
          <div className="panel mb-md">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <select
                className="form-select"
                value={selectedStudentId}
                onChange={(event) => setSelectedStudentId(event.target.value)}
                style={{ maxWidth: 220 }}
              >
                <option value="">Select student</option>
                {students.map((student) => <option key={student.id} value={student.id}>{student.name}</option>)}
              </select>

              {selectedStudent && (
                <>
                  <div style={{ display: 'flex', gap: 16, fontSize: 13, color: 'var(--text-mid)', flexWrap: 'wrap' }}>
                    <span>Package: <strong style={{ color: 'var(--text-hi)' }}>{formatCurrency(selectedStudent.packagePrice || 0)}</strong></span>
                    <span>Paid: <strong style={{ color: 'var(--success)' }}>{formatCurrency(selectedStudent.amountPaid || 0)}</strong></span>
                    <span>Balance: <strong style={{ color: selectedStudent.remainingBalance > 0 ? 'var(--danger)' : 'var(--success)' }}>{formatCurrency(selectedStudent.remainingBalance || 0)}</strong></span>
                    {selectedStudent.nextPaymentDate && (
                      <span>Next: <strong style={{ color: 'var(--text-hi)' }}>{selectedStudent.nextPaymentDate}</strong></span>
                    )}
                  </div>
                  <button
                    className="btn btn-gold btn--sm"
                    onClick={() => setShowAddPayment(!showAddPayment)}
                    style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 5 }}
                  >
                    <Plus size={14} /> Log Payment
                  </button>
                </>
              )}
            </div>
          </div>

          {showAddPayment && selectedStudent && (
            <div className="panel animate-in mb-md" style={{ borderColor: 'var(--gold-border)' }}>
              <div className="panel-header">
                <span className="panel-title">Log Payment for {selectedStudent.name}</span>
              </div>
              <div style={{ display: 'grid', gap: 12 }}>
                <div className="form-row">
                  <div>
                    <label className="form-label">Date *</label>
                    <input
                      className={`form-input ${paymentErrors.date ? 'form-input--error' : ''}`}
                      type="date"
                      value={paymentForm.date}
                      onChange={(event) => {
                        setPaymentForm((current) => ({ ...current, date: event.target.value }));
                        setPaymentErrors((current) => ({ ...current, date: undefined }));
                      }}
                    />
                    {paymentErrors.date && <div className="form-helper form-helper--error">{paymentErrors.date}</div>}
                  </div>
                  <div>
                    <label className="form-label">Amount *</label>
                    <input
                      className={`form-input ${paymentErrors.amount ? 'form-input--error' : ''}`}
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      value={paymentForm.amount}
                      onChange={(event) => {
                        setPaymentForm((current) => ({ ...current, amount: event.target.value }));
                        setPaymentErrors((current) => ({ ...current, amount: undefined }));
                      }}
                    />
                    {paymentErrors.amount && <div className="form-helper form-helper--error">{paymentErrors.amount}</div>}
                  </div>
                  <div>
                    <label className="form-label">Method</label>
                    <select
                      className="form-select"
                      value={paymentForm.method}
                      onChange={(event) => setPaymentForm((current) => ({ ...current, method: event.target.value }))}
                    >
                      {PAYMENT_METHODS.map((method) => <option key={method}>{method}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Kind</label>
                    <select
                      className="form-select"
                      value={paymentForm.kind}
                      onChange={(event) => setPaymentForm((current) => ({ ...current, kind: event.target.value }))}
                    >
                      {PAYMENT_KINDS.map((kind) => <option key={kind}>{kind}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="form-label">Note (optional)</label>
                  <input
                    className="form-input"
                    value={paymentForm.note}
                    onChange={(event) => setPaymentForm((current) => ({ ...current, note: event.target.value }))}
                    placeholder="e.g. March installment"
                  />
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button className="btn btn-gold" onClick={handleAddPayment} disabled={saving === 'payment'}>
                    {saving === 'payment' ? 'Saving...' : 'Save Payment'}
                  </button>
                  <button className="btn btn-subtle" onClick={() => { setShowAddPayment(false); setPaymentErrors({}); }}>Cancel</button>
                </div>
              </div>
            </div>
          )}

          {selectedStudent && (
            <div className="panel mb-md">
              <div className="panel-header">
                <span className="panel-title">Derived Payment Summary</span>
              </div>
              <div style={{ display: 'grid', gap: 12 }}>
                <div style={{ fontSize: 13, color: 'var(--text-lo)', lineHeight: 1.6 }}>
                  Amount paid and remaining balance are calculated automatically from the payment log below.
                  To change these values, add or delete payment records instead of editing totals directly.
                </div>
                <div className="form-row">
                  <div>
                    <div className="form-label">Package Total</div>
                    <div className="form-input" style={{ display: 'flex', alignItems: 'center', background: 'var(--bg-panel-hover)' }}>
                      {formatCurrency(selectedStudent.packagePrice || 0)}
                    </div>
                  </div>
                  <div>
                    <div className="form-label">Amount Paid</div>
                    <div className="form-input" style={{ display: 'flex', alignItems: 'center', background: 'var(--bg-panel-hover)' }}>
                      {formatCurrency(selectedStudent.amountPaid || 0)}
                    </div>
                  </div>
                  <div>
                    <div className="form-label">Remaining Balance</div>
                    <div className="form-input" style={{ display: 'flex', alignItems: 'center', background: 'var(--bg-panel-hover)' }}>
                      {formatCurrency(selectedStudent.remainingBalance || 0)}
                    </div>
                  </div>
                  <div>
                    <div className="form-label">Next Payment Date</div>
                    <div className="form-input" style={{ display: 'flex', alignItems: 'center', background: 'var(--bg-panel-hover)' }}>
                      {selectedStudent.nextPaymentDate || 'Not set'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {duplicateIds.size > 0 && (
            <div className="warning-banner mb-md" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 15 }}>&#9888;</span>
              <span><strong>{duplicateIds.size} potential duplicate{duplicateIds.size > 1 ? 's' : ''}</strong> detected (same student, date, and amount). Duplicates are highlighted below.</span>
            </div>
          )}

          <div className="panel" style={{ padding: 0, overflow: 'hidden' }}>
            <div className="table-header">
              <span className="table-header__title">
                Payment Log {selectedStudent ? `\u2014 ${selectedStudent.name}` : ''}
              </span>
              <span className="table-header__meta">
                {filteredPayments.length} entr{filteredPayments.length === 1 ? 'y' : 'ies'}
              </span>
            </div>
            {filteredPayments.length === 0 ? (
              <EmptyState
                icon={DollarSign}
                title="No payments recorded"
                subtitle={selectedStudent ? `Log the first payment for ${selectedStudent.name}.` : 'Select a student to see their payments.'}
              />
            ) : (
              <div className="table-shell" style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Student</th>
                      <th>Kind</th>
                      <th>Method</th>
                      <th style={{ textAlign: 'right' }}>Amount</th>
                      <th>Note</th>
                      <th style={{ width: 44 }} />
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPayments.map((payment) => (
                      <tr key={payment.id} style={duplicateIds.has(payment.id) ? { background: 'rgba(248,113,113,0.08)', borderLeft: '3px solid var(--danger)' } : undefined}>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          {payment.date ? new Date(`${payment.date}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '\u2014'}
                        </td>
                        <td>{getName(payment.studentId)}</td>
                        <td>
                          <span className={getKindClass(payment.kind)}>{payment.kind}</span>
                        </td>
                        <td style={{ color: 'var(--text-mid)' }}>{payment.method}</td>
                        <td style={{ textAlign: 'right', fontWeight: 600 }} className="tabular-nums">
                          {formatCurrency(payment.amount)}
                        </td>
                        <td style={{ color: 'var(--text-lo)', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {payment.note || '\u2014'}
                        </td>
                        <td>
                          <button
                            className="btn btn-subtle btn--table-action"
                            onClick={() => {
                              if (window.confirm(`Delete ${formatCurrency(payment.amount)} ${payment.kind} from ${getName(payment.studentId)}?`)) {
                                deleteStudentPayment(payment.id);
                              }
                            }}
                            style={{ color: 'var(--danger)' }}
                            title="Delete"
                          >
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="mt-lg">
            <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-hi)', marginBottom: 12 }}>All Students Overview</div>
            <div className="stagger" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 10 }}>
              {students.map((student) => {
                const balance = Number(student.remainingBalance) || 0;
                const paid = Number(student.amountPaid) || 0;
                const total = paid + balance;
                const pct = total > 0 ? (paid / total) * 100 : 0;

                return (
                  <div
                    key={student.id}
                    className={`student-overview-card${selectedStudentId === student.id ? ' student-overview-card--active' : ''}`}
                    onClick={() => setSelectedStudentId(student.id)}
                  >
                    <div className="student-overview-card__name">{student.name}</div>
                    <div className="student-overview-card__row">
                      <span style={{ color: 'var(--text-lo)' }}>Paid</span>
                      <span style={{ fontWeight: 600, color: 'var(--success)' }}>{formatCurrency(paid)}</span>
                    </div>
                    <div className="student-overview-card__row">
                      <span style={{ color: 'var(--text-lo)' }}>Balance</span>
                      <span style={{ fontWeight: 600, color: balance > 0 ? 'var(--danger)' : 'var(--success)' }}>{formatCurrency(balance)}</span>
                    </div>
                    <div className="progress-bar mt-sm">
                      <div
                        className={`progress-bar__fill${balance > 0 ? ' progress-bar__fill--warning' : ' progress-bar__fill--success'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    {student.nextPaymentDate && (
                      <div style={{ fontSize: 11, color: 'var(--text-lo)', marginTop: 6 }}>
                        Next: {student.nextPaymentDate}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {tab === 'team' && (
        <div className="animate-fade">
          <div className="flex-between mb-md">
            <div style={{ fontSize: 13, color: 'var(--text-lo)' }}>
              {teamPayments.length} payout{teamPayments.length !== 1 ? 's' : ''} totaling <strong style={{ color: 'var(--text-hi)' }}>{formatCurrency(totalTeamPaid)}</strong>
            </div>
            <button
              className="btn btn-gold btn--sm"
              onClick={() => setShowAddTeam(!showAddTeam)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <Plus size={14} /> Add Payout
            </button>
          </div>

          {showAddTeam && (
            <div className="panel animate-in mb-md" style={{ borderColor: 'var(--gold-border)' }}>
              <div className="panel-header">
                <span className="panel-title">New Internal Payout</span>
              </div>
              <div style={{ display: 'grid', gap: 12 }}>
                <div className="form-row">
                  <div>
                    <label className="form-label">Payee</label>
                    <input
                      className={`form-input ${teamErrors.payee ? 'form-input--error' : ''}`}
                      value={teamForm.payee}
                      onChange={(event) => {
                        setTeamForm((current) => ({ ...current, payee: event.target.value }));
                        setTeamErrors((current) => ({ ...current, payee: undefined }));
                      }}
                      placeholder="Farwa, Sarah, etc."
                    />
                    {teamErrors.payee && <div className="form-helper form-helper--error">{teamErrors.payee}</div>}
                  </div>
                  <div>
                    <label className="form-label">Date</label>
                    <input
                      className={`form-input ${teamErrors.date ? 'form-input--error' : ''}`}
                      type="date"
                      value={teamForm.date}
                      onChange={(event) => {
                        setTeamForm((current) => ({ ...current, date: event.target.value }));
                        setTeamErrors((current) => ({ ...current, date: undefined }));
                      }}
                    />
                    {teamErrors.date && <div className="form-helper form-helper--error">{teamErrors.date}</div>}
                  </div>
                  <div>
                    <label className="form-label">Amount</label>
                    <input
                      className={`form-input ${teamErrors.amount ? 'form-input--error' : ''}`}
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      value={teamForm.amount}
                      onChange={(event) => {
                        setTeamForm((current) => ({ ...current, amount: event.target.value }));
                        setTeamErrors((current) => ({ ...current, amount: undefined }));
                      }}
                    />
                    {teamErrors.amount && <div className="form-helper form-helper--error">{teamErrors.amount}</div>}
                  </div>
                </div>
                <div>
                  <label className="form-label">Note (optional)</label>
                  <input
                    className="form-input"
                    value={teamForm.note}
                    onChange={(event) => setTeamForm((current) => ({ ...current, note: event.target.value }))}
                    placeholder="e.g. March coaching hours"
                  />
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button className="btn btn-gold" onClick={handleAddTeamPayment} disabled={saving === 'team'}>
                    {saving === 'team' ? 'Saving...' : 'Save Payout'}
                  </button>
                  <button className="btn btn-subtle" onClick={() => { setShowAddTeam(false); setTeamErrors({}); }}>Cancel</button>
                </div>
              </div>
            </div>
          )}

          <div className="panel" style={{ padding: 0, overflow: 'hidden' }}>
            {teamPayments.length === 0 ? (
              <EmptyState
                icon={CreditCard}
                title="No payouts recorded"
                subtitle="Log internal team payments here."
              />
            ) : (
              <div className="table-shell" style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Payee</th>
                      <th style={{ textAlign: 'right' }}>Amount</th>
                      <th>Note</th>
                      <th style={{ width: 44 }} />
                    </tr>
                  </thead>
                  <tbody>
                    {teamPayments.map((payment) => (
                      <tr key={payment.id}>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          {payment.date ? new Date(`${payment.date}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '\u2014'}
                        </td>
                        <td style={{ fontWeight: 600 }}>{payment.payee}</td>
                        <td style={{ textAlign: 'right', fontWeight: 600 }} className="tabular-nums">
                          {formatCurrency(payment.amount)}
                        </td>
                        <td style={{ color: 'var(--text-lo)' }}>{payment.note || '\u2014'}</td>
                        <td>
                          <button
                            className="btn btn-subtle btn--table-action"
                            onClick={() => {
                              if (window.confirm(`Delete ${formatCurrency(payment.amount)} payout to ${payment.payee}?`)) {
                                deleteTeamPayment(payment.id);
                              }
                            }}
                            style={{ color: 'var(--danger)' }}
                            title="Delete"
                          >
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </PageShell>
  );
}
