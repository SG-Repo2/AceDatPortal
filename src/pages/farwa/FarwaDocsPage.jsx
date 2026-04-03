import { useState, useMemo, useCallback } from 'react';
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

const LS_KEY = 'acethedat_farwa_docs';

export function FarwaDocsPage() {
  const { students, farwaStudentIds } = usePortal();
  const [docStatuses, setDocStatuses] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(LS_KEY)) || {};
    } catch {
      return {};
    }
  });

  // Get farwa students
  const farwaStudents = useMemo(() => {
    return students.filter(s => farwaStudentIds.includes(s.id));
  }, [students, farwaStudentIds]);

  // Get status for a document
  const getDocStatus = useCallback((studentId, docKey) => {
    const studentDocs = docStatuses[studentId];
    if (studentDocs && studentDocs[docKey]) {
      return studentDocs[docKey];
    }
    return 'todo'; // default
  }, [docStatuses]);

  // Handle status badge click - cycle through statuses
  const handleStatusClick = useCallback((studentId, docKey) => {
    setDocStatuses(prev => {
      const updated = { ...prev };
      if (!updated[studentId]) {
        updated[studentId] = {};
      }

      const currentStatus = getDocStatus(studentId, docKey);
      const currentIdx = STATUS_CYCLE.indexOf(currentStatus);
      const nextIdx = (currentIdx + 1) % STATUS_CYCLE.length;
      updated[studentId][docKey] = STATUS_CYCLE[nextIdx];

      localStorage.setItem(LS_KEY, JSON.stringify(updated));
      return updated;
    });
  }, [getDocStatus]);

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
        {farwaStudents.map(student => (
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
