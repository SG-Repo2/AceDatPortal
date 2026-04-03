import { useState, useMemo, useCallback } from 'react';
import { usePortal } from '../../app/providers/PortalProvider';
import { useToast } from '../../components/Toast';

function emptyForm() {
  return {
    student: '',
    sessionType: '',
    date: new Date().toISOString().slice(0, 10),
    startTime: '',
    endTime: '',
    hours: 0,
    notes: '',
    status: 'Completed',
  };
}

export function FarwaHoursPage() {
  const {
    students,
    sessions,
    farwaStudentIds,
    saveSession,
    deleteSession,
  } = usePortal();
  const { showToast } = useToast();

  const farwaStudents = useMemo(
    () => students.filter(s => farwaStudentIds.includes(s.id)),
    [students, farwaStudentIds],
  );

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);

  const displaySessions = useMemo(() => {
    return sessions
      .filter(s => farwaStudentIds.includes(s.studentId))
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [sessions, farwaStudentIds]);

  // Calculate hours per student
  const hoursByStudent = useMemo(() => {
    const map = {};
    farwaStudents.forEach(s => {
      map[s.id] = {
        name: s.name,
        hours: 0,
      };
    });
    displaySessions.forEach(s => {
      if (map[s.studentId]) {
        map[s.studentId].hours += (s.hours || 0);
      }
    });
    return Object.values(map);
  }, [farwaStudents, displaySessions]);

  const totalHours = useMemo(() => {
    return hoursByStudent.reduce((sum, s) => sum + s.hours, 0);
  }, [hoursByStudent]);

  const resetForm = useCallback(() => {
    setForm(emptyForm());
    setShowForm(false);
  }, []);

  const handleSubmit = useCallback((e) => {
    e.preventDefault();
    if (!form.student || !form.date) {
      showToast('Student and Date are required', 'warning');
      return;
    }

    const payload = {
      id: `S-${Date.now()}`,
      studentId: form.student,
      date: form.date,
      sessionType: form.sessionType,
      startTime: form.startTime,
      endTime: form.endTime,
      hours: parseFloat(form.hours) || 0,
      duration: `${form.startTime} - ${form.endTime}`,
      notes: form.notes,
      status: form.status,
      createdAt: new Date().toISOString(),
    };

    setSaving(true);
    try { saveSession(payload); } finally { setSaving(false); }
    resetForm();
  }, [form, saveSession, resetForm]);

  const handleDelete = useCallback((session) => {
    if (window.confirm(`Delete ${session.sessionType || session.type || ''} session on ${session.date}?`)) {
      deleteSession(session.id);
    }
  }, [deleteSession]);

  const handleToggleStatus = useCallback((session) => {
    const newStatus = session.status === 'Completed' ? 'Pending' : 'Completed';
    const updated = { ...session, status: newStatus };
    saveSession(updated);
  }, [saveSession]);

  const getStudentName = (id) => students.find(s => s.id === id)?.name || id;

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr + 'T12:00:00');
      return d.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: '2-digit' });
    } catch {
      return dateStr;
    }
  };

  const formatMoney = (hours) => {
    return `$${(hours * 50).toFixed(2)}`;
  };

  return (
    <div className="fw-page">
      {/* Header */}
      <div className="fw-label">Financials</div>
      <h1 className="fw-title">Hours by <em>Student</em></h1>
      <p className="fw-subtitle">Log start and end times for each session to track billable hours and earnings.</p>

      {/* Summary Cards */}
      <div className="fw-hours-summary">
        {hoursByStudent.map(item => (
          <div key={item.name} className="fw-hs-card">
            <div className="fw-hs-name">{item.name}</div>
            <div className="fw-hs-val">{item.hours.toFixed(1)}h</div>
            <div className="fw-hs-sub">{formatMoney(item.hours)}</div>
          </div>
        ))}
        <div className="fw-hs-card" style={{ background: '#fafaf8' }}>
          <div className="fw-hs-name">Total</div>
          <div className="fw-hs-val">{totalHours.toFixed(1)}h</div>
          <div className="fw-hs-sub">{formatMoney(totalHours)}</div>
        </div>
      </div>

      {/* Count & Add Button */}
      <div className="fw-flex-between">
        <div className="fw-label" style={{ marginBottom: 0 }}>
          {displaySessions.length} session{displaySessions.length !== 1 ? 's' : ''} logged
        </div>
        <button
          className="fw-btn fw-btn-gold fw-btn-sm"
          onClick={() => { resetForm(); setShowForm(true); }}
        >
          + Log Session
        </button>
      </div>

      {/* Add Form */}
      {showForm && (
        <div className="fw-add-form">
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div className="fw-form-row">
              <div className="fw-form-group" style={{ flex: 1 }}>
                <label>Student *</label>
                <select
                  className="fw-input"
                  value={form.student}
                  onChange={e => setForm(f => ({ ...f, student: e.target.value }))}
                  required
                >
                  <option value="">Select student...</option>
                  {farwaStudents.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div className="fw-form-group" style={{ flex: 1 }}>
                <label>Session Type</label>
                <input
                  type="text"
                  className="fw-input"
                  value={form.sessionType}
                  onChange={e => setForm(f => ({ ...f, sessionType: e.target.value }))}
                  placeholder="e.g. Essay Review, Strategy"
                />
              </div>
            </div>

            <div className="fw-form-row">
              <div className="fw-form-group" style={{ flex: 0.8 }}>
                <label>Date *</label>
                <input
                  type="date"
                  className="fw-input"
                  value={form.date}
                  onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                  required
                />
              </div>
              <div className="fw-form-group" style={{ flex: 0.7 }}>
                <label>Start Time</label>
                <input
                  type="time"
                  className="fw-input"
                  value={form.startTime}
                  onChange={e => setForm(f => ({ ...f, startTime: e.target.value }))}
                />
              </div>
              <div className="fw-form-group" style={{ flex: 0.7 }}>
                <label>End Time</label>
                <input
                  type="time"
                  className="fw-input"
                  value={form.endTime}
                  onChange={e => setForm(f => ({ ...f, endTime: e.target.value }))}
                />
              </div>
              <div className="fw-form-group" style={{ flex: 0.6 }}>
                <label>Hours Billed</label>
                <input
                  type="number"
                  className="fw-input"
                  step="0.5"
                  min="0"
                  value={form.hours}
                  onChange={e => setForm(f => ({ ...f, hours: e.target.value }))}
                  placeholder="0"
                />
              </div>
            </div>

            <div className="fw-form-group">
              <label>Notes</label>
              <textarea
                className="fw-notes-area"
                value={form.notes}
                onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                placeholder="Session notes..."
              />
            </div>

            <div style={{ display: 'flex', gap: '0.6rem' }}>
              <button type="submit" className="fw-btn fw-btn-gold" style={{ flex: 1 }} disabled={saving}>
                {saving ? 'Saving...' : 'Log Session'}
              </button>
              <button
                type="button"
                className="fw-btn fw-btn-ghost"
                onClick={resetForm}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Table */}
      {displaySessions.length === 0 ? (
        <div className="fw-note fw-note-green">
          No sessions logged yet. Click <strong>+ Log Session</strong> to start tracking hours.
        </div>
      ) : (
        <div className="fw-table-wrap">
          <table className="fw-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Session Type</th>
                <th>Date</th>
                <th>Start</th>
                <th>End</th>
                <th>Hrs Billed</th>
                <th style={{ textAlign: 'center' }}>Done?</th>
                <th>Notes</th>
                <th style={{ width: '40px' }} />
              </tr>
            </thead>
            <tbody>
              {displaySessions.map(session => (
                <tr key={session.id} className="data-row">
                  <td>{getStudentName(session.studentId)}</td>
                  <td>{session.sessionType || session.type || '—'}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>{formatDate(session.date)}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>{session.startTime || '—'}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>{session.endTime || '—'}</td>
                  <td className="money">{session.hours?.toFixed(1) || '0'}h</td>
                  <td style={{ textAlign: 'center' }}>
                    <input
                      type="checkbox"
                      className="fw-cbox"
                      checked={session.status === 'Completed'}
                      onChange={() => handleToggleStatus(session)}
                    />
                  </td>
                  <td style={{ maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '0.8rem' }}>
                    {session.notes || '—'}
                  </td>
                  <td>
                    <button
                      className="fw-btn-del"
                      onClick={() => handleDelete(session)}
                      title="Delete"
                    >
                      ×
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
