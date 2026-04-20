import { useState, useMemo, useCallback } from 'react';
import { usePortal } from '../../app/providers/PortalProvider';
import { useToast } from '../../components/Toast';

/**
 * Unified Sessions page — replaces Meeting Notes, Session Notes, and Hours.
 *
 * One form after each session captures everything:
 *   • Session logistics (student, type, date, time, hours billed)
 *   • Student-visible fields (to-do / action items, feedback)
 *   • Private coach-only fields (internal notes, flag to Thomas)
 *   • Links to materials (Google Docs)
 *
 * Data writes:
 *   meetingNote  → meeting log (student-visible via FarwaStudentPortalPage)
 *   session      → billable hours (used in dashboard earnings, student roster)
 *   coachSessionNote → internal notes (feedback & deliverable visible to student)
 */

const SESSION_TYPES = [
  'Intro / Writing ($80)',
  'Drafting from Scratch',
  'Essay Review First',
  'Draft Revision Follow-up',
  'Admissions Advising',
  'Strategy Call',
  'Other',
];

function emptyForm() {
  return {
    student: '',
    sessionType: SESSION_TYPES[0],
    sessionName: '',
    date: new Date().toISOString().slice(0, 10),
    startTime: '',
    endTime: '',
    hours: '',
    // Student-visible
    todoList: '',         // Action items / deliverables the student can see
    feedback: '',         // Key feedback the student sees
    googleDocLink: '',    // Link to shared docs
    // Coach-only / private
    internalNotes: '',    // Only Farwa + Thomas
    flagToThomas: '',     // Anything Thomas should know
    // Tracking
    sentLink: false,
    sentEmail: false,
    followup: false,
    nextMeeting: '',
  };
}

export function FarwaSessionsPage() {
  const {
    students,
    farwaStudentIds,
    // Meeting notes (session log)
    meetingNotes,
    saveMeetingNote,
    deleteMeetingNote,
    // Sessions (billable hours)
    sessions,
    saveSession,
    deleteSession,
    // Coach session notes (internal, but feedback/deliverable are student-visible)
    coachSessionNotes,
    saveCoachSessionNote,
    updateCoachSessionNote,
  } = usePortal();
  const { showToast } = useToast();

  const farwaStudents = useMemo(
    () => students.filter(s => farwaStudentIds.includes(s.id)),
    [students, farwaStudentIds],
  );

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);
  const [expandedRow, setExpandedRow] = useState(null);

  // ── Merged session history ──
  // Join meetingNotes + sessions + coachSessionNotes by studentId+date
  const sessionHistory = useMemo(() => {
    // Build a map keyed by meetingNote id for easy access
    const noteMap = {};
    meetingNotes
      .filter(n => farwaStudentIds.includes(n.studentId))
      .forEach(n => { noteMap[n.id] = n; });

    // Build hours map keyed by `studentId:date`
    const hoursMap = {};
    sessions
      .filter(s => farwaStudentIds.includes(s.studentId))
      .forEach(s => {
        const key = `${s.studentId}:${s.date}`;
        hoursMap[key] = s;
      });

    // Build coach notes map keyed by studentId (latest per student, or by date)
    const coachMap = {};
    coachSessionNotes
      .filter(n => farwaStudentIds.includes(n.studentId))
      .forEach(n => {
        const key = `${n.studentId}:${n.date || ''}`;
        coachMap[key] = n;
      });

    // Use meetingNotes as the primary list — each meeting note = one session
    const rows = meetingNotes
      .filter(n => farwaStudentIds.includes(n.studentId))
      .map(note => {
        const dateKey = `${note.studentId}:${note.date}`;
        const hourEntry = hoursMap[dateKey];
        const coachNote = coachMap[dateKey];

        return {
          id: note.id,
          _noteId: note._id,
          _hoursId: hourEntry?._id || hourEntry?.id,
          _coachNoteId: coachNote?._id,
          studentId: note.studentId,
          date: note.date,
          sessionType: note.sessionType || '',
          sessionName: note.sessionName || '',
          startTime: hourEntry?.startTime || '',
          endTime: hourEntry?.endTime || '',
          hours: hourEntry?.hours || 0,
          // Student-visible
          todoList: note.notes || note.topics || '',
          feedback: coachNote?.feedback || '',
          googleDocLink: note.googleDocLink || '',
          // Private
          internalNotes: coachNote?.workedOn || '',
          flagToThomas: coachNote?.flagToThomas || '',
          // Tracking
          sentLink: note.sentLink || false,
          sentEmail: note.sentEmail || false,
          followup: note.followup || false,
          nextMeeting: note.nextMeeting || '',
          status: hourEntry?.status || 'Completed',
          createdAt: note.createdAt,
        };
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date));

    return rows;
  }, [meetingNotes, sessions, coachSessionNotes, farwaStudentIds]);

  // ── Hours summary per student ──
  const hoursByStudent = useMemo(() => {
    const map = {};
    farwaStudents.forEach(s => { map[s.id] = { name: s.name, hours: 0 }; });
    sessions
      .filter(s => farwaStudentIds.includes(s.studentId))
      .forEach(s => {
        if (map[s.studentId]) map[s.studentId].hours += (s.hours || 0);
      });
    return Object.values(map);
  }, [farwaStudents, sessions, farwaStudentIds]);

  const totalHours = useMemo(
    () => hoursByStudent.reduce((sum, s) => sum + s.hours, 0),
    [hoursByStudent],
  );

  // ── Form helpers ──
  const resetForm = useCallback(() => {
    setForm(emptyForm());
    setShowForm(false);
  }, []);

  const set = (field) => (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm(f => ({ ...f, [field]: val }));
  };

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    if (!form.student || !form.date) {
      showToast('Student and Date are required', 'warning');
      return;
    }

    setSaving(true);
    try {
      const ts = Date.now();

      // 1. Save meeting note (session log — student-visible to-do & tracking)
      saveMeetingNote({
        id: `MN-${ts}`,
        studentId: form.student,
        date: form.date,
        sessionType: form.sessionType,
        sessionName: form.sessionName,
        schedTime: form.startTime,
        sentLink: form.sentLink,
        sentEmail: form.sentEmail,
        followup: form.followup,
        nextMeeting: form.nextMeeting,
        topics: form.todoList,
        notes: form.todoList,
        googleDocLink: form.googleDocLink,
        actionItems: [],
        createdAt: new Date().toISOString(),
      });

      // 2. Save session hours (billable tracking)
      saveSession({
        id: `S-${ts}`,
        studentId: form.student,
        date: form.date,
        sessionType: form.sessionType,
        startTime: form.startTime,
        endTime: form.endTime,
        hours: parseFloat(form.hours) || 0,
        duration: form.startTime && form.endTime ? `${form.startTime} - ${form.endTime}` : '',
        notes: form.internalNotes,
        status: 'Completed',
        createdAt: new Date().toISOString(),
      });

      // 3. Save coach session note (feedback + deliverable visible to student; workedOn + flag private)
      saveCoachSessionNote({
        studentId: form.student,
        date: form.date,
        workedOn: form.internalNotes,
        feedback: form.feedback,
        deliverable: form.todoList,
        flagToThomas: form.flagToThomas,
      });

      showToast('Session logged successfully', 'success');
    } finally {
      setSaving(false);
    }
    resetForm();
  }, [form, saveMeetingNote, saveSession, saveCoachSessionNote, resetForm, showToast]);

  const handleDelete = useCallback((row) => {
    if (!window.confirm(`Delete ${row.sessionName || row.sessionType || 'this session'} on ${row.date}?`)) return;
    // Delete from all three stores
    deleteMeetingNote(row.id);
    if (row._hoursId) deleteSession(row._hoursId);
    // Coach session notes typically one-per-student, skip delete to avoid losing others
  }, [deleteMeetingNote, deleteSession]);

  const getStudentName = (id) => students.find(s => s.id === id)?.name || id;

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr + 'T12:00:00');
      return d.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: '2-digit' });
    } catch { return dateStr; }
  };

  return (
    <div className="fw-page">
      {/* Header */}
      <div className="fw-label">Session Hub</div>
      <h1 className="fw-title">Sessions</h1>
      <p className="fw-subtitle">
        One form per session — captures hours, student action items, private notes, and material links all in one place.
      </p>

      {/* ── Hours Summary Cards ── */}
      <div className="fw-hours-summary">
        {hoursByStudent.map(item => (
          <div key={item.name} className="fw-hs-card">
            <div className="fw-hs-name">{item.name}</div>
            <div className="fw-hs-val">{item.hours.toFixed(1)}h</div>
          </div>
        ))}
        <div className="fw-hs-card" style={{ background: '#fafaf8' }}>
          <div className="fw-hs-name">Total</div>
          <div className="fw-hs-val">{totalHours.toFixed(1)}h</div>
        </div>
      </div>

      {/* ── Count + Add ── */}
      <div className="fw-flex-between">
        <div className="fw-label" style={{ marginBottom: 0 }}>
          {sessionHistory.length} session{sessionHistory.length !== 1 ? 's' : ''} logged
        </div>
        <button
          className="fw-btn fw-btn-gold fw-btn-sm"
          onClick={() => { resetForm(); setShowForm(true); }}
        >
          + Log Session
        </button>
      </div>

      {/* ── Unified Form ── */}
      {showForm && (
        <div className="fw-add-form">
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {/* Row 1: Student, Type, Name */}
            <div className="fw-form-row">
              <div className="fw-form-group" style={{ flex: 1 }}>
                <label>Student *</label>
                <select className="fw-input" value={form.student} onChange={set('student')} required>
                  <option value="">Select student...</option>
                  {farwaStudents.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div className="fw-form-group" style={{ flex: 1 }}>
                <label>Session Type *</label>
                <select className="fw-input" value={form.sessionType} onChange={set('sessionType')}>
                  {SESSION_TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div className="fw-form-group" style={{ flex: 1 }}>
                <label>Session Name</label>
                <input type="text" className="fw-input" value={form.sessionName} onChange={set('sessionName')} placeholder="e.g. Essay Review #1" />
              </div>
            </div>

            {/* Row 2: Date, Start, End, Hours */}
            <div className="fw-form-row">
              <div className="fw-form-group" style={{ flex: 0.8 }}>
                <label>Date *</label>
                <input type="date" className="fw-input" value={form.date} onChange={set('date')} required />
              </div>
              <div className="fw-form-group" style={{ flex: 0.6 }}>
                <label>Start Time</label>
                <input type="time" className="fw-input" value={form.startTime} onChange={set('startTime')} />
              </div>
              <div className="fw-form-group" style={{ flex: 0.6 }}>
                <label>End Time</label>
                <input type="time" className="fw-input" value={form.endTime} onChange={set('endTime')} />
              </div>
              <div className="fw-form-group" style={{ flex: 0.5 }}>
                <label>Hours Billed</label>
                <input type="number" className="fw-input" step="0.25" min="0" value={form.hours} onChange={set('hours')} placeholder="0" />
              </div>
            </div>

            {/* ── Student-Visible Section ── */}
            <div style={{ borderLeft: '3px solid var(--fw-green, #3a8)', paddingLeft: '0.75rem' }}>
              <div className="fw-label" style={{ fontSize: '0.7rem', marginBottom: '0.4rem', color: 'var(--fw-green, #3a8)' }}>
                Student-Visible
              </div>
              <div className="fw-form-group" style={{ marginBottom: '0.5rem' }}>
                <label>Action Items / To-Do for Student</label>
                <textarea className="fw-notes-area" value={form.todoList} onChange={set('todoList')} placeholder="What should they complete before the next session?" />
              </div>
              <div className="fw-form-group" style={{ marginBottom: '0.5rem' }}>
                <label>Key Feedback</label>
                <textarea className="fw-notes-area" value={form.feedback} onChange={set('feedback')} placeholder="Main feedback points for the student..." />
              </div>
              <div className="fw-form-group">
                <label>Google Doc Link</label>
                <input type="url" className="fw-input" value={form.googleDocLink} onChange={set('googleDocLink')} placeholder="https://docs.google.com/..." />
              </div>
            </div>

            {/* ── Private / Coach-Only Section ── */}
            <div style={{ borderLeft: '3px solid var(--fw-amber, #d4a)', paddingLeft: '0.75rem' }}>
              <div className="fw-label" style={{ fontSize: '0.7rem', marginBottom: '0.4rem', color: 'var(--fw-amber, #d4a)' }}>
                Private — Coach Only
              </div>
              <div className="fw-form-group" style={{ marginBottom: '0.5rem' }}>
                <label>Internal Notes</label>
                <textarea className="fw-notes-area" value={form.internalNotes} onChange={set('internalNotes')} placeholder="What did you work on? Internal observations..." />
              </div>
              <div className="fw-form-group">
                <label>Flag to Thomas</label>
                <textarea className="fw-notes-area" value={form.flagToThomas} onChange={set('flagToThomas')} placeholder="Anything Thomas should know..." />
              </div>
            </div>

            {/* ── Tracking Checkboxes ── */}
            <div style={{ display: 'flex', gap: '0.8rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', cursor: 'pointer' }}>
                <input type="checkbox" className="fw-cbox" checked={form.sentLink} onChange={set('sentLink')} /> Sent Link
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', cursor: 'pointer' }}>
                <input type="checkbox" className="fw-cbox" checked={form.sentEmail} onChange={set('sentEmail')} /> Sent Email
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', cursor: 'pointer' }}>
                <input type="checkbox" className="fw-cbox" checked={form.followup} onChange={set('followup')} /> Followup Needed
              </label>
              <div className="fw-form-group" style={{ flex: 1, minWidth: 150, marginBottom: 0 }}>
                <input type="text" className="fw-input" value={form.nextMeeting} onChange={set('nextMeeting')} placeholder="Next meeting: e.g. 4/15" style={{ fontSize: '0.82rem' }} />
              </div>
            </div>

            {/* ── Submit ── */}
            <div style={{ display: 'flex', gap: '0.6rem' }}>
              <button type="submit" className="fw-btn fw-btn-gold" style={{ flex: 1 }} disabled={saving}>
                {saving ? 'Saving...' : 'Log Session'}
              </button>
              <button type="button" className="fw-btn fw-btn-ghost" onClick={resetForm}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* ── Session History Table ── */}
      {sessionHistory.length === 0 ? (
        <div className="fw-note fw-note-green">
          No sessions logged yet. Click <strong>+ Log Session</strong> to get started.
        </div>
      ) : (
        <div className="fw-table-wrap">
          <table className="fw-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Student</th>
                <th>Type</th>
                <th>Hours</th>
                <th>Action Items</th>
                <th style={{ textAlign: 'center' }}>Link</th>
                <th style={{ textAlign: 'center' }}>Email</th>
                <th style={{ textAlign: 'center' }}>F/U</th>
                <th style={{ width: 40 }} />
              </tr>
            </thead>
            <tbody>
              {sessionHistory.map(row => (
                <>
                  <tr
                    key={row.id}
                    className="data-row"
                    style={{ cursor: 'pointer' }}
                    onClick={() => setExpandedRow(expandedRow === row.id ? null : row.id)}
                  >
                    <td style={{ whiteSpace: 'nowrap' }}>{formatDate(row.date)}</td>
                    <td>{getStudentName(row.studentId)}</td>
                    <td>
                      <span className="fw-badge fw-badge-pending">{row.sessionType || '—'}</span>
                    </td>
                    <td className="money">{row.hours ? `${row.hours.toFixed(1)}h` : '—'}</td>
                    <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '0.8rem' }}>
                      {row.todoList || '—'}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <input type="checkbox" className="fw-cbox" checked={row.sentLink} readOnly />
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <input type="checkbox" className="fw-cbox" checked={row.sentEmail} readOnly />
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <input type="checkbox" className="fw-cbox" checked={row.followup} readOnly />
                    </td>
                    <td>
                      <button
                        className="fw-btn-del"
                        onClick={(e) => { e.stopPropagation(); handleDelete(row); }}
                        title="Delete"
                      >
                        ×
                      </button>
                    </td>
                  </tr>
                  {expandedRow === row.id && (
                    <tr key={`${row.id}-detail`}>
                      <td colSpan={9} style={{ padding: '0.75rem 1rem', background: 'var(--fw-cd, #f5f5f0)' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.82rem' }}>
                          <div>
                            <strong style={{ color: 'var(--fw-green, #3a8)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.03em' }}>Student-Visible</strong>
                            <div style={{ marginTop: 4 }}>
                              <div style={{ color: 'var(--fw-hint)', fontSize: '0.72rem' }}>Feedback</div>
                              <div>{row.feedback || '—'}</div>
                            </div>
                            <div style={{ marginTop: 6 }}>
                              <div style={{ color: 'var(--fw-hint)', fontSize: '0.72rem' }}>Action Items</div>
                              <div>{row.todoList || '—'}</div>
                            </div>
                            {row.googleDocLink && (
                              <div style={{ marginTop: 6 }}>
                                <a href={row.googleDocLink} target="_blank" rel="noopener noreferrer" className="fw-link">
                                  Open Google Doc →
                                </a>
                              </div>
                            )}
                          </div>
                          <div>
                            <strong style={{ color: 'var(--fw-amber, #d4a)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.03em' }}>Private — Coach Only</strong>
                            <div style={{ marginTop: 4 }}>
                              <div style={{ color: 'var(--fw-hint)', fontSize: '0.72rem' }}>Internal Notes</div>
                              <div>{row.internalNotes || '—'}</div>
                            </div>
                            {row.flagToThomas && (
                              <div style={{ marginTop: 6 }}>
                                <div style={{ color: 'var(--fw-hint)', fontSize: '0.72rem' }}>Flag to Thomas</div>
                                <div style={{ color: 'var(--fw-red, #c44)' }}>{row.flagToThomas}</div>
                              </div>
                            )}
                            {row.nextMeeting && (
                              <div style={{ marginTop: 6 }}>
                                <div style={{ color: 'var(--fw-hint)', fontSize: '0.72rem' }}>Next Meeting</div>
                                <div>{row.nextMeeting}</div>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tip */}
      <div className="fw-note" style={{ marginTop: '1rem' }}>
        <strong>Tip:</strong> Click any row to expand full details. Green-bordered fields are visible to students; amber-bordered fields are private to you and Thomas.
      </div>
    </div>
  );
}
