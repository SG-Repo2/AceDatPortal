import { useState, useMemo, useCallback } from 'react';
import { usePortal } from '../../app/providers/PortalProvider';
import { useToast } from '../../components/Toast';

function emptyForm(payee = 'Farwa') {
  return {
    payee,
    date: new Date().toISOString().slice(0, 10),
    amount: '',
    method: 'Zelle',
    note: '',
  };
}

const FARWA_SPLIT = 0.6;

export function FarwaPaymentsPage() {
  const {
    payments,
    teamPayments,
    saveTeamPayment,
    deleteTeamPayment,
    currentProfile,
    farwaStudentIds,
  } = usePortal();
  const coachName = currentProfile?.name?.split(' ')[0] || 'Farwa';
  const { showToast } = useToast();

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(() => emptyForm(coachName));
  const [saving, setSaving] = useState(false);

  // Filter to team payouts (Farwa's payments from Thomas)
  const myTeamPayments = useMemo(() => {
    return (Array.isArray(teamPayments) ? teamPayments : [])
      .filter((payment) => (payment.payee || '').toLowerCase().includes(coachName.toLowerCase()))
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [teamPayments, coachName]);

  // Calculate summary stats — 60% of student revenue
  const stats = useMemo(() => {
    const totalPaidOut = myTeamPayments.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);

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
  }, [myTeamPayments, payments, farwaStudentIds]);

  const resetForm = useCallback(() => {
    setForm(emptyForm(coachName));
    setShowForm(false);
  }, [coachName]);

  const handleSubmit = useCallback((e) => {
    e.preventDefault();
    if (!form.date || !form.amount) {
      showToast('Date and Amount are required', 'warning');
      return;
    }

    const payload = {
      payee: form.payee || coachName,
      date: form.date,
      amount: parseFloat(form.amount),
      method: form.method,
      note: form.note.trim(),
    };

    setSaving(true);
    try { saveTeamPayment(payload); } finally { setSaving(false); }
    resetForm();
  }, [coachName, form, saveTeamPayment, resetForm, showToast]);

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
          {myTeamPayments.length} payment{myTeamPayments.length !== 1 ? 's' : ''} logged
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
                <label>Payee</label>
                <input
                  type="text"
                  value={form.payee}
                  onChange={(e) => setForm({ ...form, payee: e.target.value })}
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
            </div>

            <div className="fw-form-row">
              <div className="fw-form-group" style={{ flex: 1 }}>
                <label>Notes</label>
                <textarea
                  placeholder="Add any additional notes..."
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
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
      {myTeamPayments.length > 0 ? (
        <div className="fw-table-wrap">
          <table className="fw-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Amount</th>
                <th>Payee</th>
                <th>Method</th>
                <th>Notes</th>
                <th style={{ width: '30px' }}></th>
              </tr>
            </thead>
            <tbody>
              {myTeamPayments.map(payment => (
                <tr key={payment.id} className="data-row">
                  <td>{formatDate(payment.date)}</td>
                  <td className="money">{formatMoney(payment.amount)}</td>
                  <td>{payment.payee || coachName}</td>
                  <td>{payment.method || '—'}</td>
                  <td style={{ fontSize: '0.75rem', color: 'var(--fw-hint)' }}>
                    {payment.note ? payment.note.substring(0, 30) + (payment.note.length > 30 ? '...' : '') : '—'}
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
