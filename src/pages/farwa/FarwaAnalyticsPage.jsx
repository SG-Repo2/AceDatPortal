import { useState, useMemo } from 'react';
import { usePortal } from '../../app/providers/PortalProvider';

export function FarwaAnalyticsPage() {
  const {
    students,
    farwaStudentIds,
    sessions,
    meetingNotes,
    teamPayments,
    milestones,
    schoolLists,
    documentStatus,
  } = usePortal();

  // Filter to Farwa's students
  const farwaStudents = useMemo(
    () => students.filter(s => farwaStudentIds.includes(s.id)),
    [students, farwaStudentIds],
  );

  // Compute key metrics
  const metrics = useMemo(() => {
    const activeStudents = farwaStudents.length;

    // Sessions this month
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const sessionsThisMonth = meetingNotes.filter(note => {
      if (!farwaStudentIds.includes(note.studentId)) return false;
      const noteDate = new Date(note.date);
      return noteDate.getMonth() === currentMonth && noteDate.getFullYear() === currentYear;
    }).length;

    // Hours this month
    const hoursThisMonth = sessions
      .filter(session => {
        if (!farwaStudentIds.includes(session.studentId)) return false;
        const sessionDate = new Date(session.date || session.sessionDate || '');
        return sessionDate.getMonth() === currentMonth && sessionDate.getFullYear() === currentYear;
      })
      .reduce((sum, session) => sum + (session.hours || 0), 0);

    // Revenue this month
    const revenueThisMonth = teamPayments
      .filter(payment => {
        if (!(payment.payee || '').toLowerCase().includes('farwa')) return false;
        const paymentDate = new Date(payment.date);
        return paymentDate.getMonth() === currentMonth && paymentDate.getFullYear() === currentYear;
      })
      .reduce((sum, payment) => sum + (parseFloat(payment.amount) || 0), 0);

    return {
      activeStudents,
      sessionsThisMonth,
      hoursThisMonth: hoursThisMonth.toFixed(1),
      revenueThisMonth: revenueThisMonth.toFixed(2),
    };
  }, [farwaStudents, farwaStudentIds, sessions, meetingNotes, teamPayments]);

  // Build student progress matrix
  const progressMatrix = useMemo(() => {
    return farwaStudents.map(student => {
      const studentMilestones = milestones.filter(m => m.studentId === student.id);
      const milestonesDone = studentMilestones.filter(m => m.status === 'completed').length;
      const milestonesPercent = studentMilestones.length > 0
        ? Math.round((milestonesDone / studentMilestones.length) * 100)
        : 0;

      // Document status: PS, Resume, Supplements, Activities
      const docStatus = documentStatus.filter(d => d.studentId === student.id);
      const docMap = {};
      docStatus.forEach(d => {
        if (d.documentType === 'Personal Statement') docMap.ps = d.status;
        if (d.documentType === 'Resume') docMap.resume = d.status;
        if (d.documentType === 'Supplements') docMap.supps = d.status;
        if (d.documentType === 'Activities') docMap.activities = d.status;
      });

      // Cycle stage (highest reached)
      const studentSchools = schoolLists.filter(s => s.studentId === student.id);
      let cycleStage = 'Not Started';
      if (studentSchools.some(s => s.appSubmitted)) cycleStage = 'Submitted';
      else if (studentSchools.some(s => s.appCompleted)) cycleStage = 'Completed';
      else if (studentSchools.length > 0) cycleStage = 'In Progress';

      // Last session
      const lastNote = meetingNotes
        .filter(n => n.studentId === student.id)
        .sort((a, b) => new Date(b.date) - new Date(a.date))[0];
      const lastSessionDate = lastNote ? new Date(lastNote.date) : null;

      // Days since last session
      const daysSinceLast = lastSessionDate
        ? Math.floor((new Date() - lastSessionDate) / (1000 * 60 * 60 * 24))
        : null;

      // Status logic
      let status = 'On Track';
      if (daysSinceLast !== null && daysSinceLast >= 14 && milestonesPercent < 30) {
        status = 'At Risk';
      } else if (daysSinceLast !== null && daysSinceLast >= 7 || milestonesPercent < 50) {
        status = 'Needs Attention';
      }

      return {
        id: student.id,
        name: student.name,
        milestonesDone,
        milestonesTotal: studentMilestones.length,
        milestonesPercent,
        docMap,
        cycleStage,
        schoolCount: studentSchools.length,
        lastSessionDate,
        daysSinceLast,
        status,
      };
    });
  }, [farwaStudents, milestones, documentStatus, schoolLists, meetingNotes]);

  // Session type breakdown
  const sessionBreakdown = useMemo(() => {
    const breakdown = {
      'Ace Writing': 0,
      'DAT Support': 0,
      'Strategy Call': 0,
      'Other': 0,
    };

    meetingNotes
      .filter(n => farwaStudentIds.includes(n.studentId))
      .forEach(n => {
        const type = n.sessionType || 'Other';
        if (breakdown.hasOwnProperty(type)) {
          breakdown[type]++;
        }
      });

    return breakdown;
  }, [meetingNotes, farwaStudentIds]);

  const totalSessions = Object.values(sessionBreakdown).reduce((a, b) => a + b, 0);

  // Upcoming priorities (sorted by urgency)
  const upcomingPriorities = useMemo(() => {
    return progressMatrix
      .filter(p => p.status !== 'On Track')
      .sort((a, b) => {
        const statusOrder = { 'At Risk': 0, 'Needs Attention': 1 };
        if (statusOrder[a.status] !== statusOrder[b.status]) {
          return statusOrder[a.status] - statusOrder[b.status];
        }
        return (a.daysSinceLast || 0) - (b.daysSinceLast || 0);
      })
      .slice(0, 5);
  }, [progressMatrix]);

  const formatDate = (date) => {
    if (!date) return '—';
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getDocStatusIcon = (status) => {
    if (status === 'completed') return '🟢';
    if (status === 'in_progress') return '🟡';
    return '⚪';
  };

  const getStatusColor = (status) => {
    if (status === 'At Risk') return 'fw-badge-danger';
    if (status === 'Needs Attention') return 'fw-badge-warning';
    return 'fw-badge-success';
  };

  return (
    <div className="fw-page">
      {/* Header */}
      <div className="fw-label">Analytics Dashboard</div>
      <h1 className="fw-title">Analytics & <em>Reports</em></h1>
      <p className="fw-subtitle">A comprehensive view of your coaching practice and student outcomes.</p>

      {/* Key Metrics */}
      <div className="fw-stat-row">
        <div className="fw-stat-card">
          <div className="fw-stat-label">Active Students</div>
          <div className="fw-stat-value">{metrics.activeStudents}</div>
          <div className="fw-stat-sub">in your roster</div>
        </div>

        <div className="fw-stat-card">
          <div className="fw-stat-label">Sessions This Month</div>
          <div className="fw-stat-value">{metrics.sessionsThisMonth}</div>
          <div className="fw-stat-sub">meeting notes logged</div>
        </div>

        <div className="fw-stat-card">
          <div className="fw-stat-label">Total Hours This Month</div>
          <div className="fw-stat-value">{metrics.hoursThisMonth}</div>
          <div className="fw-stat-sub">coaching hours</div>
        </div>

        <div className="fw-stat-card">
          <div className="fw-stat-label">Revenue This Month</div>
          <div className="fw-stat-value">${metrics.revenueThisMonth}</div>
          <div className="fw-stat-sub">from payouts</div>
        </div>
      </div>

      {/* Student Progress Matrix */}
      <div style={{ marginTop: '2rem' }}>
        <h2 className="fw-subtitle" style={{ marginBottom: '1rem' }}>Student Progress Matrix</h2>
        <div className="fw-table-wrapper">
          <table className="fw-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Milestones</th>
                <th>Documents</th>
                <th>Cycle Stage</th>
                <th>Schools</th>
                <th>Last Session</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {progressMatrix.map(row => (
                <tr key={row.id}>
                  <td className="fw-table-name">{row.name}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
                      <span>{row.milestonesDone}/{row.milestonesTotal}</span>
                      <div className="fw-progress-bar" style={{ width: '80px', height: '4px' }}>
                        <div className="fw-progress-fill" style={{ width: `${row.milestonesPercent}%` }} />
                      </div>
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.3rem' }}>
                      {getDocStatusIcon(row.docMap.ps)} {getDocStatusIcon(row.docMap.resume)} {getDocStatusIcon(row.docMap.supps)} {getDocStatusIcon(row.docMap.activities)}
                    </div>
                  </td>
                  <td><span className="fw-badge fw-badge-info">{row.cycleStage}</span></td>
                  <td className="fw-table-center">{row.schoolCount}</td>
                  <td className="fw-table-center">{formatDate(row.lastSessionDate)}</td>
                  <td><span className={`fw-badge ${getStatusColor(row.status)}`}>{row.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Session Breakdown */}
      <div style={{ marginTop: '2rem' }}>
        <h2 className="fw-subtitle" style={{ marginBottom: '1rem' }}>Session Type Distribution</h2>
        <div className="fw-card">
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end', height: '60px' }}>
            {Object.entries(sessionBreakdown).map(([type, count]) => {
              const percent = totalSessions > 0 ? (count / totalSessions) * 100 : 0;
              const colors = {
                'Ace Writing': '#E8A700',
                'DAT Support': '#5B8DEE',
                'Strategy Call': '#00C49F',
                'Other': '#8884d8',
              };
              return (
                <div
                  key={type}
                  style={{
                    flex: 1,
                    backgroundColor: colors[type],
                    borderRadius: '4px 4px 0 0',
                    position: 'relative',
                    minHeight: `${Math.max(percent, 10)}%`,
                  }}
                  title={`${type}: ${count}`}
                />
              );
            })}
          </div>
          <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem', fontSize: '0.85rem' }}>
            {Object.entries(sessionBreakdown).map(([type, count]) => (
              <div key={type} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <span style={{ width: '12px', height: '12px', backgroundColor: { 'Ace Writing': '#E8A700', 'DAT Support': '#5B8DEE', 'Strategy Call': '#00C49F', 'Other': '#8884d8' }[type], borderRadius: '2px' }} />
                <span>{type}: {count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Upcoming Priorities */}
      <div style={{ marginTop: '2rem' }}>
        <h2 className="fw-subtitle" style={{ marginBottom: '1rem' }}>Upcoming Priorities</h2>
        {upcomingPriorities.length > 0 ? (
          <div className="fw-card">
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {upcomingPriorities.map((priority, idx) => (
                <li
                  key={priority.id}
                  style={{
                    padding: '0.8rem',
                    borderBottom: idx < upcomingPriorities.length - 1 ? '1px solid var(--fw-border)' : 'none',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 500, marginBottom: '0.2rem' }}>{priority.name}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--fw-hint)' }}>
                      {priority.daysSinceLast !== null ? `No session for ${priority.daysSinceLast} days` : 'No session data'}
                      {' • '}
                      {priority.milestonesPercent}% milestones done
                    </div>
                  </div>
                  <span className={`fw-badge ${getStatusColor(priority.status)}`}>{priority.status}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="fw-note">
            <strong>All set!</strong> No students need immediate attention. Keep monitoring for upcoming deadlines and milestones.
          </div>
        )}
      </div>
    </div>
  );
}
