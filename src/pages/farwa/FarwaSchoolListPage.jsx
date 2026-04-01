import { useState, useMemo, useCallback } from 'react';
import { usePortalWithToast } from '../../hooks/usePortalWithToast';
import { useSearchParams } from 'react-router-dom';
import { Plus, Trash2, Edit2, Download } from 'lucide-react';
import { EmptyState } from '../../components/EmptyState';
import { useToast } from '../../components/Toast';

export function FarwaSchoolListPage() {
  const { students, schoolLists, farwaStudentIds, saveSchoolListEntry, updateSchoolListEntry, deleteSchoolListEntry } = usePortalWithToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const farwaStudents = useMemo(() => {
    return students.filter(s => farwaStudentIds.includes(s.id));
  }, [students, farwaStudentIds]);

  const selectedStudentId = searchParams.get('student') || farwaStudents[0]?.id || null;

  const studentSchools = useMemo(() => {
    return schoolLists
      .filter(school => school.studentId === selectedStudentId)
      .sort((a, b) => (a.priority || 999) - (b.priority || 999));
  }, [schoolLists, selectedStudentId]);

  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    schoolName: '',
    deadline: '',
    requirementsStatus: 'not-started',
    priority: 3,
    notes: ''
  });

  const resetForm = useCallback(() => {
    setFormData({
      schoolName: '',
      deadline: '',
      requirementsStatus: 'not-started',
      priority: 3,
      notes: ''
    });
    setEditingId(null);
    setIsEditing(false);
  }, []);

  const handleEdit = useCallback((school) => {
    setFormData({
      schoolName: school.schoolName || '',
      deadline: school.deadline || '',
      requirementsStatus: school.requirementsStatus || 'not-started',
      priority: school.priority || 3,
      notes: school.notes || ''
    });
    setEditingId(school.id);
    setIsEditing(true);
  }, []);

  const handleSubmit = useCallback((e) => {
    e.preventDefault();
    if (!formData.schoolName.trim() || !selectedStudentId) return;

    if (editingId) {
      updateSchoolListEntry(editingId, {
        ...formData,
        priority: parseInt(formData.priority, 10)
      });
    } else {
      saveSchoolListEntry({
        studentId: selectedStudentId,
        ...formData,
        priority: parseInt(formData.priority, 10)
      });
    }
    resetForm();
  }, [formData, selectedStudentId, editingId, saveSchoolListEntry, updateSchoolListEntry, resetForm]);

  const handleDelete = useCallback((id) => {
    if (window.confirm('Delete this school from the list?')) {
      deleteSchoolListEntry(id);
    }
  }, [deleteSchoolListEntry]);

  const { showToast } = useToast();
  const [importing, setImporting] = useState(false);

  const handleImportFromBuilder = useCallback(async () => {
    if (!selectedStudentId) return;
    try {
      const raw = localStorage.getItem('acethedat.schoolListExport');
      if (!raw) {
        showToast('No saved list found. Open the School List Builder and click "Save to Portal" first.', 'warning');
        return;
      }
      const data = JSON.parse(raw);
      if (!data.schools || data.schools.length === 0) {
        showToast('The saved list is empty.', 'warning');
        return;
      }
      setImporting(true);
      const existingNames = new Set(studentSchools.map(s => s.schoolName.toLowerCase()));
      let added = 0;
      for (const school of data.schools) {
        if (existingNames.has(school.name.toLowerCase())) continue;
        await saveSchoolListEntry(selectedStudentId, {
          schoolName: school.name,
          notes: `${school.tier} · DAT ${school.avgDat} · GPA ${school.avgGpa} · ${school.acceptRate}% accept${school.note ? ' · ' + school.note : ''}`,
          priority: school.tier === 'Safety' ? 1 : school.tier === 'Target' ? 2 : 3,
          requirementsStatus: 'not-started',
        });
        added++;
      }
      showToast(`Imported ${added} school${added !== 1 ? 's' : ''} from the builder${data.studentName ? ` (${data.studentName})` : ''}.`, 'success');
      localStorage.removeItem('acethedat.schoolListExport');
    } catch (err) {
      showToast('Failed to import: ' + (err.message || 'Unknown error'), 'error');
    } finally {
      setImporting(false);
    }
  }, [selectedStudentId, studentSchools, saveSchoolListEntry, showToast]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'not-started':
        return 'var(--text-muted)';
      case 'in-progress':
        return 'var(--warning)';
      case 'complete':
        return 'var(--success)';
      default:
        return 'var(--text-lo)';
    }
  };

  return (
    <div className="animate-in">
      <div className="section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="section-header-title">School List</h1>
          <p className="section-header-sub">Manage target dental schools</p>
        </div>
        <button
          className="btn btn-gold"
          onClick={handleImportFromBuilder}
          disabled={importing || !selectedStudentId}
          style={{ fontSize: '0.8125rem', display: 'flex', alignItems: 'center', gap: 6 }}
        >
          <Download size={14} />
          {importing ? 'Importing...' : 'Import from Builder'}
        </button>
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

      <div className="resp-grid-2col" style={{ gap: '2rem' }}>
        {/* Form Panel */}
        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">{isEditing ? 'Edit School' : 'Add School'}</div>
          </div>

          <form onSubmit={handleSubmit} style={{ padding: '1.5rem' }}>
            <div style={{ marginBottom: '1rem' }}>
              <label className="form-label">School Name *</label>
              <input
                type="text"
                value={formData.schoolName}
                onChange={(e) => setFormData({ ...formData, schoolName: e.target.value })}
                className="form-input"
                placeholder="e.g., University of Michigan School of Dentistry"
                required
              />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label className="form-label">Application Deadline</label>
              <input
                type="date"
                value={formData.deadline}
                onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                className="form-input"
              />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label className="form-label">Requirements Status</label>
              <select
                value={formData.requirementsStatus}
                onChange={(e) => setFormData({ ...formData, requirementsStatus: e.target.value })}
                className="form-select"
              >
                <option value="not-started">Not Started</option>
                <option value="in-progress">In Progress</option>
                <option value="complete">Complete</option>
              </select>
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
                placeholder="Special requirements, strengths match, etc."
                rows={3}
                style={{ fontFamily: 'inherit', resize: 'vertical' }}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button type="submit" className="btn btn-gold" style={{ flex: 1 }}>
                {editingId ? 'Update' : 'Add'} School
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
              {farwaStudents.find(s => s.id === selectedStudentId)?.name || 'Select Student'}'s Schools
            </div>
            <span className="tag tag-muted">{studentSchools.length}</span>
          </div>

          {studentSchools.length === 0 ? (
            <EmptyState
              title="No schools added"
              subtitle="Add target schools for your students."
              action={{ label: 'Add School', onClick: () => setIsEditing(true) }}
            />
          ) : (
            <>
              <div style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>School Name</th>
                      <th>Deadline</th>
                      <th>Requirements</th>
                      <th>Priority</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {studentSchools.map(school => (
                      <tr key={school.id}>
                        <td style={{ fontWeight: '500', color: 'var(--text-hi)' }}>
                          {school.schoolName}
                        </td>
                        <td style={{ color: 'var(--text-lo)' }}>
                          {school.deadline ? new Date(school.deadline).toLocaleDateString() : '—'}
                        </td>
                        <td>
                          <span
                            className="tag"
                            style={{
                              backgroundColor: `${getStatusColor(school.requirementsStatus)}33`,
                              color: getStatusColor(school.requirementsStatus)
                            }}
                          >
                            {school.requirementsStatus}
                          </span>
                        </td>
                        <td style={{ textAlign: 'center', fontWeight: '600', color: 'var(--gold)' }}>
                          {school.priority}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button
                              onClick={() => handleEdit(school)}
                              className="btn btn-subtle"
                              style={{ padding: '0.5rem', minWidth: 'auto' }}
                              title="Edit"
                            >
                              <Edit2 size={16} />
                            </button>
                            <button
                              onClick={() => handleDelete(school.id)}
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
                Showing {studentSchools.length} school{studentSchools.length !== 1 ? 's' : ''} sorted by priority
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
