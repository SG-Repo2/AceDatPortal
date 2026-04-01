import { useState, useEffect, useMemo, useCallback } from 'react';
import { usePortal } from '../../app/providers/PortalProvider';
import { Link } from 'react-router-dom';
import { Calendar, FileText, Target, Clock } from 'lucide-react';
import { PageShell } from '../../components/common/PageShell';

export function FarwaDashboardPage() {
  const { students, applications, personalStatements, meetingNotes, farwaStudentIds } = usePortal();

  const farwaStudents = useMemo(() => {
    return students.filter(s => farwaStudentIds.includes(s.id));
  }, [students, farwaStudentIds]);

  const stats = useMemo(() => {
    const totalApplications = applications.filter(app =>
      farwaStudentIds.includes(app.studentId)
    ).length;

    const statementsInProgress = personalStatements.filter(ps =>
      farwaStudentIds.includes(ps.studentId) && ps.status !== 'final'
    ).length;

    const now = new Date();
    const twoWeeksFromNow = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
    const upcomingDeadlines = applications.filter(app => {
      if (!farwaStudentIds.includes(app.studentId)) return false;
      const deadline = new Date(app.deadline);
      return deadline >= now && deadline <= twoWeeksFromNow;
    }).length;

    const thisWeekStart = new Date(now);
    thisWeekStart.setDate(thisWeekStart.getDate() - thisWeekStart.getDay());
    const thisWeekEnd = new Date(thisWeekStart);
    thisWeekEnd.setDate(thisWeekEnd.getDate() + 7);

    const meetingsThisWeek = meetingNotes.filter(note => {
      if (!farwaStudentIds.includes(note.studentId)) return false;
      const noteDate = new Date(note.date);
      return noteDate >= thisWeekStart && noteDate <= thisWeekEnd;
    }).length;

    return {
      totalApplications,
      statementsInProgress,
      upcomingDeadlines,
      meetingsThisWeek
    };
  }, [applications, personalStatements, meetingNotes, farwaStudentIds]);

  return (
    <PageShell
      variant="dashboard"
      eyebrow="Application Coaching"
      title="Farwa's Dashboard"
      subtitle="Post-DAT Application Coaching"
    >

      {/* Stats Grid */}
      <div className="stat-grid stat-grid-4">
        <Link to="/coach/farwa/applications" className="stat-card" style={{ textDecoration: 'none' }}>
          <div className="stat-card-label">Total Applications</div>
          <div className="stat-card-value" style={{ color: 'var(--gold)' }}>
            {stats.totalApplications}
          </div>
          {stats.totalApplications === 0 && (
            <div style={{ fontSize: '0.72rem', color: 'var(--text-lo)', marginTop: 4 }}>Add applications to get started</div>
          )}
        </Link>

        <Link to="/coach/farwa/personal-statements" className="stat-card" style={{ textDecoration: 'none' }}>
          <div className="stat-card-label">Statements In Progress</div>
          <div className="stat-card-value" style={{ color: 'var(--gold)' }}>
            {stats.statementsInProgress}
          </div>
          {stats.statementsInProgress === 0 && (
            <div style={{ fontSize: '0.72rem', color: 'var(--text-lo)', marginTop: 4 }}>No drafts in progress</div>
          )}
        </Link>

        <div className="stat-card">
          <div className="stat-card-label">Upcoming Deadlines (2 weeks)</div>
          <div className="stat-card-value" style={{ color: 'var(--gold)' }}>
            {stats.upcomingDeadlines}
          </div>
          {stats.upcomingDeadlines === 0 && (
            <div style={{ fontSize: '0.72rem', color: 'var(--text-lo)', marginTop: 4 }}>No upcoming deadlines</div>
          )}
        </div>

        <Link to="/coach/farwa/meeting-notes" className="stat-card" style={{ textDecoration: 'none' }}>
          <div className="stat-card-label">Meetings This Week</div>
          <div className="stat-card-value" style={{ color: 'var(--gold)' }}>
            {stats.meetingsThisWeek}
          </div>
          {stats.meetingsThisWeek === 0 && (
            <div style={{ fontSize: '0.72rem', color: 'var(--text-lo)', marginTop: 4 }}>Log a meeting to track progress</div>
          )}
        </Link>
      </div>

      {/* Quick Links */}
      <div style={{ marginTop: '2rem' }}>
        <h2 className="section-header-title" style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>
          Quick Links
        </h2>
        <div className="dashboard-grid">
          <Link to="/coach/farwa/students" className="btn btn-gold">
            Manage Students
          </Link>
          <Link to="/coach/farwa/applications" className="btn btn-gold">
            Track Applications
          </Link>
          <Link to="/coach/farwa/personal-statements" className="btn btn-gold">
            Personal Statements
          </Link>
          <Link to="/coach/farwa/meeting-notes" className="btn btn-gold">
            Meeting Notes
          </Link>
          <Link to="/coach/farwa/school-lists" className="btn btn-gold">
            School Lists
          </Link>
          <Link to="/coach/farwa/milestones" className="btn btn-gold">
            Milestones
          </Link>
        </div>
      </div>

      {/* Student Cards */}
      <div style={{ marginTop: '3rem' }}>
        <h2 className="section-header-title" style={{ fontSize: '1.2rem', marginBottom: '1.5rem' }}>
          Students Overview
        </h2>
        <div className="dashboard-grid">
          {farwaStudents.map(student => {
            const studentApps = applications.filter(a => a.studentId === student.id);
            const studentStatements = personalStatements.filter(ps => ps.studentId === student.id);
            const statementStatus = studentStatements.length > 0
              ? studentStatements[studentStatements.length - 1].status
              : 'not-started';

            const nextDeadline = studentApps
              .filter(a => a.status !== 'accepted' && a.status !== 'rejected')
              .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))[0];

            const nextMeeting = meetingNotes
              .filter(n => n.studentId === student.id)
              .sort((a, b) => new Date(b.date) - new Date(a.date))[0];

            return (
              <div key={student.id} className="panel" style={{ padding: '1.5rem' }}>
                <div className="panel-title" style={{ marginBottom: '1rem' }}>
                  {student.name}
                </div>

                <div style={{ marginBottom: '0.75rem', fontSize: '0.9rem' }}>
                  <div style={{ color: 'var(--text-lo)', marginBottom: '0.25rem' }}>
                    Applications: <span style={{ color: 'var(--text-hi)' }}>{studentApps.length}</span>
                  </div>
                </div>

                <div style={{ marginBottom: '0.75rem', fontSize: '0.9rem' }}>
                  <div style={{ color: 'var(--text-lo)', marginBottom: '0.25rem' }}>
                    Statement Status: <span className="tag" style={{ marginLeft: '0.5rem' }}>{statementStatus}</span>
                  </div>
                </div>

                {nextDeadline && (
                  <div style={{ marginBottom: '0.75rem', fontSize: '0.9rem' }}>
                    <div style={{ color: 'var(--text-lo)' }}>
                      Next Deadline: <span style={{ color: 'var(--text-hi)' }}>
                        {new Date(nextDeadline.deadline).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                )}

                {nextMeeting && (
                  <div style={{ fontSize: '0.9rem' }}>
                    <div style={{ color: 'var(--text-lo)' }}>
                      Last Meeting: <span style={{ color: 'var(--text-hi)' }}>
                        {new Date(nextMeeting.date).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                )}

                <Link
                  to={`/coach/farwa/applications?student=${student.id}`}
                  className="btn btn-subtle"
                  style={{ marginTop: '1rem', display: 'block', textAlign: 'center' }}
                >
                  View Details
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </PageShell>
  );
}
