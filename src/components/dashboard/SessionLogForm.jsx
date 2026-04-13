/**
 * SessionLogForm — inline session logging form used on the coach dashboard.
 */
import { useState, useEffect } from 'react';
import { Clock3 } from 'lucide-react';

export function SessionLogForm({ students, onSubmit }) {
  const [form, setForm] = useState({
    studentId: '',
    date: new Date().toISOString().slice(0, 16),
    durationValue: '1',
    durationUnit: 'hours',
    note: '',
  });

  useEffect(() => {
    if (students.length > 0 && !form.studentId) {
      setForm((current) => ({ ...current, studentId: students[0].id }));
    }
  }, [students, form.studentId]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.studentId) return;
    const durationValue = Number(form.durationValue) || 0;
    if (durationValue <= 0) return;

    const student = students.find((s) => s.id === form.studentId);
    const hours = form.durationUnit === 'minutes'
      ? Number((durationValue / 60).toFixed(2))
      : durationValue;

    await onSubmit({
      studentId: form.studentId,
      studentName: student?.name || '',
      date: form.date,
      hours,
      note: form.note.trim(),
      topicSummary: form.note.trim() || 'Coaching session',
      status: 'Completed',
    });

    setForm((current) => ({
      ...current,
      date: new Date().toISOString().slice(0, 16),
      durationValue: '1',
      durationUnit: 'hours',
      note: '',
    }));
  };

  const update = (field) => (event) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));

  return (
    <div className="panel">
      <div className="panel-header">
        <span className="panel-title">Log Recent Session</span>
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
          <div className="form-label">Date</div>
          <input className="form-input" type="datetime-local" value={form.date} onChange={update('date')} />
        </label>
        <div className="resp-grid-2col" style={{ gap: 10 }}>
          <label>
            <div className="form-label">Duration</div>
            <input className="form-input" type="number" min="0" step="0.25" value={form.durationValue} onChange={update('durationValue')} />
          </label>
          <label>
            <div className="form-label">Unit</div>
            <select className="form-select" value={form.durationUnit} onChange={update('durationUnit')}>
              <option value="hours">Hours</option>
              <option value="minutes">Minutes</option>
            </select>
          </label>
        </div>
        <label>
          <div className="form-label">Session Notes</div>
          <textarea className="form-textarea" rows={4} placeholder="Paste Zoom summary or quick notes..." value={form.note} onChange={update('note')} />
        </label>
        <button className="btn btn-gold" type="submit">
          <Clock3 size={14} /> Log Session
        </button>
      </form>
    </div>
  );
}
