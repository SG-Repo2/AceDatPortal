import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAppCoachScope } from '../../hooks/useAppCoachScope';

// Preserve the current progress handoff until the write-heavy progress page is normalized.
const PROGRESS_PAGE_PATH = '/coach/farwa/progress';

export function AppCoachStudentsPage() {
  const {
    activeStudents,
    activeSessions,
    activeMeetingNotes,
    activePayments,
  } = useAppCoachScope();

  const FARWA_SPLIT = 0.6;

  // Per-student stats
  const studentStats = useMemo(() => {
    const map = {};
    activeStudents.forEach((student) => {
      // Total hours logged
      const hours = activeSessions
        .filter((session) => session.studentId === student.id)
        .reduce((sum, session) => sum + (session.hours || 0), 0);

      // Session count
      const sessionCount = activeMeetingNotes.filter((note) => note.studentId === student.id).length;

      // Last session date
      const lastSession = activeMeetingNotes
        .filter((note) => note.studentId === student.id && note.date)
        .sort((a, b) => new Date(b.date) - new Date(a.date))[0];

      // Student revenue + Farwa's 60%
      const studentRevenue = activePayments
        .filter((payment) => !payment.isTeamPayout && payment.studentId === student.id)
        .reduce((sum, payment) => sum + (parseFloat(payment.amount) || 0), 0);

      map[student.id] = {
        hours,
        sessionCount,
        lastSession: lastSession?.date || null,
        farwaEarnings: studentRevenue * FARWA_SPLIT,
      };
    });
    return map;
  }, [activeMeetingNotes, activePayments, activeSessions, activeStudents]);

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr + 'T12:00:00');
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } catch { return dateStr; }
  };

  return (
    <div className="fw-page">
      {/* Header */}
      <div className="fw-label">Roster</div>
      <h1 className="fw-title">My <em>Students</em></h1>
      <p className="fw-subtitle">Your assigned students with session and earnings data. You earn 60% of each student's payments.</p>

      {/* Table */}
      <div className="fw-table-wrap">
        <table className="fw-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Package</th>
              <th>Status</th>
              <th>Current Focus</th>
              <th style={{ textAlign: 'right' }}>Sessions</th>
              <th style={{ textAlign: 'right' }}>Hours</th>
              <th style={{ textAlign: 'right' }}>Your Earnings</th>
              <th>Last Session</th>
              <th>Portal</th>
            </tr>
          </thead>
          <tbody>
            {activeStudents.map((student) => {
              const s = studentStats[student.id] || {};
              return (
                <tr key={student.id} className="data-row">
                  <td>
                    <strong>{student.name}</strong>
                  </td>
                  <td>{student.program || 'N/A'}</td>
                  <td>
                    <span className="fw-badge fw-badge-active">Active</span>
                  </td>
                  <td>{student.phase || 'General Prep'}</td>
                  <td style={{ textAlign: 'right' }}>{s.sessionCount || 0}</td>
                  <td style={{ textAlign: 'right' }}>{(s.hours || 0).toFixed(1)}h</td>
                  <td style={{ textAlign: 'right' }} className="money">
                    ${(s.farwaEarnings || 0).toFixed(0)}
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>{formatDate(s.lastSession)}</td>
                  <td>
                    <Link to={PROGRESS_PAGE_PATH} className="fw-link">
                      Open →
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Empty state fallback */}
      {activeStudents.length === 0 && (
        <div className="fw-note fw-note-green">
          No students assigned yet. Check back when Thomas adds students to your roster.
        </div>
      )}
    </div>
  );
}
