import { useState, useMemo } from 'react';
import { usePortal } from '../../app/providers/PortalProvider';
import { Link } from 'react-router-dom';
import { ExternalLink, Calendar, FileText } from 'lucide-react';

export function FarwaStudentsPage() {
  const { students, applications, personalStatements, meetingNotes, farwaStudentIds } = usePortal();

  const farwaStudents = useMemo(() => {
    return students.filter(s => farwaStudentIds.includes(s.id));
  }, [students, farwaStudentIds]);

  const studentData = useMemo(() => {
    return farwaStudents.map(student => {
      const appCount = applications.filter(a => a.studentId === student.id).length;
      const statements = personalStatements.filter(ps => ps.studentId === student.id);
      const statementStatus = statements.length > 0
        ? statements[statements.length - 1].status
        : 'not-started';

      const meetings = meetingNotes.filter(n => n.studentId === student.id);
      const nextMeeting = meetings.length > 0
        ? meetings.sort((a, b) => new Date(b.date) - new Date(a.date))[0]
        : null;

      return {
        ...student,
        appCount,
        statementStatus,
        nextMeeting
      };
    });
  }, [farwaStudents, applications, personalStatements, meetingNotes]);

  const getStatementStatusColor = (status) => {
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
        <h1 className="section-header-title">Farwa's Students</h1>
        <p className="section-header-sub">Post-DAT Application Coaching</p>
      </div>

      {studentData.length === 0 ? (
        <div className="panel" style={{ padding: '2rem', textAlign: 'center' }}>
          <p style={{ color: 'var(--text-muted)' }}>No students assigned yet</p>
        </div>
      ) : (
        <div className="resp-grid-2col">
          {studentData.map(student => (
            <div key={student.id} className="panel">
              <div className="panel-header">
                <div className="panel-title">{student.name}</div>
              </div>

              <div style={{ padding: '1.5rem', fontSize: '0.95rem' }}>
                <div style={{ marginBottom: '1rem', paddingBottom: '1rem', borderBottom: `1px solid var(--border)` }}>
                  <div style={{ color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Applications</div>
                  <div style={{ color: 'var(--text-hi)', fontSize: '1.4rem', fontWeight: '600' }}>
                    {student.appCount}
                  </div>
                </div>

                <div style={{ marginBottom: '1rem', paddingBottom: '1rem', borderBottom: `1px solid var(--border)` }}>
                  <div style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Personal Statement</div>
                  <div>
                    <span className="tag" style={{
                      backgroundColor: `${getStatementStatusColor(student.statementStatus)}33`,
                      color: getStatementStatusColor(student.statementStatus)
                    }}>
                      {student.statementStatus}
                    </span>
                  </div>
                </div>

                {student.nextMeeting ? (
                  <div style={{ marginBottom: '1rem' }}>
                    <div style={{ color: 'var(--text-muted)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Calendar size={16} />
                      Last Meeting
                    </div>
                    <div style={{ color: 'var(--text-hi)' }}>
                      {new Date(student.nextMeeting.date).toLocaleDateString()}
                    </div>
                  </div>
                ) : (
                  <div style={{ marginBottom: '1rem' }}>
                    <div style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Calendar size={16} />
                      No meetings yet
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '1.5rem' }}>
                  <Link
                    to={`/coach/farwa/applications?student=${student.id}`}
                    className="btn btn-subtle"
                    style={{ flex: 1, minWidth: '120px' }}
                  >
                    Applications
                  </Link>
                  <Link
                    to={`/coach/farwa/personal-statements?student=${student.id}`}
                    className="btn btn-subtle"
                    style={{ flex: 1, minWidth: '120px' }}
                  >
                    Statements
                  </Link>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
                  <Link
                    to={`/coach/farwa/meeting-notes?student=${student.id}`}
                    className="btn btn-subtle"
                    style={{ flex: 1, minWidth: '120px' }}
                  >
                    Meetings
                  </Link>
                  <Link
                    to={`/coach/farwa/school-lists?student=${student.id}`}
                    className="btn btn-subtle"
                    style={{ flex: 1, minWidth: '120px' }}
                  >
                    Schools
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
