import { useEffect, useMemo, useState, useCallback } from 'react';
import { usePortalWithToast } from '../../hooks/usePortalWithToast';
import { formatCurrency } from '../../utils/formatters';
import { DollarSign, Plus, Trash2, Users, CreditCard } from 'lucide-react';
import { EmptyState } from '../../components/EmptyState';
import { PageShell } from '../../components/common/PageShell';
import { TableSkeleton } from '../../components/LoadingSkeleton';

const PAYMENT_METHODS = ['Zelle', 'Venmo', 'Cash', 'Check', 'PayPal', 'Wire', 'Other'];
const PAYMENT_KINDS = ['Payment', 'Deposit', 'Refund', 'Adjustment'];

function emptyPaymentForm() {
  return { date: new Date().toISOString().slice(0, 10), amount: '', method: 'Zelle', kind: 'Payment', note: '' };
}

function emptyTeamForm() {
  return { payee: '', date: new Date().toISOString().slice(0, 10), amount: '', note: '' };
}

export function CoachPaymentsPage() {
  const {
    students, studentPayments, teamPayments,
    updateStudentPaymentSummary, saveStudentPayment, deleteStudentPayment,
    recalcAllPaymentSummaries,
    saveTeamPayment, deleteTeamPayment, loading,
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

  const selectedStudent = students.find(s => s.id === selectedStudentId) || null;

  // On mount, reconcile all student payment summaries from the payment log
  const [hasReconciled, setHasReconciled] = useState(false);
  useEffect(() => {
    if (!loading && !hasReconciled && recalcAllPaymentSummaries) {
      recalcAllPaymentSummaries();
      setHasReconciled(true);
    }
  }, [loading, hasReconciled, recalcAllPaymentSummaries]);

  useEffect(() => {
    if (!selectedStudentId && students.length > 0) setSelectedStudentId(students[0].id);
  }, [selectedStudentId, students]);

  const totalOutstanding = useMemo(() => students.reduce((sum, s) => sum + (Number(s.remainingBalance) || 0), 0), [students]);
  const totalCollected = useMemo(() => students.reduce((sum, s) => sum + (Number(s.amountPaid) || 0), 0), [students]);
  const totalTeamPaid = useMemo(() => teamPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0), [teamPayments]);

  const filteredPayments = useMemo(() => {
    if (!selectedStudentId) return studentPayments;
    return studentPayments.filter(p => p.studentId === selectedStudentId);
  }, [studentPayments, selectedStudentId]);

  // Detect potential duplicate payments (same student + date + amount)
  const duplicateIds = useMemo(() => {
    const seen = {};
    const dupes = new Set();
    studentPayments.forEach(p => {
      const key = `${p.studentId}|${p.date}|${Number(p.amount).toFixed(2)}`;
      if (seen[key]) {
        dupes.add(p.id);
        dupes.add(seen[key]);
      } else {
        seen[key] = p.id;
      }
    });
    return dupes;
  }, [studentPayments]);

  if (loading) {
    return <PageShell icon={DollarSign} title="Payment Tracking" subtitle="Student payments and internal team payouts"><TableSkeleton rows={6} /></PageShell>;
  }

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

  const getName = (id) => students.find(s => s.id === id)?.name || id;

  const getKindClass = (kind) => {
    const k = (kind || '').toLowerCase();
    if (k === 'refund') return 'kind-badge kind-badge--refund';
    if (k === 'adjustment') return 'kind-badge kind-badge--adjustment';
    if (k === 'deposit') return 'kind-badge kind-badge--deposit';
    return 'kind-badge kind-badge--payment';
  };

  return (
    <PageShell
      icon={DollarSign}
      title="Payment Tracking"
      subtitle="Student payments and internal team payouts"
    >
      {/* Stats */}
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

      {/* Tab Switcher */}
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

      {/* STUDENT PAYMENTS TAB */}
      {tab === 'students' && (
        <div className="animate-fade">
          {/* Student Selector + Quick Summary */}
          <div className="panel mb-md">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <select
                className="form-select"
                value={selectedStudentId}
                onChange={e => setSelectedStudentId(e.target.value)}
                style={{ maxWidth: 220 }}
              >
                <option value="">Select student</option>
                {students.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>

              {selectedStudent && (
                <button
                  className="btn btn-gold btn--sm"
                  onClick={() => setShowAddPayment(!showAddPayment)}
                  style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 5 }}
                >
                  <Plus size={14} /> Log Payment
                </button>
              )}
            </div>
          </div>

          {/* Inline Add Payment Form */}
          {showAddPayment && selectedStudent && (
            <div className="panel animate-in mb-md" style={{ borderColor: 'var(--gold-border)' }}>
              <div className="panel-header">
                <span className="panel-title">Log Payment for {selectedStudent.name}</span>
              </div>
              <div style={{ display: 'grid', gap: 12 }}>
                <div className="form-row">
                  <div>
                    <label className="form-label">Date *</label>
                    <input className={`form-input ${paymentErrors.date ? 'form-input--error' : ''}`} type="date" value={paymentForm.date} onChange={e => { setPaymentForm(f => ({ ...f, date: e.target.value })); setPaymentErrors(e2 => ({ ...e2, date: undefined })); }} />
                    {paymentErrors.date && <div className="form-helper form-helper--error">{paymentErrors.date}</div>}
                  </div>
                  <div>
                    <label className="form-label">Amount *</label>
                    <input className={`form-input ${paymentErrors.amount ? 'form-input--error' : ''}`} type="number" min="0" step="0.01" placeholder="0.00" value={paymentForm.amount} onChange={e => { setPaymentForm(f => ({ ...f, amount: e.target.value })); setPaymentErrors(e2 => ({ ...e2, amount: undefined })); }} />
                    {paymentErrors.amount && <div className="form-helper form-helper--error">{paymentErrors.amount}</div>}
                  </div>
                  <div>
                    <label className="form-label">Method</label>
                    <select className="form-select" value={paymentForm.method} onChange={e => setPaymentForm(f => ({ ...f, method: e.target.value }))}>
                      {PAYMENT_METHODS.map(m => <option key={m}>{m}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Kind</label>
                    <select className="form-select" value={paymentForm.kind} onChange={e => setPaymentForm(f => ({ ...f, kind: e.target.value }))}>
                      {PAYMENT_KINDS.map(k => <option key={k}>{k}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="form-label">Note (optional)</label>
                  <input className="form-input" value={paymentForm.note} onChange={e => setPaymentForm(f => ({ ...f, note: e.target.value }))} placeholder="e.g. March installment" />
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

          {/* Student Payment Overview */}
          {selectedStudent && (
            <div className="panel mb-md">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, alignItems: 'end' }}>
                <div>
                  <label className="form-label">Package Cost</label>
                  <input
                    className="form-input tabular-nums"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={selectedStudent.packageCost || ''}
                    onChange={e => updateStudentPaymentSummary(selectedStudent.id, {
                      packageCost: Number(e.target.value) || 0,
                    })}
                  />
                </div>
                <div>
                  <label className="form-label">Next Payment Due</label>
                  <input
                    className="form-input"
                    type="date"
                    value={selectedStudent.nextPaymentDate || ''}
                    onChange={e => updateStudentPaymentSummary(selectedStudent.id, {
                      nextPaymentDate: e.target.value,
                    })}
                  />
                </div>
                <div style={{ display: 'flex', gap: 16, fontSize: 13, color: 'var(--text-mid)', padding: '10px 0' }}>
                  <span>Paid: <strong className="tabular-nums" style={{ color: 'var(--success)' }}>{formatCurrency(selectedStudent.amountPaid || 0)}</strong></span>
                  <span>Balance: <strong className="tabular-nums" style={{ color: selectedStudent.remainingBalance > 0 ? 'var(--danger)' : 'var(--success)' }}>{formatCurrency(selectedStudent.remainingBalance || 0)}</strong></span>
                </div>
              </div>
              <div style={{ marginTop: 6, fontSize: 11, color: 'var(--text-lo)' }}>
                Paid &amp; balance auto-calculate from the payment log below.
              </div>
            </div>
          )}

          {/* Duplicate Warning */}
          {duplicateIds.size > 0 && (
            <div className="warning-banner mb-md" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 15 }}>&#9888;</span>
              <span><strong>{duplicateIds.size} potential duplicate{duplicateIds.size > 1 ? 's' : ''}</strong> detected (same student, date, and amount). Duplicates are highlighted below — delete the extras to clean up.</span>
            </div>
          )}

          {/* Payment Log Table */}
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
                    {filteredPayments.map(p => (
                      <tr key={p.id} style={duplicateIds.has(p.id) ? { background: 'rgba(248,113,113,0.08)', borderLeft: '3px solid var(--danger)' } : undefined}>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          {p.date ? new Date(p.date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '\u2014'}
                        </td>
                        <td>{getName(p.studentId)}</td>
                        <td>
                          <span className={getKindClass(p.kind)}>{p.kind}</span>
                        </td>
                        <td style={{ color: 'var(--text-mid)' }}>{p.method}</td>
                        <td style={{ textAlign: 'right', fontWeight: 600 }} className="tabular-nums">
                          {formatCurrency(p.amount)}
                        </td>
                        <td style={{ color: 'var(--text-lo)', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {p.note || '\u2014'}
                        </td>
                        <td>
                          <button
                            className="btn btn-subtle btn--table-action"
                            onClick={() => { if (window.confirm(`Delete ${formatCurrency(p.amount)} ${p.kind} from ${getName(p.studentId)}?`)) deleteStudentPayment(p.id); }}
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

          {/* Per-student overview cards */}
          <div className="mt-lg">
            <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-hi)', marginBottom: 12 }}>All Students Overview</div>
            <div className="stagger" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 10 }}>
              {students.map(s => {
                const bal = Number(s.remainingBalance) || 0;
                const paid = Number(s.amountPaid) || 0;
                const total = paid + bal;
                const pct = total > 0 ? (paid / total) * 100 : 0;
                return (
                  <div
                    key={s.id}
                    className={`student-overview-card${selectedStudentId === s.id ? ' student-overview-card--active' : ''}`}
                    onClick={() => setSelectedStudentId(s.id)}
                  >
                    <div className="student-overview-card__name">{s.name}</div>
                    <div className="student-overview-card__row">
                      <span style={{ color: 'var(--text-lo)' }}>Paid</span>
                      <span style={{ fontWeight: 600, color: 'var(--success)' }}>{formatCurrency(paid)}</span>
                    </div>
                    <div className="student-overview-card__row">
                      <span style={{ color: 'var(--text-lo)' }}>Balance</span>
                      <span style={{ fontWeight: 600, color: bal > 0 ? 'var(--danger)' : 'var(--success)' }}>{formatCurrency(bal)}</span>
                    </div>
                    <div className="progress-bar mt-sm">
                      <div
                        className={`progress-bar__fill${bal > 0 ? ' progress-bar__fill--warning' : ' progress-bar__fill--success'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    {s.nextPaymentDate && (
                      <div style={{ fontSize: 11, color: 'var(--text-lo)', marginTop: 6 }}>
                        Next: {s.nextPaymentDate}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TEAM PAYOUTS TAB */}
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

          {/* Add Team Payment Form */}
          {showAddTeam && (
            <div className="panel animate-in mb-md" style={{ borderColor: 'var(--gold-border)' }}>
              <div className="panel-header">
                <span className="panel-title">New Internal Payout</span>
              </div>
              <div style={{ display: 'grid', gap: 12 }}>
                <div className="form-row">
                  <div>
                    <label className="form-label">Payee</label>
                    <input className="form-input" value={teamForm.payee} onChange={e => setTeamForm(f => ({ ...f, payee: e.target.value }))} placeholder="Farwa, Sarah, etc." />
                  </div>
                  <div>
                    <label className="form-label">Date</label>
                    <input className="form-input" type="date" value={teamForm.date} onChange={e => setTeamForm(f => ({ ...f, date: e.target.value }))} />
                  </div>
                  <div>
                    <label className="form-label">Amount</label>
                    <input className="form-input" type="number" min="0" step="0.01" placeholder="0.00" value={teamForm.amount} onChange={e => setTeamForm(f => ({ ...f, amount: e.target.value }))} />
                  </div>
                </div>
                <div>
                  <label className="form-label">Note (optional)</label>
                  <input className="form-input" value={teamForm.note} onChange={e => setTeamForm(f => ({ ...f, note: e.target.value }))} placeholder="e.g. March coaching hours" />
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button className="btn btn-gold" onClick={handleAddTeamPayment}>Save Payout</button>
                  <button className="btn btn-subtle" onClick={() => setShowAddTeam(false)}>Cancel</button>
                </div>
              </div>
            </div>
          )}

          {/* Team Payment Log */}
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
                    {teamPayments.map(p => (
                      <tr key={p.id}>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          {p.date ? new Date(p.date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '\u2014'}
                        </td>
                        <td style={{ fontWeight: 600 }}>{p.payee}</td>
                        <td style={{ textAlign: 'right', fontWeight: 600 }} className="tabular-nums">
                          {formatCurrency(p.amount)}
                        </td>
                        <td style={{ color: 'var(--text-lo)' }}>{p.note || '\u2014'}</td>
                        <td>
                          <button
                            className="btn btn-subtle btn--table-action"
                            onClick={() => { if (window.confirm(`Delete ${formatCurrency(p.amount)} payout to ${p.payee}?`)) deleteTeamPayment(p.id); }}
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
