import { useMemo, useCallback } from 'react';
import { usePortal } from '../../app/providers/PortalProvider';

const DOC_TYPES = [
  { key: 'ps', label: 'Personal Statement' },
  { key: 'resume', label: 'Resume' },
  { key: 'supps', label: 'Supplemental Essays' },
  { key: 'activities', label: 'Activity Descriptions' }
];

const STATUS_CYCLE = ['todo', 'progress', 'done'];
const STATUS_LABELS = {
  todo: 'Not started',
  progress: 'In progress / Revisions',
  done: 'Finalized'
};

export function SarahDocsPage() {
  const { students, sarahStudentIds, documentStatus, saveDocumentStatus, updateDocumentStatus } = usePortal();

  // Get farwa students
  const sarahStudents = useMemo(() => {
    return students.filter(s => sarahStudentIds.includes(s.id));
  }, [students, sarahStudentIds]);

  // Get status for a document
  const getDocStatus = useCallback((studentId, docKey) => {
    const record = documentStatus.find(d => d.studentId === studentId);
    if (record && record[docKey]) {
      return record[docKey];
    }
    return 'todo'; // default
  }, [documentStatus]);

  // Handle status badge click - cycle through statuses
  const handleStatusClick = useCallback((studentId, docKey) => {
    const record = documentStatus.find(d => d.studentId === studentId);
    const currentStatus = getDocStatus(studentId, docKey);
    const currentIdx = STATUS_CYCLE.indexOf(currentStatus);
    const nextIdx = (currentIdx + 1) % STATUS_CYCLE.length;
    const nextStatus = STATUS_CYCLE[nextIdx];

    if (!record) {
      // Create new record if it doesn't exist
      saveDocumentStatus({
        studentId,
        ps: docKey === 'ps' ? nextStatus : 'todo',
        resume: docKey === 'resume' ? nextStatus : 'todo',
        supps: docKey === 'supps' ? nextStatus : 'todo',
        activities: docKey === 'activities' ? nextStatus : 'todo'
      });
    } else {
      // Update existing record
      updateDocumentStatus(record._id, { [docKey]: nextStatus });
    }
  }, [documentStatus, getDocStatus, saveDocumentStatus, updateDocumentStatus]);

  const getStatusClassName = (status) => {
    if (status === 'done') return 'fw-ds-done';
    if (status === 'progress') return 'fw-ds-progress';
    return 'fw-ds-todo';
  };

  return (
    <div className="fw-page">
      <div className="fw-label">Section 03</div>
      <h1 className="fw-title">Document <em>Status</em></h1>
      <p className="fw-subtitle">
        Track what's drafted, revised, and finalized. Update after every session.
      </p>

      <div className="fw-doc-grid">
        {sarahStudents.map(student => (
          <div key={student.id} className="fw-doc-card">
            <div className="fw-doc-name">{student.name}</div>
            <div className="fw-doc-items">
              {DOC_TYPES.map(doc => {
                const status = getDocStatus(student.id, doc.key);
                return (
                  <div key={doc.key} className="fw-doc-item">
                    <span className="fw-doc-item-label">{doc.label}</span>
                    <button
                      onClick={() => handleStatusClick(student.id, doc.key)}
                      className={`fw-doc-status ${getStatusClassName(status)}`}
                      type="button"
                      title={`Click to cycle: ${doc.label}`}
                    >
                      {STATUS_LABELS[status]}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
