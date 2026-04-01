import { useState, useMemo, useCallback } from 'react';
import { usePortal } from '../../app/providers/PortalProvider';
import { useSearchParams } from 'react-router-dom';
import { Plus, Calendar, CheckCircle2, Trash2, Edit2 } from 'lucide-react';

export function FarwaMeetingNotesPage() {
  const { students, meetingNotes, farwaStudentIds, saveMeetingNote, updateMeetingNote, deleteMeetingNote } = usePortal();
  const [searchParams, setSearchParams] = useSearchParams();

  const farwaStudents = useMemo(() => {
    return students.filter(s => farwaStudentIds.includes(s.id));
  }, [students, farwaStudentIds]);

  const selectedStudentId = searchParams.get('student') || farwaStudents[0]?.id || null;

  const studentNotes = useMemo(() => {
    return meetingNotes
      .filter(note => note.studentId === selectedStudentId)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [meetingNotes, selectedStudentId]);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    date: '',
    topics: '',
    actionItems: '',
    nextMeetingDate: ''
  });

  const resetForm = useCallback(() => {
    setFormData({
      date: '',
      topics: '',
      actionItems: '',
      nextMeetingDate: ''
    });
    setEditingId(null);
    setShowForm(false);
  }, []);

  const handleEdit = useCallback((note) => {
    setFormData({
      date: note.date || '',
      topics: note.topics || '',
      actionItems: note.actionItems || '',
      nextMeetingDate: note.nextMeetingDate || ''
    });
    setEditingId(note.id);
    setShowForm(true);
  }, []);

  const handleSubmit = useCallback((e) => {
    e.preventDefault();
    if (!formData.date || !selectedStudentId) return;

    if (editingId) {
      updateMeetingNote(editingId, {
        ...formData,
        updatedAt: new Date().toISOString()
      });
    } else {
      saveMeetingNote({
        studentId: selectedStudentId,
        ...formData,
        createdAt: new Date().toISOString()
      });
    }
    resetForm();
  }, [formData, selectedStudentId, editingId, saveMeetingNote, updateMeetingNote, resetForm]);

  const handleDelete = useCallback((id) => {
    if (window.confirm('Delete this meeting note?')) {
      deleteMeetingNote(id);
    }
  }, [deleteMeetingNote]);

  return (
    <div className="animate-in">
      <div className="section-header">
        <h1 className="section-header-title">Meeting Notes</h1>
        <p className="section-header-sub">Track coaching sessions and action items</p>
      </div>

      <div style={{ marginBottom: '2rem' }}>
        <label className="form-label">Select Student</label>
        <select
          value={selectedStudentId || ''}
          onChange={(e) => setSearchParams({ student: e.target.value })}
          className="form-select"
          style={{ maxWidth: '300px' }}
        >
          {farwaStudents.map(s => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      </div>

      {/* Add/Edit Form */}
      {!showForm ? (
        <button onClick={() => setShowForm(true)} className="btn btn-gold" style={{ marginBottom: '2rem' }}>
          <Plus size={18} style={{ marginRight: '0.5rem' }} />
          New Meeting
        </button>
      ) : (
        <div className="panel" style={{ marginBottom: '2rem' }}>
          <div className="panel-header">
            <div className="panel-title">{editingId ? 'Edit Meeting' : 'New Meeting'}</div>
          </div>

          <form onSubmit={handleSubmit} style={{ padding: '1.5rem' }}>
            <div style={{ marginBottom: '1rem' }}>
              <label className="form-label">Meeting Date *</label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="form-input"
                required
              />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label className="form-label">Topics Discussed</label>
              <textarea
                value={formData.topics}
                onChange={(e) => setFormData({ ...formData, topics: e.target.value })}
                className="form-input"
                placeholder="List main discussion points..."
                rows={3}
                style={{ fontFamily: 'inherit' }}
              />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label className="form-label">Action Items</label>
              <textarea
                value={formData.actionItems}
                onChange={(e) => setFormData({ ...formData, actionItems: e.target.value })}
                className="form-input"
                placeholder="Tasks for the student to complete..."
                rows={3}
                style={{ fontFamily: 'inherit' }}
              />
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <label className="form-label">Next Meeting Date</label>
              <input
                type="date"
                value={formData.nextMeetingDate}
                onChange={(e) => setFormData({ ...formData, nextMeetingDate: e.target.value })}
                className="form-input"
              />
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button type="submit" className="btn btn-gold" style={{ flex: 1 }}>
                {editingId ? 'Update' : 'Save'} Meeting
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="btn btn-subtle"
                style={{ flex: 1 }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Meeting Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {studentNotes.length === 0 ? (
          <div className="panel" style={{ padding: '2rem', textAlign: 'center' }}>
            <p style={{ color: 'var(--text-muted)' }}>No meeting notes yet. Add your first meeting.</p>
          </div>
        ) : (
          studentNotes.map(note => (
            <div key={note.id} className="panel" style={{ overflow: 'hidden' }}>
              <div style={{
                padding: '1.5rem',
                backgroundColor: 'var(--bg-panel-hover)',
                borderBottom: `1px solid var(--border)`,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'start'
              }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                    <Calendar size={18} style={{ color: 'var(--gold)' }} />
                    <div style={{ fontWeight: '600', color: 'var(--text-hi)', fontSize: '1.1rem' }}>
                      {new Date(note.date).toLocaleDateString()}
                    </div>
                  </div>
                  {note.nextMeetingDate && (
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                      Next meeting: {new Date(note.nextMeetingDate).toLocaleDateString()}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    onClick={() => handleEdit(note)}
                    className="btn btn-subtle"
                    style={{ padding: '0.5rem', minWidth: 'auto' }}
                    title="Edit"
                  >
                    <Edit2 size={16} />
                  </button>
                  <button
                    onClick={() => handleDelete(note.id)}
                    className="btn btn-subtle"
                    style={{ padding: '0.5rem', minWidth: 'auto', color: 'var(--danger)' }}
                    title="Delete"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              <div style={{ padding: '1.5rem' }}>
                {note.topics && (
                  <div style={{ marginBottom: '1.5rem' }}>
                    <h4 style={{ fontSize: '0.95rem', fontWeight: '600', color: 'var(--text-hi)', marginBottom: '0.5rem' }}>
                      Topics Discussed
                    </h4>
                    <p style={{
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                      color: 'var(--text-lo)',
                      lineHeight: '1.6'
                    }}>
                      {note.topics}
                    </p>
                  </div>
                )}

                {note.actionItems && (
                  <div style={{ marginBottom: '1.5rem' }}>
                    <h4 style={{ fontSize: '0.95rem', fontWeight: '600', color: 'var(--text-hi)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <CheckCircle2 size={16} style={{ color: 'var(--success)' }} />
                      Action Items
                    </h4>
                    <p style={{
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                      color: 'var(--text-lo)',
                      lineHeight: '1.6'
                    }}>
                      {note.actionItems}
                    </p>
                  </div>
                )}

                {!note.topics && !note.actionItems && (
                  <p style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>No details recorded.</p>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
