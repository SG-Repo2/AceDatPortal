import { useState, useMemo, useCallback } from 'react';
import { usePortalWithToast } from '../../hooks/usePortalWithToast';
import { useSearchParams } from 'react-router-dom';
import { Plus, ChevronDown, ChevronUp, MessageSquare, Trash2 } from 'lucide-react';
import { EmptyState } from '../../components/EmptyState';

export function FarwaPersonalStatementPage() {
  const { students, personalStatements, farwaStudentIds, savePersonalStatement, updatePersonalStatement, deletePersonalStatement } = usePortalWithToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const farwaStudents = useMemo(() => {
    return students.filter(s => farwaStudentIds.includes(s.id));
  }, [students, farwaStudentIds]);

  const selectedStudentId = searchParams.get('student') || farwaStudents[0]?.id || null;

  const studentStatements = useMemo(() => {
    return personalStatements
      .filter(ps => ps.studentId === selectedStudentId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [personalStatements, selectedStudentId]);

  const [expandedId, setExpandedId] = useState(null);
  const [showNewForm, setShowNewForm] = useState(false);
  const [feedbackEdit, setFeedbackEdit] = useState({});
  const [newContent, setNewContent] = useState('');

  const handleAddVersion = useCallback((e) => {
    e.preventDefault();
    if (!newContent.trim() || !selectedStudentId) return;

    const versionNumber = (studentStatements.length || 0) + 1;
    savePersonalStatement({
      studentId: selectedStudentId,
      versionNumber,
      content: newContent,
      status: 'draft',
      createdAt: new Date().toISOString()
    });

    setNewContent('');
    setShowNewForm(false);
  }, [newContent, selectedStudentId, studentStatements, savePersonalStatement]);

  const handleAddFeedback = useCallback((statementId, feedback) => {
    const statement = studentStatements.find(s => s.id === statementId);
    if (statement) {
      updatePersonalStatement(statementId, {
        ...statement,
        feedback: (statement.feedback || '') + (statement.feedback ? '\n\n' : '') + feedback,
        status: 'in-review'
      });
      setFeedbackEdit(prev => ({ ...prev, [statementId]: '' }));
    }
  }, [studentStatements, updatePersonalStatement]);

  const handleStatusChange = useCallback((statementId, newStatus) => {
    const statement = studentStatements.find(s => s.id === statementId);
    if (statement) {
      updatePersonalStatement(statementId, {
        ...statement,
        status: newStatus
      });
    }
  }, [studentStatements, updatePersonalStatement]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'draft':
        return 'var(--warning)';
      case 'in-review':
        return 'var(--text-lo)';
      case 'revised':
        return 'var(--success)';
      case 'final':
        return 'var(--gold)';
      default:
        return 'var(--text-muted)';
    }
  };

  return (
    <div className="animate-in">
      <div className="section-header">
        <h1 className="section-header-title">Personal Statements</h1>
        <p className="section-header-sub">Track statement versions and feedback</p>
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

      {/* New Version Form */}
      {!showNewForm ? (
        <button onClick={() => setShowNewForm(true)} className="btn btn-gold" style={{ marginBottom: '2rem' }}>
          <Plus size={18} style={{ marginRight: '0.5rem' }} />
          New Version
        </button>
      ) : (
        <div className="panel" style={{ marginBottom: '2rem' }}>
          <div className="panel-header">
            <div className="panel-title">Add New Version</div>
          </div>
          <form onSubmit={handleAddVersion} style={{ padding: '1.5rem' }}>
            <div style={{ marginBottom: '1rem' }}>
              <label className="form-label">Content *</label>
              <textarea
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                className="form-input"
                placeholder="Paste or type the personal statement content..."
                rows={8}
                required
                style={{ fontFamily: 'monospace', fontSize: '0.9rem' }}
              />
            </div>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button type="submit" className="btn btn-gold">Add Version</button>
              <button
                type="button"
                onClick={() => { setShowNewForm(false); setNewContent(''); }}
                className="btn btn-subtle"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Statements Timeline */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {studentStatements.length === 0 ? (
          <EmptyState
            title="No personal statements"
            subtitle="Students will see their drafts here once they start writing."
            action={{ label: 'New Version', onClick: () => setShowNewForm(true) }}
          />
        ) : (
          studentStatements.map((statement) => (
            <div key={statement.id} className="panel">
              <div
                onClick={() => setExpandedId(expandedId === statement.id ? null : statement.id)}
                style={{
                  padding: '1.5rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  backgroundColor: 'var(--bg-panel-hover)'
                }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.75rem' }}>
                    <div style={{ fontWeight: '600', color: 'var(--text-hi)' }}>
                      Version {statement.versionNumber}
                    </div>
                    <span
                      className="tag"
                      style={{
                        backgroundColor: `${getStatusColor(statement.status)}33`,
                        color: getStatusColor(statement.status)
                      }}
                    >
                      {statement.status}
                    </span>
                  </div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                    {new Date(statement.createdAt).toLocaleDateString()} at {new Date(statement.createdAt).toLocaleTimeString()}
                  </div>
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                  }}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.5rem' }}
                  className="btn btn-subtle"
                >
                  {expandedId === statement.id ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </button>
              </div>

              {expandedId === statement.id && (
                <div style={{ padding: '1.5rem', borderTop: `1px solid var(--border)` }}>
                  {/* Status Selector */}
                  <div style={{ marginBottom: '1.5rem' }}>
                    <label className="form-label">Status</label>
                    <select
                      value={statement.status || 'draft'}
                      onChange={(e) => handleStatusChange(statement.id, e.target.value)}
                      className="form-select"
                    >
                      <option value="draft">Draft</option>
                      <option value="in-review">In Review</option>
                      <option value="revised">Revised</option>
                      <option value="final">Final</option>
                    </select>
                  </div>

                  {/* Content */}
                  <div style={{ marginBottom: '1.5rem' }}>
                    <div className="form-label">Content</div>
                    <div style={{
                      padding: '1rem',
                      backgroundColor: 'var(--border)',
                      borderRadius: 'var(--r-md)',
                      fontFamily: 'monospace',
                      fontSize: '0.85rem',
                      lineHeight: '1.5',
                      maxHeight: '300px',
                      overflowY: 'auto',
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word'
                    }}>
                      {statement.content}
                    </div>
                  </div>

                  {/* Feedback Section */}
                  <div style={{ marginBottom: '1.5rem', paddingTop: '1.5rem', borderTop: `1px solid var(--border)` }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                      <MessageSquare size={18} style={{ color: 'var(--gold)' }} />
                      <div className="form-label" style={{ margin: 0 }}>Feedback</div>
                    </div>

                    {statement.feedback && (
                      <div style={{
                        padding: '1rem',
                        backgroundColor: 'var(--gold-bg)',
                        borderLeft: `3px solid var(--gold)`,
                        borderRadius: 'var(--r-md)',
                        marginBottom: '1rem',
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word',
                        lineHeight: '1.5'
                      }}>
                        {statement.feedback}
                      </div>
                    )}

                    <form onSubmit={(e) => {
                      e.preventDefault();
                      if (feedbackEdit[statement.id]?.trim()) {
                        handleAddFeedback(statement.id, feedbackEdit[statement.id]);
                      }
                    }}>
                      <textarea
                        value={feedbackEdit[statement.id] || ''}
                        onChange={(e) => setFeedbackEdit(prev => ({ ...prev, [statement.id]: e.target.value }))}
                        className="form-input"
                        placeholder="Add feedback or revision notes..."
                        rows={3}
                        style={{ marginBottom: '0.75rem' }}
                      />
                      <button type="submit" className="btn btn-subtle">
                        Add Feedback
                      </button>
                    </form>
                  </div>

                  {/* Delete Button */}
                  <div style={{ paddingTop: '1.5rem', borderTop: `1px solid var(--border)` }}>
                    <button
                      onClick={() => {
                        if (window.confirm('Delete this version?')) {
                          deletePersonalStatement(statement.id);
                        }
                      }}
                      className="btn btn-subtle"
                      style={{ color: 'var(--danger)' }}
                    >
                      <Trash2 size={16} style={{ marginRight: '0.5rem' }} />
                      Delete Version
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
