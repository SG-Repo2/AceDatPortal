import { useState, useMemo, useCallback } from 'react';
import { usePortalWithToast } from '../../hooks/usePortalWithToast';
import { useSearchParams } from 'react-router-dom';
import { Plus, Trash2, Edit2 } from 'lucide-react';
import { EmptyState } from '../../components/EmptyState';

export function FarwaApplicationTrackerPage() {
  const { students, applications, farwaStudentIds, saveApplication, updateApplication, deleteApplication } = usePortalWithToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const farwaStudents = useMemo(() => {
    return students.filter(s => farwaStudentIds.includes(s.id));
  }, [students, farwaStudentIds]);

  const selectedStudentId = searchParams.get('student') || farwaStudents[0]?.id || null;

  const studentApplications = useMemo(() => {
    return applications
      .filter(a => a.studentId === selectedStudentId)
      .sort((a, b) => new Date(a.deadline) - new Date(b.deadline));
  }, [applications, selectedStudentId]);

  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    schoolName: '',
    status: 'drafting',
    deadline: '',
    submittedDate: '',
    priority: 3,
    notes: ''
  });

  const resetForm = useCallback(() => {
    setFormData({
      schoolName: '',
      status: 'drafting',
      deadline: '',
      submittedDate: '',
      priority: 3,
      notes: ''
    });
    setEditingId(null);
    setIsEditing(false);
  }, []);

  const handleEdit = useCallback((app) => {
    setFormData({
      schoolName: app.schoolName || '',
      status: app.status || 'drafting',
      deadline: app.deadline || '',
      submittedDate: app.submittedDate || '',
      priority: app.priority || 3,
      notes: app.notes || ''
    });
    setEditingId(app.id);
    setIsEditing(true);
  }, []);

  const handleSubmit = useCallback((e) => {
    e.preventDefault();
    if (!formData.schoolName.trim() || !selectedStudentId) return;

    if (editingId) {
      updateApplication(editingId, {
        ...formData,
        priority: parseInt(formData.priority, 10)
      });
    } else {
      saveApplication({
        studentId: selectedStudentId,
        ...formData,
        priority: parseInt(formData.priority, 10)
      });
    }
    resetForm();
  }, [formData, selectedStudentId, editingId, saveApplication, updateApplication, resetForm]);

  const handleDelete = useCallback((id) => {
    if (window.confirm('Delete this application?')) {
      deleteApplication(id);
    }
  }, [deleteApplication]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'drafting':
        return 'var(--gold)';
      case 'submitted':
        return 'var(--text-lo)';
      case 'interview':
        return 'var(--success)';
      case 'accepted':
        return '#22c55e';
      case 'rejected':
        return 'var(--danger)';
      case 'waitlisted':
        return 'var(--warning)';
      default:
        return 'var(--text-muted)';
    }
  };

  return (
    <div className="animate-in">
      <div className="section-header">
        <h1 className="section-header-title">Application Tracker</h1>
        <p className="section-header-sub">Manage dental school applications</p>
      </div>

      <div className="resp-grid-2col" style={{ gap: '2rem' }}>
        {/* Form Panel */}
        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">{isEditing ? 'Edit Application' : 'Add Application'}</div>
          </div>

          <form onSubmit={handleSubmit} style={{ padding: '1.5rem' }}>
            <div style={{ marginBottom: '1rem' }}>
              <label className="form-label">Select Student</label>
              <select
                value={selectedStudentId || ''}
                onChange={(e) => setSearchParams({ student: e.target.value })}
                className="form-select"
              >
                {farwaStudents.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label className="form-label">School Name *</label>
              <input
                type="text"
                value={formData.schoolName}
                onChange={(e) => setFormData({ ...formData, schoolName: e.target.value })}
                className="form-input"
                placeholder="e.g., Harvard School of Dental Medicine"
                required
              />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label className="form-label">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="form-select"
              >
                <option value="drafting">Drafting</option>
                <option value="submitted">Submitted</option>
                <option value="interview">Interview</option>
                <option value="accepted">Accepted</option>
                <option value="rejected">Rejected</option>
                <option value="waitlisted">Waitlisted</option>
              </select>
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label className="form-label">Deadline</label>
              <input
                type="date"
                value={formData.deadline}
                onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                className="form-input"
              />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label className="form-label">Submitted Date</label>
              <input
                type="date"
                value={formData.submittedDate}
                onChange={(e) => setFormData({ ...formData, submittedDate: e.target.value })}
                className="form-input"
              />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label className="form-label">Priority (1-5)</label>
              <input
                type="number"
                min="1"
                max="5"
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                className="form-input"
              />
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <label className="form-label">Notes</label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="form-input"
                placeholder="Application notes, next steps, etc."
                rows={3}
                style={{ fontFamily: 'inherit', resize: 'vertical' }}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button type="submit" className="btn btn-gold" style={{ flex: 1 }}>
                {editingId ? 'Update' : 'Add'} Application
              </button>
              {isEditing && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="btn btn-subtle"
                  style={{ flex: 1 }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Table Panel */}
        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">
              {farwaStudents.find(s => s.id === selectedStudentId)?.name || 'Select Student'}'s Applications
            </div>
            <span className="tag tag-muted">{studentApplications.length}</span>
          </div>

          {studentApplications.length === 0 ? (
            <EmptyState
              title="No applications yet"
              subtitle="Add a school application to start tracking."
              action={{ label: 'Add Application', onClick: () => setIsEditing(true) }}
            />
          ) : (
            <>
              <div style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>School Name</th>
                      <th>Status</th>
                      <th>Deadline</th>
                      <th>Submitted</th>
                      <th>Priority</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {studentApplications.map(app => (
                      <tr key={app.id}>
                        <td style={{ fontWeight: '500', color: 'var(--text-hi)' }}>
                          {app.schoolName}
                        </td>
                        <td>
                          <span
                            className="tag"
                            style={{
                              backgroundColor: `${getStatusColor(app.status)}33`,
                              color: getStatusColor(app.status)
                            }}
                          >
                            {app.status}
                          </span>
                        </td>
                        <td style={{ color: 'var(--text-lo)' }}>
                          {app.deadline ? new Date(app.deadline).toLocaleDateString() : '—'}
                        </td>
                        <td style={{ color: 'var(--text-lo)' }}>
                          {app.submittedDate ? new Date(app.submittedDate).toLocaleDateString() : '—'}
                        </td>
                        <td style={{ textAlign: 'center', fontWeight: '600', color: 'var(--gold)' }}>
                          {app.priority}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button
                              onClick={() => handleEdit(app)}
                              className="btn btn-subtle"
                              style={{ padding: '0.5rem', minWidth: 'auto' }}
                              title="Edit"
                            >
                              <Edit2 size={16} />
                            </button>
                            <button
                              onClick={() => handleDelete(app.id)}
                              className="btn btn-subtle"
                              style={{ padding: '0.5rem', minWidth: 'auto', color: 'var(--danger)' }}
                              title="Delete"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ padding: '1rem', borderTop: `1px solid var(--border)`, color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                Showing {studentApplications.length} application{studentApplications.length !== 1 ? 's' : ''}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
