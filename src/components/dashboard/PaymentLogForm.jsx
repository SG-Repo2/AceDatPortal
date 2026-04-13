/**
 * PaymentLogForm — inline payment logging form used on the coach dashboard.
 */
import { useState, useEffect } from 'react';
import { DollarSign } from 'lucide-react';
import { Link } from 'react-router-dom';

export function PaymentLogForm({ students, onSubmit }) {
  const [form, setForm] = useState({
    studentId: '',
    amount: '',
    date: new Date().toISOString().slice(0, 10),
    note: '',
  });

  useEffect(() => {
    if (students.length > 0 && !form.studentId) {
      setForm((current) => ({ ...current, studentId: students[0].id }));
    }
  }, [students, form.studentId]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.studentId || !form.amount) return;

    await onSubmit(form.studentId, {
      amount: Number(form.amount) || 0,
      date: form.date,
      method: 'Manual',
      kind: 'Payment',
      note: form.note.trim(),
    });

    setForm((current) => ({
      ...current,
      amount: '',
      date: new Date().toISOString().slice(0, 10),
      note: '',
    }));
  };

  const update = (field) => (event) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));

  return (
    <div className="panel">
      <div className="panel-header">
        <span className="panel-title">Log Payment</span>
      </div>
      <form onSubmit={handleSubmit} className="dashboard-form">
        <label>
          <div className="form-label">Student</div>
          <select className="form-select" value={form.studentId} onChange={update('studentId')}>
            <option value="">Select student</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </label>
        <label>
          <div className="form-label">Amount Paid</div>
          <input className="form-input" type="number" min="0" step="0.01" placeholder="0.00" value={form.amount} onChange={update('amount')} />
        </label>
        <label>
          <div className="form-label">Date</div>
          <input className="form-input" type="date" value={form.date} onChange={update('date')} />
        </label>
        <label>
          <div className="form-label">Notes</div>
          <textarea className="form-textarea" rows={3} placeholder="Optional payment notes..." value={form.note} onChange={update('note')} />
        </label>
        <button className="btn btn-gold" type="submit">
          <DollarSign size={14} /> Log Payment
        </button>
        <Link className="btn btn-subtle" to="/coach/payments">Open Full Payment Tracker</Link>
      </form>
    </div>
  );
}
