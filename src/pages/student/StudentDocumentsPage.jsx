import { useState, useMemo, useEffect } from 'react';
import { usePortal } from '../../app/providers/PortalProvider';
import { Upload, X } from 'lucide-react';
import '../../styles/farwa.css';

const LS_UPLOADS_KEY = 'acedat.uploads';
const DOCUMENT_TYPES = [
  { value: 'personal_statement', label: 'Personal Statement' },
  { value: 'secondary_essay', label: 'Secondary Essay' },
  { value: 'letter_recommendation', label: 'Letter of Recommendation' },
  { value: 'resume_cv', label: 'Resume/CV' },
  { value: 'transcript', label: 'Transcript' },
  { value: 'other', label: 'Other' },
];

export function StudentDocumentsPage() {
  const { session, documentStatus, personalStatements } = usePortal();
  const [uploads, setUploads] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    type: 'personal_statement',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);

  // Load uploads from localStorage
  useEffect(() => {
    const stored = localStorage.getItem(`${LS_UPLOADS_KEY}.${session?.studentId}`);
    if (stored && session?.studentId) {
      try {
        setUploads(JSON.parse(stored));
      } catch (error) {
        console.error('Failed to load uploads:', error);
      }
    }
  }, [session?.studentId]);

  if (!session?.studentId) {
    return (
      <div className="fw-page">
        <p style={{ color: 'var(--fw-muted)' }}>Please log in to view your documents.</p>
      </div>
    );
  }

  // Combine documentStatus and personalStatements
  const allDocuments = useMemo(() => {
    const docs = [];

    // Add from documentStatus
    if (documentStatus && Array.isArray(documentStatus)) {
      documentStatus.forEach(doc => {
        if (doc.studentId === session.studentId) {
          docs.push({
            id: doc.id,
            name: doc.title || doc.name || 'Untitled',
            type: doc.type || 'other',
            status: doc.status || 'pending_review',
            lastUpdated: doc.updatedAt || doc.lastUpdated || new Date().toISOString(),
            source: 'portal',
          });
        }
      });
    }

    // Add from personalStatements
    if (personalStatements && Array.isArray(personalStatements)) {
      personalStatements.forEach(stmt => {
        if (stmt.studentId === session.studentId) {
          docs.push({
            id: stmt.id,
            name: stmt.title || 'Personal Statement',
            type: 'personal_statement',
            status: stmt.status || 'draft',
            lastUpdated: stmt.updatedAt || stmt.lastUpdated || new Date().toISOString(),
            source: 'statements',
          });
        }
      });
    }

    return docs;
  }, [documentStatus, personalStatements, session.studentId]);

  // Combine with local uploads
  const combinedDocuments = useMemo(() => {
    return [...allDocuments, ...uploads].sort((a, b) =>
      new Date(b.lastUpdated) - new Date(a.lastUpdated)
    );
  }, [allDocuments, uploads]);

  const stats = useMemo(() => {
    const total = combinedDocuments.length;
    const underReview = combinedDocuments.filter(d => d.status === 'in_progress' || d.status === 'review').length;
    const approved = combinedDocuments.filter(d => d.status === 'approved').length;
    const needsRevision = combinedDocuments.filter(d => d.status === 'needs_revision').length;
    return { total, underReview, approved, needsRevision };
  }, [combinedDocuments]);

  function handleSubmitUpload(e) {
    e.preventDefault();
    if (!formData.name.trim()) return;

    setSubmitting(true);

    // Simulate upload delay
    setTimeout(() => {
      const newUpload = {
        id: `upload-${Date.now()}`,
        name: formData.name.trim(),
        type: formData.type,
        notes: formData.notes.trim(),
        uploadedAt: new Date().toISOString(),
        status: 'pending_review',
      };

      const updatedUploads = [...uploads, newUpload];
      localStorage.setItem(`${LS_UPLOADS_KEY}.${session.studentId}`, JSON.stringify(updatedUploads));
      setUploads(updatedUploads);

      setFormData({ name: '', type: 'personal_statement', notes: '' });
      setShowForm(false);
      setSubmitting(false);
    }, 500);
  }

  function handleRemoveUpload(uploadId) {
    const updatedUploads = uploads.filter(u => u.id !== uploadId);
    localStorage.setItem(`${LS_UPLOADS_KEY}.${session.studentId}`, JSON.stringify(updatedUploads));
    setUploads(updatedUploads);
  }

  function getStatusBadgeClass(status) {
    switch (status) {
      case 'approved':
        return { bg: 'var(--fw-eml)', color: 'var(--fw-em)', label: 'Approved' };
      case 'in_progress':
      case 'review':
        return { bg: 'var(--fw-eml)', color: 'var(--fw-em)', label: 'Under Review' };
      case 'needs_revision':
        return { bg: 'var(--fw-amberl)', color: 'var(--fw-amber)', label: 'Needs Revision' };
      case 'draft':
      case 'pending_review':
      default:
        return { bg: '#eef0f5', color: '#4a5c7a', label: 'Draft' };
    }
  }

  function formatDate(dateStr) {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  function getDocTypeLabel(type) {
    const dt = DOCUMENT_TYPES.find(t => t.value === type);
    return dt ? dt.label : 'Document';
  }

  return (
    <div className="fw-page">
      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <div className="fw-label">Application Materials</div>
        <h1 className="fw-title">Your Documents</h1>
        <p className="fw-subtitle">Upload, track, and manage all your application documents here. Your coach will review and provide feedback.</p>
      </div>

      {/* Stats Row */}
      <div className="fw-stat-row">
        <div className="fw-stat-card">
          <div className="fw-stat-label">Total Documents</div>
          <div className="fw-stat-value">{stats.total}</div>
        </div>
        <div className="fw-stat-card">
          <div className="fw-stat-label">Under Review</div>
          <div className="fw-stat-value" style={{ color: 'var(--fw-em)' }}>{stats.underReview}</div>
        </div>
        <div className="fw-stat-card">
          <div className="fw-stat-label">Approved</div>
          <div className="fw-stat-value" style={{ color: 'var(--fw-green)' }}>{stats.approved}</div>
        </div>
        <div className="fw-stat-card">
          <div className="fw-stat-label">Needs Revision</div>
          <div className="fw-stat-value" style={{ color: 'var(--fw-amber)' }}>{stats.needsRevision}</div>
        </div>
      </div>

      {/* Documents List */}
      {combinedDocuments.length > 0 && (
        <div className="fw-table-wrap" style={{ marginBottom: '2rem' }}>
          <table className="fw-table">
            <thead>
              <tr>
                <th>Document</th>
                <th>Type</th>
                <th>Status</th>
                <th>Last Updated</th>
              </tr>
            </thead>
            <tbody>
              {combinedDocuments.map(doc => {
                const badgeInfo = getStatusBadgeClass(doc.status);
                return (
                  <tr key={doc.id} className="data-row">
                    <td style={{ fontWeight: 500 }}>{doc.name}</td>
                    <td style={{ fontSize: '0.78rem', color: 'var(--fw-muted)' }}>
                      {getDocTypeLabel(doc.type)}
                    </td>
                    <td>
                      <span
                        className="fw-badge"
                        style={{
                          background: badgeInfo.bg,
                          color: badgeInfo.color,
                        }}
                      >
                        {badgeInfo.label}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.78rem', color: 'var(--fw-muted)' }}>
                      {formatDate(doc.lastUpdated)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {combinedDocuments.length === 0 && !showForm && (
        <div style={{
          background: '#fff',
          border: '1px solid var(--fw-bd)',
          borderRadius: '8px',
          padding: '2rem',
          textAlign: 'center',
          color: 'var(--fw-muted)',
          marginBottom: '2rem',
        }}>
          <div style={{ fontSize: '2.5rem', opacity: 0.3, marginBottom: '0.75rem' }}>📄</div>
          <p>No documents uploaded yet.</p>
          <p style={{ fontSize: '0.85rem', opacity: 0.7, margin: 0 }}>
            Start by uploading your personal statement or other application materials.
          </p>
        </div>
      )}

      {/* Upload Form Toggle */}
      {!showForm && (
        <button
          onClick={() => setShowForm(true)}
          className="fw-btn fw-btn-gold"
          style={{ marginBottom: '1rem' }}
        >
          <Upload size={16} />
          Add Document
        </button>
      )}

      {/* Upload Form */}
      {showForm && (
        <div className="fw-card" style={{ marginBottom: '2rem' }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1rem',
          }}>
            <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600 }}>
              Upload New Document
            </h3>
            <button
              onClick={() => setShowForm(false)}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--fw-hint)',
              }}
            >
              <X size={18} />
            </button>
          </div>

          <form onSubmit={handleSubmitUpload}>
            {/* Document Name */}
            <div className="fw-form-group" style={{ marginBottom: '1rem' }}>
              <label>Document Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Personal Statement - Draft 1"
                className="fw-input"
                required
              />
            </div>

            {/* Document Type */}
            <div className="fw-form-group" style={{ marginBottom: '1rem' }}>
              <label>Document Type</label>
              <select
                value={formData.type}
                onChange={e => setFormData({ ...formData, type: e.target.value })}
                className="fw-input"
              >
                {DOCUMENT_TYPES.map(dt => (
                  <option key={dt.value} value={dt.value}>
                    {dt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Notes */}
            <div className="fw-form-group" style={{ marginBottom: '1rem' }}>
              <label>Notes (Optional)</label>
              <textarea
                value={formData.notes}
                onChange={e => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Any context or notes for your coach..."
                className="fw-input"
                rows={3}
                style={{ resize: 'vertical' }}
              />
            </div>

            {/* Form Actions */}
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="fw-btn fw-btn-ghost"
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="fw-btn fw-btn-gold"
                disabled={submitting || !formData.name.trim()}
              >
                {submitting ? 'Uploading...' : 'Submit for Review'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Info Note */}
      <div className="fw-note">
        <strong>How it works:</strong> Upload your documents and we'll review them carefully. You can expect feedback within 2-3 business days. Check back here for updates on your submission status.
      </div>
    </div>
  );
}
