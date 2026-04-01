import { useEffect, useMemo, useState, useCallback } from 'react';
import { usePortalWithToast } from '../../hooks/usePortalWithToast';
import { formatCurrency } from '../../utils/formatters';
import { DollarSign, Plus, Trash2, Users, CreditCard, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { EmptyState } from '../../components/EmptyState';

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
    saveTeamPayment, deleteTeamPayment,
  } = usePortalWithToast();

  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [summaryForm, setSummaryForm] = useState({ amountPaid: '', remainingBalance: '', nextPaymentDate: '' });
  const [paymentForm, setPaymentForm] = useState(emptyPaymentForm());
  const [teamForm, setTeamForm] = useState(emptyTeamForm());
  const [showAddPayment, setShowAddPayment] = useState(false);
  const [showAddTeam, setShowAddTeam] = useState(false);
  const [tab, setTab] = useState('students'); // 'students' | 'team'

  const selectedStudent = students.find(s => s.id === selectedStudentId) || null;

  useEffect(() => {
    if (!selectedStudentId && students.length > 0) setSelectedStudentId(students[0].id);
  }, [selectedStudentId, students]);

  useEffect(() => {
    if (!selectedStudent) return;
    setSummaryForm({
      amountPaid: selectedStudent.amountPaid || 0,
      remainingBalance: selectedStudent.remainingBalance || 0,
      nextPaymentDate: selectedStudent.nextPaymentDate || '',
    });
  }, [selectedStudent]);

  const totalOutstanding = useMemo(() => students.reduce((sum, s) => sum + (Number(s.remainingBalance) || 0), 0), [students]);
  const totalCollected = useMemo(() => students.reduce((sum, s) => sum + (Number(s.amountPaid) || 0), 0), [students]);
  const totalTeamPaid = useMemo(() => teamPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0), [teamPayments]);

  const filteredPayments = useMemo(() => {
    if (!selectedStudentId) return studentPayments;
    return studentPayments.filter(p => p.studentId === selectedStudentId);
  }, [studentPayments, selectedStudentId]);

  const handleSaveSummary = useCallback(() => {
    if (!selectedStudent) return;
    updateStudentPaymentSummary(selectedStudent.id, summaryForm);
  }, [selectedStudent, summaryForm, updateStudentPaymentSummary]);

  const handleAddPayment = useCallback(() => {
    if (!selectedStudent || !paymentForm.amount) return;
    saveStudentPayment(selectedStudent.id, { ...paymentForm, amount: Number(paymentForm.amount) || 0 });
    setPaymentForm(emptyPaymentForm());
    setShowAddPayment(false);
  }, [selectedStudent, paymentForm, saveStudentPayment]);

  const handleAddTeamPayment = useCallback(() => {
    if (!teamForm.payee || !teamForm.amount) return;
    saveTeamPayment({ ...teamForm, amount: Number(teamForm.amount) || 0 });
    setTeamForm(emptyTeamForm());
    setShowAddTeam(false);
  }, [teamForm, saveTeamPayment]);

  const getName = (id) => students.find(s => s.id === id)?.name || id;

  return (
    <div className="animate-in">
      {/* Header */}
      <div className="section-header" style={{ marginBottom: 20 }}>
        <div>
          <div className="section-header-title">Payment Tracking</div>
          <div className="section-header-sub">Student payments and internal team payouts</div>
        </div>
      </div>

      {/* Stats */}
      <div className="stat-grid stat-grid-4 stagger" style={{ marginBottom: 24 }}>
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
          <div className="panel" style={{ marginBottom: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 14, padding: 0 }}>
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
                  <>
                    <div style={{ display: 'flex', gap: 16, fontSize: 13, color: 'var(--text-mid)', flexWrap: 'wrap' }}>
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
          </div>

          {/* Inline Add Payment Form */}
          {showAddPayment && selectedStudent && (
            <div className="panel animate-in" style={{ marginBottom: 16, borderColor: 'var(--gold-border)' }}>
              <div className="panel-header">
                <span className="panel-title">Log Payment for {selectedStudent.name}</span>
              </div>
              <div style={{ display: 'grid', gap: 12, padding: '4px 0 0' }}>
                <div className="form-row">
                  <div>
                    <label className="form-label">Date</label>
                    <input className="form-input" type="date" value={paymentForm.date} onChange={e => setPaymentForm(f => ({ ...f, date: e.target.value }))} />
                  </div>
                  <div>
                    <label className="form-label">Amount</label>
                    <input className="form-input" type="number" min="0" step="0.01" placeholder="0.00" value={paymentForm.amount} onChange={e => setPaymentForm(f => ({ ...f, amount: e.target.value }))} />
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
                  <button className="btn btn-gold" onClick={handleAddPayment}>Save Payment</button>
                  <button className="btn btn-subtle" onClick={() => setShowAddPayment(false)}>Cancel</button>
                </div>
              </div>
            </div>
          )}

          {/* Edit Summary (collapsible) */}
          {selectedStudent && (
            <details className="panel" style={{ marginBottom: 16 }}>
              <summary style={{ cursor: 'pointer', padding: '12px 0 0', fontSize: 13, fontWeight: 600, color: 'var(--text-mid)', display: 'flex', alignItems: 'center', gap: 6, listStyle: 'none' }}>
                <ChevronDown size={14} /> Edit Payment Summary for {selectedStudent.name}
              </summary>
              <div style={{ display: 'grid', gap: 12, paddingTop: 14 }}>
                <div className="form-row">
                  <div>
                    <label className="form-label">Amount Paid</label>
                    <input className="form-input" type="number" min="0" step="0.01" value={summaryForm.amountPaid} onChange={e => setSummaryForm(f => ({ ...f, amountPaid: e.target.value }))} />
                  </div>
                  <div>
                    <label className="form-label">Remaining Balance</label>
                    <input className="form-input" type="number" min="0" step="0.01" value={summaryForm.remainingBalance} onChange={e => setSummaryForm(f => ({ ...f, remainingBalance: e.target.value }))} />
                  </div>
                  <div>
                    <label className="form-label">Next Payment Date</label>
                    <input className="form-input" type="date" value={summaryForm.nextPaymentDate} onChange={e => setSummaryForm(f => ({ ...f, nextPaymentDate: e.target.value }))} />
                  </div>
                </div>
                <button className="btn btn-gold btn--sm" onClick={handleSaveSummary} style={{ justifySelf: 'start' }}>
                  Update Summary
                </button>
              </div>
            </details>
          )}

          {/* Payment Log Table */}
          <div className="panel" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-hi)' }}>
                Payment Log {selectedStudent ? `\u2014 ${selectedStudent.name}` : ''}
              </span>
              <span style={{ fontSize: 12, color: 'var(--text-lo)' }}>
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
                    {filteredPayments.map(p => {
                      const isRefund = p.kind === 'Refund' || p.kind === 'Adjustment';
                      return (
                        <tr key={p.id}>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            {p.date ? new Date(p.date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—'}
                          </td>
                          <td>{getName(p.studentId)}</td>
                          <td>
                            <span style={{
                              padding: '2px 8px', borderRadius: 6, fontSize: 11, fontWeight: 600,
                              background: isRefund ? 'rgba(248,113,113,0.1)' : 'rgba(74,222,128,0.1)',
                              color: isRefund ? 'var(--danger)' : 'var(--success)',
                            }}>
                              {p.kind}
                            </span>
                          </td>
                          <td style={{ color: 'var(--text-mid)' }}>{p.method}</td>
                          <td style={{ textAlign: 'right', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                            {formatCurrency(p.amount)}
                          </td>
                          <td style={{ color: 'var(--text-lo)', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {p.note || '—'}
                          </td>
                          <td>
                            <button
                              className="btn btn-subtle btn--sm"
                              onClick={() => { if (window.confirm(`Delete ${formatCurrency(p.amount)} ${p.kind} from ${getName(p.studentId)}?`)) deleteStudentPayment(p.id); }}
                              style={{ padding: '3px 6px', minHeight: 'auto', color: 'var(--danger)' }}
                              title="Delete"
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Per-student overview cards */}
          <div style={{ marginTop: 20 }}>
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
                    className={selectedStudentId === s.id ? 'card-highlighted' : 'card-interactive'}
                    onClick={() => setSelectedStudentId(s.id)}
                    style={{ padding: 14 }}
                  >
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-hi)', marginBottom: 8 }}>{s.name}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                      <span style={{ color: 'var(--text-lo)' }}>Paid</span>
                      <span style={{ fontWeight: 600, color: 'var(--success)' }}>{formatCurrency(paid)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 8 }}>
                      <span style={{ color: 'var(--text-lo)' }}>Balance</span>
                      <span style={{ fontWeight: 600, color: bal > 0 ? 'var(--danger)' : 'var(--success)' }}>{formatCurrency(bal)}</span>
                    </div>
                    <div className="progress-bar">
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
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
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
            <div className="panel animate-in" style={{ marginBottom: 16, borderColor: 'var(--gold-border)' }}>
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
                          {p.date ? new Date(p.date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}
                        </td>
                        <td style={{ fontWeight: 600 }}>{p.payee}</td>
                        <td style={{ textAlign: 'right', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                          {formatCurrency(p.amount)}
                        </td>
                        <td style={{ color: 'var(--text-lo)' }}>{p.note || '—'}</td>
                        <td>
                          <button
                            className="btn btn-subtle btn--sm"
                            onClick={() => { if (window.confirm(`Delete ${formatCurrency(p.amount)} payout to ${p.payee}?`)) deleteTeamPayment(p.id); }}
                            style={{ padding: '3px 6px', minHeight: 'auto', color: 'var(--danger)' }}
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
    </div>
  );
}
