import { useMemo } from 'react';
import { usePortal } from '../../app/providers/PortalProvider';

export function FarwaDashboardPage() {
  const {
    students,
    farwaStudentIds,
    sessions,
    meetingNotes,
    payments,
  } = usePortal();

  // Filter to only Farwa's students
  const farwaStudents = useMemo(() => {
    return students.filter(s => farwaStudentIds.includes(s.id));
  }, [students, farwaStudentIds]);

  // Compute dashboard stats
  const stats = useMemo(() => {
    const activeStudentCount = farwaStudents.length;

    // Sessions logged (count meeting notes for Farwa students)
    const sessionsLogged = meetingNotes.filter(note =>
      farwaStudentIds.includes(note.studentId)
    ).length;

    // Total hours from sessions for Farwa students
    const totalHours = sessions
      .filter(session => farwaStudentIds.includes(session.studentId))
      .reduce((sum, session) => sum + (session.hours || 0), 0);

    // Payments in (sum of team payouts from Thomas to Farwa)
    const paymentsIn = payments
      .filter(payment => payment.isTeamPayout && payment.coachName === 'Farwa')
      .reduce((sum, payment) => sum + (payment.amount || 0), 0);

    return {
      activeStudentCount,
      sessionsLogged,
      totalHours: totalHours.toFixed(1),
      paymentsIn,
    };
  }, [farwaStudents, farwaStudentIds, sessions, meetingNotes, payments]);

  return (
    <div className="fw-page">
      {/* Header */}
      <div className="fw-label">Ace The DAT · Coach Portal</div>
      <h1 className="fw-title">Welcome back, <em>Farwa.</em></h1>
      <p className="fw-subtitle">Your application and admissions hub for post-DAT coaching.</p>

      {/* Stats Grid */}
      <div className="fw-stat-row">
        <div className="fw-stat-card">
          <div className="fw-stat-label">Active Students</div>
          <div className="fw-stat-value">{stats.activeStudentCount}</div>
          <div className="fw-stat-sub">students in program</div>
        </div>

        <div className="fw-stat-card">
          <div className="fw-stat-label">Sessions Logged</div>
          <div className="fw-stat-value">{stats.sessionsLogged}</div>
          <div className="fw-stat-sub">meeting notes tracked</div>
        </div>

        <div className="fw-stat-card">
          <div className="fw-stat-label">Total Hours</div>
          <div className="fw-stat-value">{stats.totalHours}</div>
          <div className="fw-stat-sub">coaching sessions</div>
        </div>

        <div className="fw-stat-card">
          <div className="fw-stat-label">Payments In</div>
          <div className="fw-stat-value">${(stats.paymentsIn).toFixed(2)}</div>
          <div className="fw-stat-sub">from Thomas</div>
        </div>
      </div>

      {/* Note callout */}
      <div className="fw-note">
        <strong>Scope:</strong> This dashboard shows data only for students assigned to you. Filter views by "Active" status to focus on current students. All time tracking and payments are synced from Airtable.
      </div>
    </div>
  );
}
