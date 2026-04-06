import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { usePortal } from '../../app/providers/PortalProvider';

export function SarahStudentsPage() {
  const {
    students,
    sarahStudentIds,
  } = usePortal();

  // Filter to only Farwa's students
  const sarahStudents = useMemo(() => {
    return students.filter(s => sarahStudentIds.includes(s.id));
  }, [students, sarahStudentIds]);

  return (
    <div className="fw-page">
      {/* Header */}
      <div className="fw-label">Section 01</div>
      <h1 className="fw-title">My <em>Students</em></h1>
      <p className="fw-subtitle">Students shared with you by Thomas for application coaching support.</p>

      {/* Table */}
      <div className="fw-table-wrap">
        <table className="fw-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Package</th>
              <th>Status</th>
              <th>Current Focus</th>
              <th>Portal</th>
            </tr>
          </thead>
          <tbody>
            {sarahStudents.map(student => (
              <tr key={student.id} className="data-row">
                <td>
                  <strong>{student.name}</strong>
                </td>
                <td>{student.program || 'N/A'}</td>
                <td>
                  <span className="fw-badge fw-badge-active">Active</span>
                </td>
                <td>{student.phase || 'General Prep'}</td>
                <td>
                  <Link to="/coach/sarah/progress" className="fw-link">
                    Open →
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Empty state fallback */}
      {sarahStudents.length === 0 && (
        <div className="fw-note fw-note-green">
          No students assigned yet. Check back when Thomas adds students to your roster.
        </div>
      )}
    </div>
  );
}
