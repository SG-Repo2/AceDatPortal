import { useState, useMemo, useCallback } from 'react';
import { usePortal } from '../../app/providers/PortalProvider';
import { useToast } from '../../components/Toast';

function emptyForm() {
  return {
    date: new Date().toISOString().slice(0, 10),
    amount: '',
    from: 'Thomas',
    method: 'Zelle',
    description: '',
    notes: '',
  };
}

const FARWA_SPLIT = 0.6;

export function FarwaPaymentsPage() {
  const {
    payments,
    saveTeamPayment,
    deleteTeamPayment,
    currentProfile,
    students,
    farwaStudentIds,
  } = usePortal();
  const coachName = currentProfile?.name?.split(' ')[0] || 'Farwa';
  const { showToast } = useToast();

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);

  // Filter to team payouts (Farwa's payments from Thomas)
  const teamPayments = useMemo(() => {
    return (Array.isArray(payments) ? payments : [])
      .filter(p => p.isTeamPayout === true && p.coachName === coachName)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [payments]);

  // Calculate summary stats — 60% of student revenue
  const stats = useMemo(() => {
    const totalPaidOut = teamPayments.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);

    // Student revenue for Farwa's students
    const studentPayments = (Array.isArray(payments) ? payments : [])
      .filter(p => !p.isTeamPayout && farwaStudentIds.includes(p.studentId));
    const totalStudentRevenue = studentPayments.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
    const totalOwed = totalStudentRevenue * FARWA_SPLIT;
    const balance = totalOwed - totalPaidOut;

    // This month
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const thisMonthRevenue = studentPayments
      .filter(p => {
        if (!p.date) return false;
        const pDate = new Date(p.date);
        return pDate.getMonth() === currentMonth && pDate.getFullYear() === currentYear;
      })
      .reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
    const thisMonthOwed = thisMonthRevenue * FARWA_SPLIT;

    return {
      totalPaidOut,
      totalOwed,
      balance,
      thisMonthOwed,
    };
  }, [teamPayments, payments, farwaStudentIds]);

  const resetForm = useCallback(() => {
    setForm(emptyForm());
    setShowForm(false);
  }, []);

  const handleSubmit = useCallback((e) => {
    e.preventDefault();
    if (!form.date || !form.amount) {
      showToast('Date and Amount are required', 'warning');
      return;
    }

    const payload = {
      id: `TP-${Date.now()}`,
      studentId: null, // Team payouts aren't per-student
      date: form.date,
      amount: parseFloat(form.amount),
      kind: 'Team Payout',
      notes: form.notes,
      method: form.method,
      isTeamPayout: true,
      coachName: coachName,
      createdAt: new Date().toISOString(),
    };

    setSaving(true);
    try { saveTeamPayment(payload); } finally { setSaving(false); }
    resetForm();
  }, [form, saveTeamPayment, resetForm]);

  const handleDelete = useCallback((payment) => {
    if (window.confirm(`Delete payment of $${parseFloat(payment.amount).toFixed(2)} from ${payment.date}?`)) {
      deleteTeamPayment(payment.id);
    }
  }, [deleteTeamPayment]);

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr + 'T12:00:00');
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' });
    } catch {
      return dateStr;
    }
  };

  const formatMoney = (amount) => {
    const num = parseFloat(amount) || 0;
    return `$${num.toFixed(2)}`;
  };

  return (
    <div className="fw-page">
      {/* Header */}
      <div className="fw-label">Financials</div>
      <h1 className="fw-title">Payments <em>Received</em></h1>
      <p className="fw-subtitle">You earn 60% of total student revenue. Track payouts received from Thomas here.</p>

      {/* Summary Cards */}
      <div className="fw-pay-summary">
        <div className="fw-pay-card">
          <div className="fw-pay-card-label">Total Owed (60%)</div>
          <div className="fw-pay-card-value">
            {formatMoney(stats.totalOwed)}
          </div>
          <div className="fw-pay-card-sub">all time</div>
        </div>

        <div className="fw-pay-card">
          <div className="fw-pay-card-label">Paid Out</div>
          <div className="fw-pay-card-value">
            {formatMoney(stats.totalPaidOut)}
          </div>
          <div className="fw-pay-card-sub">received</div>
        </div>

        <div className="fw-pay-card">
          <div className="fw-pay-card-label">Balance</div>
          <div className="fw-pay-card-value" style={stats.balance > 0 ? { color: 'var(--fw-amber)' } : {}}>
            {formatMoney(stats.balance)}
          </div>
          <div className="fw-pay-card-sub">{stats.balance > 0 ? 'outstanding' : 'settled'}</div>
        </div>

        <div className="fw-pay-card">
          <div className="fw-pay-card-label">This Month</div>
          <div className="fw-pay-card-value">
            {formatMoney(stats.thisMonthOwed)}
          </div>
          <div className="fw-pay-card-sub">owed (60%)</div>
        </div>
      </div>

      {/* Count & Log Button */}
      <div className="fw-flex-between">
        <div className="fw-label" style={{ marginBottom: 0 }}>
          {teamPayments.length} payment{teamPayments.length !== 1 ? 's' : ''} logged
        </div>
        <button
          className="fw-btn fw-btn-gold fw-btn-sm"
          onClick={() => { resetForm(); setShowForm(true); }}
        >
          + Log Payment
        </button>
      </div>

      {/* Add Payment Form (Accordion) */}
      <div className="fw-accordion">
        <button
          className="fw-accordion-header"
          onClick={() => setShowForm(!showForm)}
        >
          <span>{showForm ? 'Hide' : 'Show'} Payment Form</span>
          <span className="fw-accordion-icon">{showForm ? '−' : '+'}</span>
        </button>
        <div className={`fw-accordion-body ${showForm ? 'open' : ''}`}>
          <form onSubmit={handleSubmit}>
            <div className="fw-form-row">
              <div className="fw-form-group">
                <label>Date</label>
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  required
                />
              </div>
              <div className="fw-form-group">
                <label>Amount ($)</label>
                <input
                  type="number"
                  placeholder="0.00"
                  step="0.01"
                  min="0"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  required
                />
              </div>
              <div className="fw-form-group">
                <label>From</label>
                <input
                  type="text"
                  value={form.from}
                  onChange={(e) => setForm({ ...form, from: e.target.value })}
                  disabled
                />
              </div>
            </div>

            <div className="fw-form-row">
              <div className="fw-form-group">
                <label>Method</label>
                <select
                  value={form.method}
                  onChange={(e) => setForm({ ...form, method: e.target.value })}
                >
                  <option value="Zelle">Zelle</option>
                  <option value="Venmo">Venmo</option>
                  <option value="PayPal">PayPal</option>
                  <option value="Check">Check</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="fw-form-group" style={{ flex: 1 }}>
                <label>For (Description)</label>
                <input
                  type="text"
                  placeholder="e.g., November coaching hours"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
            </div>

            <div className="fw-form-row">
              <div className="fw-form-group" style={{ flex: 1 }}>
                <label>Notes</label>
                <textarea
                  placeholder="Add any additional notes..."
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  style={{ minHeight: '60px' }}
                />
              </div>
            </div>

            <div className="fw-form-row" style={{ justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button
                type="button"
                className="fw-btn fw-btn-ghost fw-btn-sm"
                onClick={resetForm}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="fw-btn fw-btn-gold fw-btn-sm"
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Log Payment'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Payments Table */}
      {teamPayments.length > 0 ? (
        <div className="fw-table-wrap">
          <table className="fw-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Amount</th>
                <th>From</th>
                <th>Method</th>
                <th>For</th>
                <th>Notes</th>
                <th style={{ width: '30px' }}></th>
              </tr>
            </thead>
            <tbody>
              {teamPayments.map(payment => (
                <tr key={payment.id} className="data-row">
                  <td>{formatDate(payment.date)}</td>
                  <td className="money">{formatMoney(payment.amount)}</td>
                  <td>{payment.from || 'Thomas'}</td>
                  <td>{payment.method || '—'}</td>
                  <td>{payment.description || '—'}</td>
                  <td style={{ fontSize: '0.75rem', color: 'var(--fw-hint)' }}>
                    {payment.notes ? payment.notes.substring(0, 30) + (payment.notes.length > 30 ? '...' : '') : '—'}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <button
                      className="fw-btn-del"
                      onClick={() => handleDelete(payment)}
                      title="Delete payment"
                    >
                      ×
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="fw-note">
          No payments logged yet. Click "+ Log Payment" to add your first payment record.
        </div>
      )}

      {/* Footer Note */}
      <div className="fw-note">
        <strong>How it works:</strong> You earn 60% of all student payments for students you coach. Thomas sends your share via Zelle, Venmo, PayPal, or check. Log each payout as you receive it — the balance above updates automatically.
      </div>
    </div>
  );
}
