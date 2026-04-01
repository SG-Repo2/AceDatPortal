import { useState, useMemo, useCallback } from 'react';
import { usePortalWithToast } from '../../hooks/usePortalWithToast';
import { useSearchParams } from 'react-router-dom';
import { Plus, CheckCircle2, Circle, Trash2, Edit2 } from 'lucide-react';
import { EmptyState } from '../../components/EmptyState';

export function FarwaMilestonePage() {
  const { students, milestones, farwaStudentIds, saveMilestone, updateMilestone, deleteMilestone } = usePortalWithToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const farwaStudents = useMemo(() => {
    return students.filter(s => farwaStudentIds.includes(s.id));
  }, [students, farwaStudentIds]);

  const selectedStudentId = searchParams.get('student') || farwaStudents[0]?.id || null;

  const studentMilestones = useMemo(() => {
    return milestones
      .filter(m => m.studentId === selectedStudentId)
      .sort((a, b) => {
        const categoryOrder = { 'AADSAS': 0, 'Secondaries': 1, 'Interviews': 2, 'Decisions': 3 };
        const categoryDiff = (categoryOrder[a.category] || 4) - (categoryOrder[b.category] || 4);
        if (categoryDiff !== 0) return categoryDiff;
        return new Date(a.targetDate) - new Date(b.targetDate);
      });
  }, [milestones, selectedStudentId]);

  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    category: 'AADSAS',
    targetDate: '',
    completedDate: '',
    status: 'pending'
  });

  const resetForm = useCallback(() => {
    setFormData({
      title: '',
      category: 'AADSAS',
      targetDate: '',
      completedDate: '',
      status: 'pending'
    });
    setEditingId(null);
    setIsEditing(false);
  }, []);

  const handleEdit = useCallback((milestone) => {
    setFormData({
      title: milestone.title || '',
      category: milestone.category || 'AADSAS',
      targetDate: milestone.targetDate || '',
      completedDate: milestone.completedDate || '',
      status: milestone.status || 'pending'
    });
    setEditingId(milestone.id);
    setIsEditing(true);
  }, []);

  const handleSubmit = useCallback((e) => {
    e.preventDefault();
    if (!formData.title.trim() || !selectedStudentId) return;

    if (editingId) {
      updateMilestone(editingId, formData);
    } else {
      saveMilestone({
        studentId: selectedStudentId,
        ...formData
      });
    }
    resetForm();
  }, [formData, selectedStudentId, editingId, saveMilestone, updateMilestone, resetForm]);

  const handleDelete = useCallback((id) => {
    if (window.confirm('Delete this milestone?')) {
      deleteMilestone(id);
    }
  }, [deleteMilestone]);

  const handleStatusChange = useCallback((id, newStatus) => {
    const milestone = studentMilestones.find(m => m.id === id);
    if (milestone) {
      updateMilestone(id, {
        ...milestone,
        status: newStatus,
        completedDate: newStatus === 'completed' ? new Date().toISOString().split('T')[0] : milestone.completedDate
      });
    }
  }, [studentMilestones, updateMilestone]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return 'var(--success)';
      case 'in-progress':
        return 'var(--warning)';
      case 'pending':
        return 'var(--text-muted)';
      default:
        return 'var(--text-lo)';
    }
  };

  const getCategoryColor = (category) => {
    switch (category) {
      case 'AADSAS':
        return 'var(--gold)';
      case 'Secondaries':
        return 'var(--text-lo)';
      case 'Interviews':
        return 'var(--success)';
      case 'Decisions':
        return 'var(--warning)';
      default:
        return 'var(--text-muted)';
    }
  };

  const groupedMilestones = useMemo(() => {
    const groups = {};
    studentMilestones.forEach(m => {
      if (!groups[m.category]) groups[m.category] = [];
      groups[m.category].push(m);
    });
    return groups;
  }, [studentMilestones]);

  return (
    <div className="animate-in">
      <div className="section-header">
        <h1 className="section-header-title">Application Timeline</h1>
        <p className="section-header-sub">Track key milestones in the application cycle</p>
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
            <div className="panel-title">{isEditing ? 'Edit Milestone' : 'Add Milestone'}</div>
          </div>

          <form onSubmit={handleSubmit} style={{ padding: '1.5rem' }}>
            <div style={{ marginBottom: '1rem' }}>
              <label className="form-label">Title *</label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="form-input"
                placeholder="e.g., Submit AADSAS application"
                required
              />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label className="form-label">Category</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="form-select"
              >
                <option value="AADSAS">AADSAS</option>
                <option value="Secondaries">Secondaries</option>
                <option value="Interviews">Interviews</option>
                <option value="Decisions">Decisions</option>
              </select>
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label className="form-label">Target Date</label>
              <input
                type="date"
                value={formData.targetDate}
                onChange={(e) => setFormData({ ...formData, targetDate: e.target.value })}
                className="form-input"
              />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label className="form-label">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="form-select"
              >
                <option value="pending">Pending</option>
                <option value="in-progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            {formData.status === 'completed' && (
              <div style={{ marginBottom: '1.5rem' }}>
                <label className="form-label">Completed Date</label>
                <input
                  type="date"
                  value={formData.completedDate}
                  onChange={(e) => setFormData({ ...formData, completedDate: e.target.value })}
                  className="form-input"
                />
              </div>
            )}

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button type="submit" className="btn btn-gold" style={{ flex: 1 }}>
                {editingId ? 'Update' : 'Add'} Milestone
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

        {/* Timeline Panel */}
        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">Timeline</div>
            <span className="tag tag-muted">{studentMilestones.length}</span>
          </div>

          <div style={{ padding: '1.5rem' }}>
            {studentMilestones.length === 0 ? (
              <EmptyState
                title="No milestones"
                subtitle="Create milestones to track application progress."
                action={{ label: 'Add Milestone', onClick: () => setIsEditing(true) }}
              />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {Object.entries(groupedMilestones).map(([category, items]) => (
                  <div key={category}>
                    <div style={{
                      fontSize: '0.85rem',
                      fontWeight: '600',
                      color: getCategoryColor(category),
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px',
                      marginBottom: '0.75rem'
                    }}>
                      {category}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      {items.map((milestone, idx) => (
                        <div
                          key={milestone.id}
                          style={{
                            display: 'flex',
                            gap: '1rem',
                            alignItems: 'flex-start',
                            padding: '0.75rem',
                            backgroundColor: 'var(--border)',
                            borderRadius: 'var(--r-md)',
                            position: 'relative'
                          }}
                        >
                          {/* Timeline Line */}
                          {idx < items.length - 1 && (
                            <div style={{
                              position: 'absolute',
                              left: '1.35rem',
                              top: '2.5rem',
                              width: '2px',
                              height: '3rem',
                              backgroundColor: 'var(--gold-dim)'
                            }} />
                          )}

                          {/* Status Icon */}
                          <button
                            onClick={() => handleStatusChange(milestone.id, milestone.status === 'completed' ? 'pending' : 'completed')}
                            style={{
                              background: 'none',
                              border: 'none',
                              cursor: 'pointer',
                              padding: '0.25rem',
                              marginTop: '0.25rem',
                              zIndex: 1
                            }}
                          >
                            {milestone.status === 'completed' ? (
                              <CheckCircle2 size={24} style={{ color: 'var(--success)' }} />
                            ) : (
                              <Circle size={24} style={{ color: getStatusColor(milestone.status) }} />
                            )}
                          </button>

                          {/* Content */}
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: '500', color: 'var(--text-hi)', marginBottom: '0.25rem' }}>
                              {milestone.title}
                            </div>

                            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                              {milestone.targetDate && (
                                <span>
                                  Target: {new Date(milestone.targetDate).toLocaleDateString()}
                                </span>
                              )}
                              {milestone.completedDate && (
                                <span style={{ marginLeft: '1rem' }}>
                                  Completed: {new Date(milestone.completedDate).toLocaleDateString()}
                                </span>
                              )}
                            </div>

                            <span
                              className="tag"
                              style={{
                                fontSize: '0.75rem',
                                backgroundColor: `${getStatusColor(milestone.status)}33`,
                                color: getStatusColor(milestone.status)
                              }}
                            >
                              {milestone.status}
                            </span>
                          </div>

                          {/* Actions */}
                          <div style={{ display: 'flex', gap: '0.25rem', marginTop: '0.25rem' }}>
                            <button
                              onClick={() => handleEdit(milestone)}
                              className="btn btn-subtle"
                              style={{ padding: '0.4rem', minWidth: 'auto' }}
                              title="Edit"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              onClick={() => handleDelete(milestone.id)}
                              className="btn btn-subtle"
                              style={{ padding: '0.4rem', minWidth: 'auto', color: 'var(--danger)' }}
                              title="Delete"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
