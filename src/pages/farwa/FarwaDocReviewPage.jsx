import { useState, useMemo, useCallback } from 'react';
import { usePortal } from '../../app/providers/PortalProvider';

function emptyForm() {
  return {
    studentId: '',
    docType: 'ps',
    revision: 1,
    notes: '',
  };
}

const DOC_TYPES = [
  { value: 'ps', label: 'Personal Statement', short: 'PS' },
  { value: 'resume', label: 'Resume', short: 'Resume' },
  { value: 'supp', label: 'Supplemental Essay', short: 'Supp' },
  { value: 'activity', label: 'Activity Description', short: 'Activity' },
];

export function FarwaDocReviewPage() {
  const {
    students,
    personalStatements,
    savePersonalStatement,
    updatePersonalStatement,
  } = usePortal();

  const [studentFilter, setStudentFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);
  const [expandedFeedback, setExpandedFeedback] = useState(new Set());

  // Get Farwa's student IDs
  const farwaStudentIds = useMemo(() => {
    return new Set(
      (Array.isArray(students) ? students : [])
        .filter((s) => s.coach === 'Farwa')
        .map((s) => s.id),
    );
  }, [students]);

  // Filter personal statements for Farwa's students
  const docReviews = useMemo(() => {
    return (Array.isArray(personalStatements) ? personalStatements : [])
      .filter((ps) => ps.type === 'review' && farwaStudentIds.has(ps.studentId))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [personalStatements, farwaStudentIds]);

  // Organize by column (status)
  const submittedDocs = useMemo(() => {
    if (studentFilter === 'all') {
      return docReviews.filter((d) => d.status === 'submitted');
    }
    return docReviews.filter((d) => d.status === 'submitted' && d.studentId === studentFilter);
  }, [docReviews, studentFilter]);

  const inReviewDocs = useMemo(() => {
    if (studentFilter === 'all') {
      return docReviews.filter((d) => d.status === 'reviewing');
    }
    return docReviews.filter((d) => d.status === 'reviewing' && d.studentId === studentFilter);
  }, [docReviews, studentFilter]);

  const approvedDocs = useMemo(() => {
    if (studentFilter === 'all') {
      return docReviews.filter((d) => d.status === 'approved');
    }
    return docReviews.filter((d) => d.status === 'approved' && d.studentId === studentFilter);
  }, [docReviews, studentFilter]);

  // Calculate stats
  const stats = useMemo(() => {
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());

    const awaitingReview = submittedDocs.length;
    const inReview = inReviewDocs.length;
    const approvedThisWeek = approvedDocs.filter((d) => new Date(d.createdAt) >= weekStart).length;
    const totalRevisions = docReviews.length;

    return {
      awaitingReview,
      inReview,
      approvedThisWeek,
      totalRevisions,
    };
  }, [submittedDocs, inReviewDocs, approvedDocs, docReviews]);

  const resetForm = useCallback(() => {
    setForm(emptyForm());
    setShowForm(false);
  }, []);

  const handleSubmit = useCallback((e) => {
    e.preventDefault();
    if (!form.studentId) return;

    const student = students.find((s) => s.id === form.studentId);
    const payload = {
      studentId: form.studentId,
      type: 'review',
      docType: form.docType,
      revision: parseInt(form.revision) || 1,
      status: 'submitted',
      feedback: '',
      content: '',
      createdAt: new Date().toISOString(),
    };

    setSaving(true);
    try {
      savePersonalStatement(payload);
    } finally {
      setSaving(false);
    }
    resetForm();
  }, [form, students, savePersonalStatement, resetForm]);

  const handleMoveStage = useCallback((doc, direction) => {
    const statusOrder = ['submitted', 'reviewing', 'approved'];
    const currentIndex = statusOrder.indexOf(doc.status);
    const newIndex = direction === 'forward' ? currentIndex + 1 : currentIndex - 1;

    if (newIndex >= 0 && newIndex < statusOrder.length) {
      updatePersonalStatement(doc.id, {
        status: statusOrder[newIndex],
      });
    }
  }, [updatePersonalStatement]);

  const toggleFeedback = (docId) => {
    const newSet = new Set(expandedFeedback);
    if (newSet.has(docId)) {
      newSet.delete(docId);
    } else {
      newSet.add(docId);
    }
    setExpandedFeedback(newSet);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  };

  const getDocLabel = (docType) => {
    const doc = DOC_TYPES.find((d) => d.value === docType);
    return doc?.short || docType;
  };

  const renderDocCard = (doc, canMoveBack, canMoveForward) => {
    const student = students.find((s) => s.id === doc.studentId);
    return (
      <div key={doc.id} className="fw-card">
        <div style={{ marginBottom: '0.75rem' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              marginBottom: '0.4rem',
            }}
          >
            <span style={{ fontSize: '0.86rem', fontWeight: '500' }}>
              {student?.name || 'Unknown'}
            </span>
            <span
              className="fw-badge"
              style={{
                background: 'var(--fw-cd)',
                color: 'var(--fw-muted)',
              }}
            >
              {getDocLabel(doc.docType)}
            </span>
            <span
              style={{
                fontSize: '0.7rem',
                color: 'var(--fw-hint)',
                marginLeft: 'auto',
              }}
            >
              Draft {doc.revision || 1}
            </span>
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--fw-hint)' }}>
            Updated {formatDate(doc.createdAt)}
          </div>
        </div>

        {/* Feedback section */}
        {doc.feedback && (
          <div style={{ marginBottom: '0.75rem' }}>
            <button
              className="fw-link"
              onClick={() => toggleFeedback(doc.id)}
              style={{ display: 'block', marginBottom: '0.4rem' }}
            >
              {expandedFeedback.has(doc.id) ? '▼' : '▶'} Feedback
            </button>
            {expandedFeedback.has(doc.id) && (
              <div
                style={{
                  background: 'var(--fw-cream)',
                  borderRadius: '4px',
                  padding: '0.6rem',
                  fontSize: '0.8rem',
                  color: 'var(--fw-muted)',
                  lineHeight: '1.5',
                }}
              >
                {doc.feedback}
              </div>
            )}
          </div>
        )}

        {/* Navigation buttons */}
        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
          {canMoveBack && (
            <button
              className="fw-btn fw-btn-ghost fw-btn-sm"
              onClick={() => handleMoveStage(doc, 'back')}
            >
              ← Back
            </button>
          )}
          {canMoveForward && (
            <button
              className="fw-btn fw-btn-gold fw-btn-sm"
              onClick={() => handleMoveStage(doc, 'forward')}
            >
              Next →
            </button>
          )}
        </div>
      </div>
    );
  };

  const farwaStudents = Array.isArray(students)
    ? students.filter((s) => s.coach === 'Farwa')
    : [];

  return (
    <div className="fw-page">
      <div className="fw-label">Document Workflow</div>
      <h1 className="fw-title">
        Document <em>Reviews</em>
      </h1>
      <p className="fw-subtitle">
        Track revisions and approve student writing submissions.
      </p>

      {/* Stats row */}
      <div className="fw-stat-row">
        <div className="fw-stat-card">
          <div className="fw-stat-label">Awaiting Review</div>
          <div className="fw-stat-value">{stats.awaitingReview}</div>
        </div>
        <div className="fw-stat-card">
          <div className="fw-stat-label">In Review</div>
          <div className="fw-stat-value">{stats.inReview}</div>
        </div>
        <div className="fw-stat-card">
          <div className="fw-stat-label">Approved This Week</div>
          <div className="fw-stat-value">{stats.approvedThisWeek}</div>
        </div>
        <div className="fw-stat-card">
          <div className="fw-stat-label">Total Revisions</div>
          <div className="fw-stat-value">{stats.totalRevisions}</div>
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
          {showForm ? '✕ Cancel' : '+ Add Review Item'}
        </button>
      </div>

      {/* Add form */}
      {showForm && (
        <div className="fw-add-form">
          <form onSubmit={handleSubmit}>
            <div className="fw-form-row">
              <div className="fw-form-group" style={{ flex: 1.5 }}>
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
                <label>Document Type</label>
                <select
                  className="fw-input"
                  value={form.docType}
                  onChange={(e) => setForm({ ...form, docType: e.target.value })}
                >
                  {DOC_TYPES.map((dt) => (
                    <option key={dt.value} value={dt.value}>
                      {dt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="fw-form-group" style={{ flex: 0.8 }}>
                <label>Revision #</label>
                <input
                  type="number"
                  className="fw-input"
                  min="1"
                  value={form.revision}
                  onChange={(e) => setForm({ ...form, revision: e.target.value })}
                />
              </div>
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
                {saving ? 'Saving...' : 'Create Item'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Kanban columns */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5rem' }}>
        {/* Drafts Submitted */}
        <div>
          <h2
            style={{
              fontSize: '0.86rem',
              fontWeight: '600',
              marginBottom: '0.75rem',
              color: 'var(--fw-ink)',
            }}
          >
            Drafts Submitted
          </h2>
          {submittedDocs.length === 0 ? (
            <div className="fw-note">No drafts awaiting review.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {submittedDocs.map((doc) =>
                renderDocCard(doc, false, true),
              )}
            </div>
          )}
        </div>

        {/* In Review */}
        <div>
          <h2
            style={{
              fontSize: '0.86rem',
              fontWeight: '600',
              marginBottom: '0.75rem',
              color: 'var(--fw-ink)',
            }}
          >
            In Review
          </h2>
          {inReviewDocs.length === 0 ? (
            <div className="fw-note">No documents currently in review.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {inReviewDocs.map((doc) =>
                renderDocCard(doc, true, true),
              )}
            </div>
          )}
        </div>

        {/* Approved */}
        <div>
          <h2
            style={{
              fontSize: '0.86rem',
              fontWeight: '600',
              marginBottom: '0.75rem',
              color: 'var(--fw-em)',
            }}
          >
            Approved
          </h2>
          {approvedDocs.length === 0 ? (
            <div className="fw-note">No approved documents.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {approvedDocs.map((doc) =>
                renderDocCard(doc, true, false),
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
