import { useState, useMemo, useCallback } from 'react';
import { usePortal } from '../../app/providers/PortalProvider';
import { useToast } from '../../components/Toast';

const SESSION_TYPES = ['Ace Writing', 'DAT Support', 'Strategy Call', 'Other'];

function emptyForm() {
  return {
    sessionType: 'Ace Writing',
    sessionName: '',
    student: '',
    date: new Date().toISOString().slice(0, 10),
    schedTime: '',
    sentLink: false,
    sentEmail: false,
    followup: false,
    nextMeeting: '',
    notes: '',
  };
}

export function SarahMeetingNotesPage() {
  const {
    students,
    meetingNotes,
    sarahStudentIds,
    saveMeetingNote,
    deleteMeetingNote,
  } = usePortal();
  const { showToast } = useToast();

  const sarahStudents = useMemo(
    () => students.filter(s => sarahStudentIds.includes(s.id)),
    [students, sarahStudentIds],
  );

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);

  const displayNotes = useMemo(() => {
    return meetingNotes
      .filter(n => sarahStudentIds.includes(n.studentId))
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [meetingNotes, sarahStudentIds]);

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
      id: `MN-${Date.now()}`,
      studentId: form.student,
      date: form.date,
      sessionType: form.sessionType,
      sessionName: form.sessionName,
      schedTime: form.schedTime,
      sentLink: form.sentLink,
      sentEmail: form.sentEmail,
      followup: form.followup,
      nextMeeting: form.nextMeeting,
      topics: form.notes,
      notes: form.notes,
      actionItems: [],
      createdAt: new Date().toISOString(),
    };

    setSaving(true);
    try { saveMeetingNote(payload); } finally { setSaving(false); }
    resetForm();
  }, [form, saveMeetingNote, resetForm]);

  const handleDelete = useCallback((note) => {
    if (window.confirm(`Delete ${note.sessionName || 'this session'} on ${note.date}?`)) {
      deleteMeetingNote(note.id);
    }
  }, [deleteMeetingNote]);

  const handleToggleCheckbox = useCallback((note, field) => {
    const updated = { ...note, [field]: !note[field] };
    saveMeetingNote(updated);
  }, [saveMeetingNote]);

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

  return (
    <div className="fw-page">
      {/* Header */}
      <div className="fw-label">Session Log</div>
      <h1 className="fw-title">Meeting <em>Notes</em></h1>
      <p className="fw-subtitle">Log every session with students—track topics, action items, and follow-ups.</p>

      {/* Count & Add Button */}
      <div className="fw-flex-between">
        <div className="fw-label" style={{ marginBottom: 0 }}>
          {displayNotes.length} session{displayNotes.length !== 1 ? 's' : ''} logged
        </div>
        <button
          className="fw-btn fw-btn-gold fw-btn-sm"
          onClick={() => { resetForm(); setShowForm(true); }}
        >
          + Add Session
        </button>
      </div>

      {/* Add Form */}
      {showForm && (
        <div className="fw-add-form">
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div className="fw-form-row">
              <div className="fw-form-group" style={{ flex: 1 }}>
                <label>Session Type</label>
                <select
                  className="fw-input"
                  value={form.sessionType}
                  onChange={e => setForm(f => ({ ...f, sessionType: e.target.value }))}
                >
                  {SESSION_TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div className="fw-form-group" style={{ flex: 1 }}>
                <label>Session Name</label>
                <input
                  type="text"
                  className="fw-input"
                  value={form.sessionName}
                  onChange={e => setForm(f => ({ ...f, sessionName: e.target.value }))}
                  placeholder="e.g. Essay Review #1"
                />
              </div>
            </div>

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
                  {sarahStudents.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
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
              <div className="fw-form-group" style={{ flex: 1 }}>
                <label>Sched. Time</label>
                <input
                  type="text"
                  className="fw-input"
                  value={form.schedTime}
                  onChange={e => setForm(f => ({ ...f, schedTime: e.target.value }))}
                  placeholder="e.g. 10 AM EST"
                />
              </div>
            </div>

            <div className="fw-form-row">
              <div className="fw-form-group" style={{ flex: 1 }}>
                <label>Next Meeting</label>
                <input
                  type="text"
                  className="fw-input"
                  value={form.nextMeeting}
                  onChange={e => setForm(f => ({ ...f, nextMeeting: e.target.value }))}
                  placeholder="e.g. 1 week, 4/15"
                />
              </div>
            </div>

            <div className="fw-form-group">
              <label>Notes</label>
              <textarea
                className="fw-notes-area"
                value={form.notes}
                onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                placeholder="Session notes, topics discussed, action items..."
              />
            </div>

            <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  className="fw-cbox"
                  checked={form.sentLink}
                  onChange={e => setForm(f => ({ ...f, sentLink: e.target.checked }))}
                />
                Sent Link
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  className="fw-cbox"
                  checked={form.sentEmail}
                  onChange={e => setForm(f => ({ ...f, sentEmail: e.target.checked }))}
                />
                Sent Email
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  className="fw-cbox"
                  checked={form.followup}
                  onChange={e => setForm(f => ({ ...f, followup: e.target.checked }))}
                />
                Followup
              </label>
            </div>

            <div style={{ display: 'flex', gap: '0.6rem' }}>
              <button type="submit" className="fw-btn fw-btn-gold" style={{ flex: 1 }} disabled={saving}>
                {saving ? 'Saving...' : 'Add Session'}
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
      {displayNotes.length === 0 ? (
        <div className="fw-note fw-note-green">
          No sessions logged yet. Click <strong>+ Add Session</strong> to get started.
        </div>
      ) : (
        <div className="fw-table-wrap">
          <table className="fw-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Session Name</th>
                <th>Student</th>
                <th>Date</th>
                <th>Sched. Time</th>
                <th style={{ textAlign: 'center' }}>Link?</th>
                <th style={{ textAlign: 'center' }}>Email?</th>
                <th style={{ textAlign: 'center' }}>Followup?</th>
                <th>Next Mtg</th>
                <th>Notes</th>
                <th style={{ width: '40px' }} />
              </tr>
            </thead>
            <tbody>
              {displayNotes.map(note => (
                <tr key={note.id} className="data-row">
                  <td>
                    <span className="fw-badge fw-badge-pending">{note.sessionType || '—'}</span>
                  </td>
                  <td style={{ fontWeight: 500 }}>{note.sessionName || '—'}</td>
                  <td>{getStudentName(note.studentId)}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>{formatDate(note.date)}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>{note.schedTime || '—'}</td>
                  <td style={{ textAlign: 'center' }}>
                    <input
                      type="checkbox"
                      className="fw-cbox"
                      checked={note.sentLink || false}
                      onChange={() => handleToggleCheckbox(note, 'sentLink')}
                    />
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <input
                      type="checkbox"
                      className="fw-cbox"
                      checked={note.sentEmail || false}
                      onChange={() => handleToggleCheckbox(note, 'sentEmail')}
                    />
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <input
                      type="checkbox"
                      className="fw-cbox"
                      checked={note.followup || false}
                      onChange={() => handleToggleCheckbox(note, 'followup')}
                    />
                  </td>
                  <td style={{ whiteSpace: 'nowrap', fontSize: '0.8rem' }}>{note.nextMeeting || '—'}</td>
                  <td style={{ maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '0.8rem' }}>
                    {note.notes || note.topics || '—'}
                  </td>
                  <td>
                    <button
                      className="fw-btn-del"
                      onClick={() => handleDelete(note)}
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
