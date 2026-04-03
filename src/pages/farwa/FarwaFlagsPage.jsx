import { useState, useMemo, useCallback } from 'react';
import { usePortal } from '../../app/providers/PortalProvider';

const LS_FLAGS_KEY = 'acethedat_farwa_flags';

function readFlags() {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(window.localStorage.getItem(LS_FLAGS_KEY)) || [];
  } catch {
    return [];
  }
}

function saveFlags(flags) {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(LS_FLAGS_KEY, JSON.stringify(flags));
  }
}

function generateId() {
  return `flag-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function FarwaFlagsPage() {
  const { students = [] } = usePortal();

  const [flags, setFlags] = useState(() => readFlags());
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    studentId: '',
    description: '',
  });

  // Get open flag count
  const openCount = useMemo(() => {
    return flags.filter(f => f.status === 'open').length;
  }, [flags]);

  // Build student options
  const studentOptions = useMemo(() => {
    return Array.isArray(students) ? students.map(s => ({
      id: s.id,
      name: s.name || s.firstName || 'Unknown',
    })) : [];
  }, [students]);

  // Get selected student name
  const getStudentName = useCallback((studentId) => {
    const student = studentOptions.find(s => s.id === studentId);
    return student ? student.name : 'Unknown';
  }, [studentOptions]);

  // Handle form submission
  const handleAddFlag = useCallback((e) => {
    e.preventDefault();

    if (!form.date || !form.studentId || !form.description.trim()) {
      alert('Date, Student, and Flag description are required');
      return;
    }

    const newFlag = {
      id: generateId(),
      date: form.date,
      studentId: form.studentId,
      studentName: getStudentName(form.studentId),
      description: form.description.trim(),
      status: 'open',
      createdAt: new Date().toISOString(),
    };

    const updatedFlags = [newFlag, ...flags];
    setFlags(updatedFlags);
    saveFlags(updatedFlags);

    // Reset form
    setForm({
      date: new Date().toISOString().slice(0, 10),
      studentId: '',
      description: '',
    });
    setShowForm(false);
  }, [form, flags, getStudentName]);

  // Handle flag resolution
  const handleResolveFlag = useCallback((flagId) => {
    const updatedFlags = flags.map(f =>
      f.id === flagId ? { ...f, status: 'resolved' } : f
    );
    setFlags(updatedFlags);
    saveFlags(updatedFlags);
  }, [flags]);

  // Handle flag deletion
  const handleDeleteFlag = useCallback((flagId) => {
    const updatedFlags = flags.filter(f => f.id !== flagId);
    setFlags(updatedFlags);
    saveFlags(updatedFlags);
  }, [flags]);

  return (
    <div className="fw-page">
      <div className="fw-label">Admin</div>
      <h1 className="fw-title">Flag to <em>Thomas</em></h1>
      <p className="fw-subtitle">
        Flag issues that fall outside your scope or require administrative attention.
      </p>

      {/* Header with count and add button */}
      <div className="fw-flex-between">
        <div style={{ fontSize: '0.82rem', color: 'var(--fw-muted)' }}>
          {openCount} open flag{openCount !== 1 ? 's' : ''}
        </div>
        <button
          className="fw-btn fw-btn-gold"
          onClick={() => setShowForm(!showForm)}
        >
          + Add Flag
        </button>
      </div>

      {/* Add flag form (collapsible) */}
      {showForm && (
        <div className="fw-add-form">
          <form onSubmit={handleAddFlag}>
            <div className="fw-form-row">
              <div className="fw-form-group" style={{ flex: 0.7 }}>
                <label>Date</label>
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
              </div>
              <div className="fw-form-group" style={{ flex: 1.3 }}>
                <label>Student</label>
                <select
                  value={form.studentId}
                  onChange={(e) => setForm({ ...form, studentId: e.target.value })}
                >
                  <option value="">Select a student...</option>
                  {studentOptions.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="fw-form-group">
              <label>Flag Description</label>
              <textarea
                className="fw-notes-area"
                placeholder="Describe the issue or concern..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                style={{ minHeight: '80px' }}
              />
            </div>

            <div className="fw-form-row">
              <button type="submit" className="fw-btn fw-btn-gold">
                Submit Flag
              </button>
              <button
                type="button"
                className="fw-btn fw-btn-ghost"
                onClick={() => {
                  setShowForm(false);
                  setForm({
                    date: new Date().toISOString().slice(0, 10),
                    studentId: '',
                    description: '',
                  });
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Flags table */}
      {flags.length > 0 ? (
        <div className="fw-table-wrap">
          <table className="fw-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Student</th>
                <th>Flag</th>
                <th style={{ width: '80px' }}>Status</th>
                <th style={{ width: '70px' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {flags.map(flag => (
                <tr key={flag.id} className="data-row">
                  <td style={{ fontSize: '0.8rem' }}>{flag.date}</td>
                  <td>{flag.studentName}</td>
                  <td style={{ fontSize: '0.8rem', color: 'var(--fw-muted)' }}>
                    {flag.description}
                  </td>
                  <td>
                    <span className={`fw-badge fw-badge-${flag.status}`}>
                      {flag.status === 'open' ? 'Open' : 'Resolved'}
                    </span>
                  </td>
                  <td>
                    {flag.status === 'open' ? (
                      <button
                        className="fw-btn fw-btn-sm"
                        onClick={() => handleResolveFlag(flag.id)}
                        style={{
                          background: 'var(--fw-green)',
                          color: '#fff',
                          border: 'none',
                        }}
                      >
                        Resolve
                      </button>
                    ) : (
                      <button
                        className="fw-btn-del"
                        onClick={() => handleDeleteFlag(flag.id)}
                        title="Delete resolved flag"
                      >
                        ×
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="fw-note" style={{ marginTop: '1.5rem' }}>
          No flags yet. Click <strong>+ Add Flag</strong> to report an issue that requires administrative attention.
        </div>
      )}
    </div>
  );
}
