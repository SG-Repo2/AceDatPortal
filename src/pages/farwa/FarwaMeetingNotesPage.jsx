import { useState, useMemo, useCallback } from 'react';
import { usePortalWithToast } from '../../hooks/usePortalWithToast';
import { Plus, X, Edit2, Trash2, Check, Send, Link as LinkIcon, MessageSquare } from 'lucide-react';
import { EmptyState } from '../../components/EmptyState';

const SESSION_TYPES = ['Ace Writing', 'DAT Coaching', 'Application Help', 'Other'];
const SESSION_NAMES = [
  'Intro/Writing',
  'Essay Review - 1st',
  'Essay Review - 2nd',
  'Essay Review - 3rd',
  'Final Review',
  'Mock Interview',
  'Strategy Session',
  'Other',
];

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

function Checkbox({ checked, onChange, label }) {
  return (
    <button
      type="button"
      onClick={onChange}
      title={label}
      style={{
        width: 22, height: 22,
        borderRadius: 5,
        border: checked ? '2px solid var(--gold)' : '2px solid var(--border)',
        background: checked ? 'var(--gold-bg)' : 'transparent',
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        cursor: 'pointer', transition: 'all 0.15s ease',
      }}
    >
      {checked && <Check size={13} style={{ color: 'var(--gold)' }} />}
    </button>
  );
}

export function FarwaMeetingNotesPage() {
  const {
    students, meetingNotes, farwaStudentIds,
    saveMeetingNote, updateMeetingNote, deleteMeetingNote,
  } = usePortalWithToast();

  const farwaStudents = useMemo(
    () => students.filter(s => farwaStudentIds.includes(s.id)),
    [students, farwaStudentIds],
  );

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [filterStudent, setFilterStudent] = useState('all');

  const displayNotes = useMemo(() => {
    let notes = meetingNotes
      .filter(n => farwaStudentIds.includes(n.studentId))
      .sort((a, b) => new Date(b.date) - new Date(a.date));
    if (filterStudent !== 'all') {
      notes = notes.filter(n => n.studentId === filterStudent);
    }
    return notes;
  }, [meetingNotes, farwaStudentIds, filterStudent]);

  const resetForm = useCallback(() => {
    setForm(emptyForm());
    setEditingId(null);
    setShowForm(false);
  }, []);

  const handleEdit = useCallback((note) => {
    setForm({
      sessionType: note.sessionType || 'Ace Writing',
      sessionName: note.sessionName || '',
      student: note.studentId || '',
      date: note.date || '',
      schedTime: note.schedTime || '',
      sentLink: !!note.sentLink,
      sentEmail: !!note.sentEmail,
      followup: !!note.followup,
      nextMeeting: note.nextMeeting || '',
      notes: note.notes || note.topics || '',
    });
    setEditingId(note.id);
    setShowForm(true);
  }, []);

  const handleSubmit = useCallback((e) => {
    e.preventDefault();
    if (!form.date || !form.student) return;

    const payload = {
      studentId: form.student,
      date: form.date,
      sessionType: form.sessionType,
      sessionName: form.sessionName,
      schedTime: form.schedTime,
      sentLink: form.sentLink,
      sentEmail: form.sentEmail,
      followup: form.followup,
      nextMeeting: form.nextMeeting,
      notes: form.notes,
      topics: form.notes, // keep backward compat
    };

    if (editingId) {
      const existing = meetingNotes.find(n => n.id === editingId);
      updateMeetingNote(existing?._id || editingId, { ...payload, updatedAt: new Date().toISOString() });
    } else {
      saveMeetingNote({ ...payload, createdAt: new Date().toISOString() });
    }
    resetForm();
  }, [form, editingId, meetingNotes, saveMeetingNote, updateMeetingNote, resetForm]);

  const handleDelete = useCallback((note) => {
    if (window.confirm(`Delete ${note.sessionName || 'this meeting'} on ${note.date}?`)) {
      deleteMeetingNote(note._id || note.id);
    }
  }, [deleteMeetingNote]);

  // Toggle a checkbox field directly (inline editing)
  const toggleField = useCallback((note, field) => {
    const existing = meetingNotes.find(n => n.id === note.id);
    updateMeetingNote(existing?._id || note.id, { [field]: !note[field] });
  }, [meetingNotes, updateMeetingNote]);

  const getStudentName = (id) => students.find(s => s.id === id)?.name || id;

  return (
    <div className="animate-in">
      <div className="section-header" style={{ marginBottom: 16 }}>
        <div>
          <h1 className="section-header-title">Meeting Tracker</h1>
          <p className="section-header-sub">Ace Writing & coaching session management</p>
        </div>
      </div>

      {/* Toolbar */}
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 20, flexWrap: 'wrap' }}>
        <button onClick={() => { resetForm(); setShowForm(true); }} className="btn btn-gold btn--sm">
          <span className="btn__text" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Plus size={15} /> New Session
          </span>
        </button>
        <select
          className="form-select"
          value={filterStudent}
          onChange={(e) => setFilterStudent(e.target.value)}
          style={{ maxWidth: 200 }}
        >
          <option value="all">All Students</option>
          {farwaStudents.map(s => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        <span style={{ fontSize: 12, color: 'var(--text-lo)', marginLeft: 'auto' }}>
          {displayNotes.length} session{displayNotes.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Add/Edit Modal */}
      {showForm && (
        <div className="panel animate-in" style={{ marginBottom: 20 }}>
          <div className="panel-header">
            <span className="panel-title">{editingId ? 'Edit Session' : 'New Session'}</span>
            <button className="btn btn-subtle btn--sm" onClick={resetForm}><X size={16} /></button>
          </div>
          <form onSubmit={handleSubmit} style={{ padding: 16, display: 'grid', gap: 14 }}>
            <div className="form-row">
              <div>
                <label className="form-label">Session Type</label>
                <select className="form-select" value={form.sessionType} onChange={e => setForm(f => ({ ...f, sessionType: e.target.value }))}>
                  {SESSION_TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Session Name</label>
                <select className="form-select" value={form.sessionName} onChange={e => setForm(f => ({ ...f, sessionName: e.target.value }))}>
                  <option value="">Select...</option>
                  {SESSION_NAMES.map(n => <option key={n}>{n}</option>)}
                </select>
              </div>
            </div>
            <div className="form-row">
              <div>
                <label className="form-label">Student *</label>
                <select className="form-select" value={form.student} onChange={e => setForm(f => ({ ...f, student: e.target.value }))} required>
                  <option value="">Select student...</option>
                  {farwaStudents.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Date *</label>
                <input type="date" className="form-input" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} required />
              </div>
              <div>
                <label className="form-label">Scheduled Time</label>
                <input className="form-input" value={form.schedTime} onChange={e => setForm(f => ({ ...f, schedTime: e.target.value }))} placeholder="e.g. 10 AM EST" />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-mid)', cursor: 'pointer' }}>
                <Checkbox checked={form.sentLink} onChange={() => setForm(f => ({ ...f, sentLink: !f.sentLink }))} label="Sent Link" />
                Sent Link?
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-mid)', cursor: 'pointer' }}>
                <Checkbox checked={form.sentEmail} onChange={() => setForm(f => ({ ...f, sentEmail: !f.sentEmail }))} label="Sent Email" />
                Sent Email?
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-mid)', cursor: 'pointer' }}>
                <Checkbox checked={form.followup} onChange={() => setForm(f => ({ ...f, followup: !f.followup }))} label="Followup" />
                Followup?
              </label>
            </div>
            <div className="form-row">
              <div>
                <label className="form-label">Next Meeting</label>
                <input className="form-input" value={form.nextMeeting} onChange={e => setForm(f => ({ ...f, nextMeeting: e.target.value }))} placeholder="e.g. 1 wk, 2 wks, 4/15" />
              </div>
              <div>
                <label className="form-label">Notes</label>
                <input className="form-input" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Session notes..." />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="submit" className="btn btn-gold" style={{ flex: 1 }}>
                {editingId ? 'Update Session' : 'Add Session'}
              </button>
              <button type="button" className="btn btn-subtle" onClick={resetForm}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Sessions Table */}
      {displayNotes.length === 0 ? (
        <EmptyState
          title="No sessions tracked yet"
          subtitle="Start logging Ace Writing sessions and coaching meetings."
          action={{ label: 'New Session', onClick: () => { resetForm(); setShowForm(true); } }}
        />
      ) : (
        <div className="panel" style={{ overflow: 'hidden', padding: 0 }}>
          <div className="table-shell" style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Session Type</th>
                  <th>Session Name</th>
                  <th>Student</th>
                  <th>Date</th>
                  <th>Sched. Time</th>
                  <th style={{ textAlign: 'center' }}><LinkIcon size={13} title="Sent Link?" /></th>
                  <th style={{ textAlign: 'center' }}><Send size={13} title="Sent Email?" /></th>
                  <th style={{ textAlign: 'center' }}><MessageSquare size={13} title="Followup?" /></th>
                  <th>Next Meeting</th>
                  <th>Notes</th>
                  <th style={{ width: 70 }} />
                </tr>
              </thead>
              <tbody>
                {displayNotes.map(note => (
                  <tr key={note.id}>
                    <td>
                      <span style={{
                        padding: '3px 8px', borderRadius: 6, fontSize: 12, fontWeight: 600,
                        background: note.sessionType === 'Ace Writing' ? 'rgba(201,168,76,0.1)' : 'rgba(147,187,255,0.1)',
                        color: note.sessionType === 'Ace Writing' ? 'var(--gold)' : 'var(--info)',
                      }}>
                        {note.sessionType || '—'}
                      </span>
                    </td>
                    <td style={{ fontWeight: 500 }}>{note.sessionName || '—'}</td>
                    <td>{getStudentName(note.studentId)}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {note.date ? new Date(note.date + 'T12:00:00').toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: 'numeric' }) : '—'}
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>{note.schedTime || '—'}</td>
                    <td style={{ textAlign: 'center' }}>
                      <Checkbox checked={note.sentLink} onChange={() => toggleField(note, 'sentLink')} label="Sent Link" />
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <Checkbox checked={note.sentEmail} onChange={() => toggleField(note, 'sentEmail')} label="Sent Email" />
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <Checkbox checked={note.followup} onChange={() => toggleField(note, 'followup')} label="Followup" />
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>{note.nextMeeting || '—'}</td>
                    <td style={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{note.notes || note.topics || '—'}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button className="btn btn-subtle btn--sm" onClick={() => handleEdit(note)} style={{ padding: '4px 6px', minHeight: 'auto' }} title="Edit">
                          <Edit2 size={13} />
                        </button>
                        <button className="btn btn-subtle btn--sm" onClick={() => handleDelete(note)} style={{ padding: '4px 6px', minHeight: 'auto', color: 'var(--danger)' }} title="Delete">
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
