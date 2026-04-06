import { useState, useMemo } from 'react';
import { usePortal } from '../../app/providers/PortalProvider';

export function SarahTimelinePage() {
  const {
    students,
    schoolLists,
    milestones,
  } = usePortal();

  const [studentFilter, setStudentFilter] = useState('all');

  // Get Farwa's student IDs
  const sarahStudentIds = useMemo(() => {
    return new Set(
      (Array.isArray(students) ? students : [])
        .filter((s) => s.coach === 'Farwa')
        .map((s) => s.id),
    );
  }, [students]);

  // Collect all timeline events
  const timelineEvents = useMemo(() => {
    const events = [];
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    // School list deadlines
    (Array.isArray(schoolLists) ? schoolLists : []).forEach((sl) => {
      if (!sarahStudentIds.has(sl.studentId) || !sl.deadline) return;
      const student = students.find((s) => s.id === sl.studentId);
      events.push({
        date: new Date(sl.deadline),
        studentId: sl.studentId,
        studentName: student?.name || 'Unknown',
        type: 'Deadline',
        description: `Application deadline: ${sl.schoolName}`,
        sort: new Date(sl.deadline).getTime(),
      });
    });

    // Milestone target dates
    (Array.isArray(milestones) ? milestones : []).forEach((m) => {
      if (!sarahStudentIds.has(m.studentId) || !m.targetDate) return;
      const student = students.find((s) => s.id === m.studentId);
      events.push({
        date: new Date(m.targetDate),
        studentId: m.studentId,
        studentName: student?.name || 'Unknown',
        type: 'Milestone',
        description: m.title,
        sort: new Date(m.targetDate).getTime(),
      });
    });

    // Next payment dates
    (Array.isArray(students) ? students : []).forEach((student) => {
      if (!sarahStudentIds.has(student.id) || !student.nextPaymentDate) return;
      events.push({
        date: new Date(student.nextPaymentDate),
        studentId: student.id,
        studentName: student.name,
        type: 'Payment',
        description: `Payment due: $${(student.remainingBalance || 0).toFixed(2)}`,
        sort: new Date(student.nextPaymentDate).getTime(),
      });
    });

    // Sort by date ascending, filter out past dates
    return events
      .filter((e) => e.date >= now)
      .sort((a, b) => a.sort - b.sort);
  }, [schoolLists, milestones, students, sarahStudentIds]);

  // Filter events by student
  const filteredEvents = useMemo(() => {
    if (studentFilter === 'all') return timelineEvents;
    return timelineEvents.filter((e) => e.studentId === studentFilter);
  }, [timelineEvents, studentFilter]);

  // Calculate stats
  const stats = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    const in7Days = new Date(now);
    in7Days.setDate(in7Days.getDate() + 7);

    const in30Days = new Date(now);
    in30Days.setDate(in30Days.getDate() + 30);

    const overdue = filteredEvents.filter((e) => e.date < now).length;
    const thisWeek = filteredEvents.filter(
      (e) => e.date >= now && e.date < in7Days,
    ).length;
    const thisMonth = filteredEvents.filter(
      (e) => e.date >= now && e.date < in30Days,
    ).length;

    return {
      overdue,
      thisWeek,
      thisMonth,
      total: filteredEvents.length,
    };
  }, [filteredEvents]);

  // Group events by week
  const groupedByWeek = useMemo(() => {
    const groups = {};
    filteredEvents.forEach((event) => {
      const weekStart = new Date(event.date);
      weekStart.setDate(event.date.getDate() - event.date.getDay());
      const weekKey = weekStart.toISOString().split('T')[0];

      if (!groups[weekKey]) {
        groups[weekKey] = {
          weekStart,
          events: [],
        };
      }
      groups[weekKey].events.push(event);
    });

    return Object.entries(groups)
      .sort(([aKey], [bKey]) => new Date(aKey) - new Date(bKey))
      .map(([, group]) => group);
  }, [filteredEvents]);

  const getColorClass = (eventDate) => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    if (eventDate < now) return 'fw-red';
    const daysUntil = Math.floor((eventDate - now) / (1000 * 60 * 60 * 24));
    if (daysUntil < 7) return 'fw-amber';
    if (daysUntil < 30) return 'fw-em';
    return 'fw-muted';
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      weekday: 'short',
    });
  };

  const formatWeekLabel = (weekStart) => {
    const end = new Date(weekStart);
    end.setDate(end.getDate() + 6);
    return `${weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
  };

  const sarahStudents = Array.isArray(students)
    ? students.filter((s) => s.coach === 'Farwa')
    : [];

  return (
    <div className="fw-page">
      <div className="fw-label">Timeline</div>
      <h1 className="fw-title">
        Timeline & <em>Deadlines</em>
      </h1>
      <p className="fw-subtitle">
        Track every deadline across all students. Never miss a submission date.
      </p>

      {/* Stats row */}
      <div className="fw-stat-row">
        <div className="fw-stat-card">
          <div className="fw-stat-label">Overdue</div>
          <div className="fw-stat-value" style={{ color: 'var(--fw-red)' }}>
            {stats.overdue}
          </div>
        </div>
        <div className="fw-stat-card">
          <div className="fw-stat-label">This Week</div>
          <div className="fw-stat-value" style={{ color: 'var(--fw-amber)' }}>
            {stats.thisWeek}
          </div>
        </div>
        <div className="fw-stat-card">
          <div className="fw-stat-label">This Month</div>
          <div className="fw-stat-value">{stats.thisMonth}</div>
        </div>
        <div className="fw-stat-card">
          <div className="fw-stat-label">Total Upcoming</div>
          <div className="fw-stat-value">{stats.total}</div>
        </div>
      </div>

      <div className="fw-hr" />

      {/* Student filter */}
      <div className="fw-flex-between" style={{ marginBottom: '1.5rem' }}>
        <label style={{ fontSize: '0.8rem', fontWeight: '500' }}>Filter by Student</label>
        <select
          className="fw-input"
          value={studentFilter}
          onChange={(e) => setStudentFilter(e.target.value)}
          style={{ width: '200px' }}
        >
          <option value="all">All Students ({sarahStudents.length})</option>
          {sarahStudents.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {/* Timeline */}
      {filteredEvents.length === 0 ? (
        <div className="fw-note">
          <strong>No upcoming events.</strong> All deadlines are in the past or there are no scheduled items.
        </div>
      ) : (
        <div>
          {groupedByWeek.map((group, weekIndex) => (
            <div key={weekIndex} style={{ marginBottom: '2rem' }}>
              <div
                style={{
                  fontSize: '0.75rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  color: 'var(--fw-gold)',
                  marginBottom: '0.75rem',
                  fontWeight: '600',
                }}
              >
                Week of {formatWeekLabel(group.weekStart)}
              </div>

              <div className="fw-table-wrap">
                <table className="fw-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Student</th>
                      <th>Type</th>
                      <th>Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.events.map((event, idx) => (
                      <tr key={idx} className="data-row">
                        <td style={{ fontWeight: '500', color: getColorClass(event.date) }}>
                          {formatDate(event.date)}
                        </td>
                        <td>{event.studentName}</td>
                        <td>
                          <span
                            className="fw-badge"
                            style={{
                              background:
                                event.type === 'Deadline'
                                  ? 'var(--fw-redl)'
                                  : event.type === 'Milestone'
                                    ? 'var(--fw-eml)'
                                    : 'var(--fw-amberl)',
                              color:
                                event.type === 'Deadline'
                                  ? 'var(--fw-red)'
                                  : event.type === 'Milestone'
                                    ? 'var(--fw-em)'
                                    : 'var(--fw-amber)',
                            }}
                          >
                            {event.type}
                          </span>
                        </td>
                        <td style={{ color: 'var(--fw-muted)', fontSize: '0.8rem' }}>
                          {event.description}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
