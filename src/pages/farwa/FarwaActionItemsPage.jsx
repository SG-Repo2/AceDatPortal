import { useState, useMemo, useCallback } from 'react';
import { usePortal } from '../../app/providers/PortalProvider';

function emptyForm() {
  return {
    studentId: '',
    description: '',
    dueDate: '',
    priority: 'medium',
  };
}

export function FarwaActionItemsPage() {
  const {
    students,
    coachFlags,
    saveCoachFlag,
    updateCoachFlag,
    coachSessionNotes,
  } = usePortal();

  const [studentFilter, setStudentFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);

  // Get Farwa's student IDs
  const farwaStudentIds = useMemo(() => {
    return new Set(
      (Array.isArray(students) ? students : [])
        .filter((s) => s.coach === 'Farwa')
        .map((s) => s.id),
    );
  }, [students]);

  // Filter action items from coachFlags
  const actionItems = useMemo(() => {
    return (Array.isArray(coachFlags) ? coachFlags : [])
      .filter((flag) => flag.type === 'action_item' && farwaStudentIds.has(flag.studentId))
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [coachFlags, farwaStudentIds]);

  // Auto-populate pending items from coach session notes
  const autoDetectedItems = useMemo(() => {
    const detected = [];
    (Array.isArray(coachSessionNotes) ? coachSessionNotes : []).forEach((note) => {
      if (!farwaStudentIds.has(note.studentId) || !note.deliverable) return;
      const student = students.find((s) => s.id === note.studentId);
      detected.push({
        studentId: note.studentId,
        studentName: student?.name || 'Unknown',
        description: note.deliverable,
        source: `Session on ${new Date(note.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`,
      });
    });
    return detected;
  }, [coachSessionNotes, farwaStudentIds, students]);

  // Separate open and completed items
  const openItems = useMemo(() => {
    if (studentFilter === 'all') {
      return actionItems.filter((item) => item.status !== 'done');
    }
    return actionItems.filter((item) => item.status !== 'done' && item.studentId === studentFilter);
  }, [actionItems, studentFilter]);

  const completedItems = useMemo(() => {
    if (studentFilter === 'all') {
      return actionItems.filter((item) => item.status === 'done');
    }
    return actionItems.filter((item) => item.status === 'done' && item.studentId === studentFilter);
  }, [actionItems, studentFilter]);

  // Calculate stats
  const stats = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());

    const openCount = openItems.length;
    const inProgressCount = openItems.filter((item) => item.status === 'in_progress').length;
    const completedThisWeek = actionItems.filter(
      (item) => item.status === 'done' && new Date(item.date) >= weekStart,
    ).length;
    const overdue = openItems.filter((item) => item.dueDate && new Date(item.dueDate) < now).length;

    return {
      openCount,
      inProgressCount,
      completedThisWeek,
      overdue,
    };
  }, [openItems, actionItems]);

  const resetForm = useCallback(() => {
    setForm(emptyForm());
    setShowForm(false);
  }, []);

  const handleSubmit = useCallback((e) => {
    e.preventDefault();
    if (!form.studentId || !form.description) return;

    const student = students.find((s) => s.id === form.studentId);
    const payload = {
      studentId: form.studentId,
      studentName: student?.name || 'Unknown',
      description: form.description,
      dueDate: form.dueDate,
      priority: form.priority,
      status: 'open',
      source: 'manual',
      type: 'action_item',
      date: new Date().toISOString().split('T')[0],
    };

    setSaving(true);
    try {
      saveCoachFlag(payload);
    } finally {
      setSaving(false);
    }
    resetForm();
  }, [form, students, saveCoachFlag, resetForm]);

  const handleToggleComplete = useCallback((item) => {
    const newStatus = item.status === 'done' ? 'open' : 'done';
    updateCoachFlag(item.id, { status: newStatus });
  }, [updateCoachFlag]);

  const getPriorityBadgeClass = (priority) => {
    if (priority === 'high') return 'fw-badge-open';
    if (priority === 'low') return 'fw-badge-done';
    return 'fw-badge-pending';
  };

  const farwaStudents = Array.isArray(students)
    ? students.filter((s) => s.coach === 'Farwa')
    : [];

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <div className="fw-page">
      <div className="fw-label">Coaching</div>
      <h1 className="fw-title">
        Action <em>Items</em>
      </h1>
      <p className="fw-subtitle">
        Track deliverables and follow-ups across all students.
      </p>

      {/* Stats row */}
      <div className="fw-stat-row">
        <div className="fw-stat-card">
          <div className="fw-stat-label">Open Items</div>
          <div className="fw-stat-value">{stats.openCount}</div>
        </div>
        <div className="fw-stat-card">
          <div className="fw-stat-label">In Progress</div>
          <div className="fw-stat-value">{stats.inProgressCount}</div>
        </div>
        <div className="fw-stat-card">
          <div className="fw-stat-label">Completed This Week</div>
          <div className="fw-stat-value">{stats.completedThisWeek}</div>
        </div>
        <div className="fw-stat-card">
          <div className="fw-stat-label">Overdue</div>
          <div className="fw-stat-value" style={{ color: 'var(--fw-red)' }}>
            {stats.overdue}
          </div>
        </div>
      </div>

      <div className="fw-hr" />

      {/* Student filter and add button */}
      <div className="fw-flex-between" style={{ marginBottom: '1.5rem' }}>
        <select
          className="fw-input"
          value={studentFilter}
          onChange={(e) => setStudentFilter(e.target.value)}
          style={{ width: '200px' }}
        >
          <option value="all">All Students ({farwaStudents.length})</option>
          {farwaStudents.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <button
          className="fw-btn fw-btn-gold"
          onClick={() => setShowForm(!showForm)}
        >
          {showForm ? '✕ Cancel' : '+ Add Action Item'}
        </button>
      </div>

      {/* Add form */}
      {showForm && (
        <div className="fw-add-form">
          <form onSubmit={handleSubmit}>
            <div className="fw-form-row">
              <div className="fw-form-group" style={{ flex: 1 }}>
                <label>Student *</label>
                <select
                  className="fw-input"
                  value={form.studentId}
                  onChange={(e) => setForm({ ...form, studentId: e.target.value })}
                  required
                >
                  <option value="">Select student</option>
                  {farwaStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="fw-form-group" style={{ flex: 1 }}>
                <label>Due Date</label>
                <input
                  type="date"
                  className="fw-input"
                  value={form.dueDate}
                  onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                />
              </div>
              <div className="fw-form-group" style={{ flex: 1 }}>
                <label>Priority</label>
                <select
                  className="fw-input"
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: e.target.value })}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>
            <div className="fw-form-group" style={{ marginBottom: '0.75rem' }}>
              <label>Description *</label>
              <textarea
                className="fw-notes-area"
                placeholder="What needs to be done?"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                required
              />
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="fw-btn fw-btn-ghost"
                onClick={resetForm}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="fw-btn fw-btn-gold"
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Save Item'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Auto-detected items section */}
      {autoDetectedItems.length > 0 && (
        <div className="fw-note-green" style={{ marginBottom: '1.5rem' }}>
          <strong>Auto-detected from sessions:</strong> {autoDetectedItems.length} deliverable{autoDetectedItems.length === 1 ? '' : 's'} found in recent session notes.
        </div>
      )}

      {/* Open Items Section */}
      <div style={{ marginBottom: '2rem' }}>
        <h2
          style={{
            fontSize: '0.95rem',
            fontWeight: '600',
            marginBottom: '0.75rem',
            color: 'var(--fw-ink)',
          }}
        >
          Open Items ({openItems.length})
        </h2>

        {openItems.length === 0 ? (
          <div className="fw-note">No open action items.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {openItems.map((item) => (
              <div key={item.id} className="fw-card">
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                  <input
                    type="checkbox"
                    className="fw-cbox"
                    checked={item.status === 'done'}
                    onChange={() => handleToggleComplete(item)}
                    style={{ marginTop: '2px' }}
                  />
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        fontWeight: '500',
                        fontSize: '0.86rem',
                        color: 'var(--fw-ink)',
                        marginBottom: '0.3rem',
                      }}
                    >
                      {item.studentName}
                    </div>
                    <p style={{ fontSize: '0.82rem', color: 'var(--fw-muted)', margin: '0.3rem 0', lineHeight: '1.5' }}>
                      {item.description}
                    </p>
                    <div
                      style={{
                        display: 'flex',
                        gap: '0.75rem',
                        alignItems: 'center',
                        marginTop: '0.5rem',
                        fontSize: '0.75rem',
                      }}
                    >
                      {item.dueDate && (
                        <span style={{ color: 'var(--fw-hint)' }}>
                          Due: <strong>{formatDate(item.dueDate)}</strong>
                        </span>
                      )}
                      {item.priority && (
                        <span className={`fw-badge ${getPriorityBadgeClass(item.priority)}`}>
                          {item.priority.charAt(0).toUpperCase() + item.priority.slice(1)}
                        </span>
                      )}
                      {item.source && (
                        <span style={{ color: 'var(--fw-hint)' }}>{item.source}</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Completed Items Section */}
      <div>
        <h2
          style={{
            fontSize: '0.95rem',
            fontWeight: '600',
            marginBottom: '0.75rem',
            color: 'var(--fw-hint)',
          }}
        >
          Completed Items ({completedItems.length})
        </h2>

        {completedItems.length === 0 ? (
          <div className="fw-note">No completed items yet.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {completedItems.map((item) => (
              <div key={item.id} className="fw-card" style={{ opacity: 0.65 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                  <input
                    type="checkbox"
                    className="fw-cbox"
                    checked={item.status === 'done'}
                    onChange={() => handleToggleComplete(item)}
                    style={{ marginTop: '2px' }}
                  />
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        fontWeight: '500',
                        fontSize: '0.86rem',
                        color: 'var(--fw-hint)',
                        textDecoration: 'line-through',
                        marginBottom: '0.3rem',
                      }}
                    >
                      {item.studentName}
                    </div>
                    <p style={{ fontSize: '0.82rem', color: 'var(--fw-hint)', margin: '0.3rem 0', lineHeight: '1.5' }}>
                      {item.description}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
