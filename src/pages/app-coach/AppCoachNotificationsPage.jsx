import { useState, useMemo } from 'react';
import { useAppCoachScope } from '../../hooks/useAppCoachScope';

export function AppCoachNotificationsPage() {
  const {
    activeStudents,
    activeStudentMap,
    activeSchoolLists,
    activeMilestones,
    activeMeetingNotes,
    activeDocumentStatus,
    activePayments,
    activeCoachFlags,
  } = useAppCoachScope();

  const [filterType, setFilterType] = useState('All');

  // Generate notifications from all data sources
  const notifications = useMemo(() => {
    const notifs = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // a) DEADLINE ALERTS from schoolLists
    activeSchoolLists.forEach((school) => {
      const student = activeStudentMap[school.studentId];
      if (!student || !school.deadline) return;

      const deadlineDate = new Date(school.deadline);
      deadlineDate.setHours(0, 0, 0, 0);
      const daysUntil = Math.floor((deadlineDate - today) / (1000 * 60 * 60 * 24));

      if (daysUntil < 0) {
        notifs.push({
          id: `deadline-overdue-${school.id}`,
          type: 'Deadlines',
          priority: 'Critical',
          icon: '🔴',
          title: `${student.name}'s application to ${school.schoolName} is overdue`,
          description: `Deadline was ${Math.abs(daysUntil)} days ago`,
          studentId: school.studentId,
          studentName: student.name,
          timeContext: `${Math.abs(daysUntil)} days overdue`,
        });
      } else if (daysUntil <= 14 && daysUntil >= 0) {
        notifs.push({
          id: `deadline-urgent-${school.id}`,
          type: 'Deadlines',
          priority: 'Warning',
          icon: '⚠️',
          title: `${student.name}'s application to ${school.schoolName} is due soon`,
          description: `Application deadline approaching`,
          studentId: school.studentId,
          studentName: student.name,
          timeContext: `due in ${daysUntil} day${daysUntil === 1 ? '' : 's'}`,
        });
      }
    });

    // b) MILESTONE ALERTS
    activeStudents.forEach((student) => {
      const studentMilestones = activeMilestones.filter((milestone) => milestone.studentId === student.id);
      const overdueMilestones = studentMilestones.filter((milestone) => {
        if (milestone.status === 'completed') return false;
        if (!milestone.targetDate) return false;
        const targetDate = new Date(milestone.targetDate);
        return targetDate < today;
      });

      if (overdueMilestones.length > 0) {
        notifs.push({
          id: `milestones-overdue-${student.id}`,
          type: 'Milestones',
          priority: 'Warning',
          icon: '📌',
          title: `${student.name} has ${overdueMilestones.length} overdue milestone${overdueMilestones.length === 1 ? '' : 's'}`,
          description: overdueMilestones.map(m => m.title).join(', '),
          studentId: student.id,
          studentName: student.name,
          timeContext: `${overdueMilestones.length} overdue`,
        });
      }

      const completedRecently = studentMilestones.filter((milestone) => {
        if (milestone.status !== 'completed') return false;
        if (!milestone.completedDate) return false;
        const completedDate = new Date(milestone.completedDate);
        const daysSince = Math.floor((today - completedDate) / (1000 * 60 * 60 * 24));
        return daysSince === 0;
      });

      if (completedRecently.length > 0) {
        completedRecently.forEach((milestone) => {
          notifs.push({
            id: `milestone-completed-${milestone.id}`,
            type: 'Milestones',
            priority: 'Info',
            icon: '✅',
            title: `${student.name} completed: ${milestone.title}`,
            description: 'Great progress!',
            studentId: student.id,
            studentName: student.name,
            timeContext: 'today',
          });
        });
      }
    });

    // c) SESSION ALERTS
    activeStudents.forEach((student) => {
      const lastNote = activeMeetingNotes
        .filter((note) => note.studentId === student.id)
        .sort((a, b) => new Date(b.date) - new Date(a.date))[0];

      if (lastNote) {
        const lastDate = new Date(lastNote.date);
        lastDate.setHours(0, 0, 0, 0);
        const daysSince = Math.floor((today - lastDate) / (1000 * 60 * 60 * 24));

        if (daysSince >= 14) {
          notifs.push({
            id: `session-alert-${student.id}`,
            type: 'Sessions',
            priority: 'Critical',
            icon: '⏰',
            title: `Haven't met with ${student.name} in ${daysSince} days`,
            description: 'Schedule a session soon',
            studentId: student.id,
            studentName: student.name,
            timeContext: `${daysSince} days since last session`,
          });
        } else if (daysSince >= 7) {
          notifs.push({
            id: `session-warning-${student.id}`,
            type: 'Sessions',
            priority: 'Warning',
            icon: '📅',
            title: `${student.name}: No session in ${daysSince} days`,
            description: 'Consider scheduling a check-in',
            studentId: student.id,
            studentName: student.name,
            timeContext: `${daysSince} days ago`,
          });
        }
      } else {
        notifs.push({
          id: `session-none-${student.id}`,
          type: 'Sessions',
          priority: 'Warning',
          icon: '📅',
          title: `No session history for ${student.name}`,
          description: 'Schedule first session',
          studentId: student.id,
          studentName: student.name,
          timeContext: 'never',
        });
      }
    });

    // d) DOCUMENT ALERTS
    activeStudents.forEach((student) => {
      const studentDocs = activeDocumentStatus.filter((doc) => doc.studentId === student.id);
      const inProgressDocs = studentDocs.filter((doc) => doc.status === 'in_progress');

      if (inProgressDocs.length > 0) {
        notifs.push({
          id: `docs-progress-${student.id}`,
          type: 'Documents',
          priority: 'Info',
          icon: '📝',
          title: `${student.name} has documents in progress`,
          description: inProgressDocs.map(d => d.documentType).join(', '),
          studentId: student.id,
          studentName: student.name,
          timeContext: `${inProgressDocs.length} in progress`,
        });
      }
    });

    // e) PAYMENT ALERTS
    activeStudents.forEach((student) => {
      const studentPayment = activePayments.find((payment) => payment.studentId === student.id);
      if (!studentPayment) return;

      if (studentPayment.dueDate) {
        const dueDate = new Date(studentPayment.dueDate);
        dueDate.setHours(0, 0, 0, 0);
        const daysUntil = Math.floor((dueDate - today) / (1000 * 60 * 60 * 24));

        if (daysUntil < 0) {
          notifs.push({
            id: `payment-overdue-${student.id}`,
            type: 'Payments',
            priority: 'Critical',
            icon: '💰',
            title: `${student.name}'s payment is overdue`,
            description: `Due ${Math.abs(daysUntil)} days ago`,
            studentId: student.id,
            studentName: student.name,
            timeContext: `${Math.abs(daysUntil)} days overdue`,
          });
        } else if (daysUntil <= 7) {
          notifs.push({
            id: `payment-due-${student.id}`,
            type: 'Payments',
            priority: 'Warning',
            icon: '💰',
            title: `${student.name}'s payment is due soon`,
            description: `Payment due date approaching`,
            studentId: student.id,
            studentName: student.name,
            timeContext: `due in ${daysUntil} day${daysUntil === 1 ? '' : 's'}`,
          });
        }
      }
    });

    // f) ACTION ITEM ALERTS
    const actionItemFlags = activeCoachFlags.filter((flag) => flag.type === 'action_item');
    const overdueActionItems = {};

    actionItemFlags.forEach((flag) => {
      const student = activeStudentMap[flag.studentId];
      if (!student) return;

      if (flag.dueDate) {
        const dueDate = new Date(flag.dueDate);
        if (dueDate < today && !flag.completed) {
          if (!overdueActionItems[flag.studentId]) {
            overdueActionItems[flag.studentId] = [];
          }
          overdueActionItems[flag.studentId].push(flag);
        }
      }
    });

    Object.entries(overdueActionItems).forEach(([studentId, items]) => {
      const student = activeStudentMap[studentId];
      if (student && items.length > 0) {
        notifs.push({
          id: `action-items-overdue-${studentId}`,
          type: 'Action Items',
          priority: 'Warning',
          icon: '⭐',
          title: `${student.name} has ${items.length} overdue action item${items.length === 1 ? '' : 's'}`,
          description: items.map(i => i.title).join(', '),
          studentId: student.id,
          studentName: student.name,
          timeContext: `${items.length} overdue`,
        });
      }
    });

    return notifs;
  }, [
    activeCoachFlags,
    activeDocumentStatus,
    activeMeetingNotes,
    activeMilestones,
    activePayments,
    activeSchoolLists,
    activeStudentMap,
    activeStudents,
  ]);

  // Filter notifications
  const filteredNotifications = useMemo(() => {
    let filtered = notifications;

    if (filterType !== 'All') {
      filtered = filtered.filter(n => n.type === filterType);
    }

    // Sort by priority, then by type
    const priorityOrder = { Critical: 0, Warning: 1, Info: 2 };
    return filtered.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
  }, [notifications, filterType]);

  // Summary stats
  const summary = useMemo(() => {
    return {
      critical: notifications.filter(n => n.priority === 'Critical').length,
      warnings: notifications.filter(n => n.priority === 'Warning').length,
      info: notifications.filter(n => n.priority === 'Info').length,
    };
  }, [notifications]);

  // Get notification type filters
  const notificationTypes = useMemo(() => {
    const types = new Set(notifications.map(n => n.type));
    return Array.from(types).sort();
  }, [notifications]);

  const getPriorityBorderColor = (priority) => {
    if (priority === 'Critical') return '#DC3545';
    if (priority === 'Warning') return '#FFC107';
    return '#00C49F';
  };

  return (
    <div className="fw-page">
      {/* Header */}
      <div className="fw-label">Notifications</div>
      <h1 className="fw-title">Notifications & <em>Alerts</em></h1>
      <p className="fw-subtitle">Stay on top of deadlines, overdue items, and student progress.</p>

      {/* Summary Stats */}
      <div className="fw-stat-row">
        <div className="fw-stat-card">
          <div className="fw-stat-label">Critical</div>
          <div className="fw-stat-value" style={{ color: 'var(--danger)' }}>{summary.critical}</div>
          <div className="fw-stat-sub">require immediate attention</div>
        </div>

        <div className="fw-stat-card">
          <div className="fw-stat-label">Warnings</div>
          <div className="fw-stat-value" style={{ color: 'var(--warning)' }}>{summary.warnings}</div>
          <div className="fw-stat-sub">need action soon</div>
        </div>

        <div className="fw-stat-card">
          <div className="fw-stat-label">Info</div>
          <div className="fw-stat-value" style={{ color: 'var(--success)' }}>{summary.info}</div>
          <div className="fw-stat-sub">updates & achievements</div>
        </div>

        <div className="fw-stat-card">
          <div className="fw-stat-label">Total</div>
          <div className="fw-stat-value">{notifications.length}</div>
          <div className="fw-stat-sub">notifications</div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <button
          className={`fw-badge ${filterType === 'All' ? 'fw-badge-active' : ''}`}
          onClick={() => setFilterType('All')}
          style={{ cursor: 'pointer', padding: '0.4rem 0.8rem', fontSize: '0.85rem', fontWeight: filterType === 'All' ? 600 : 400 }}
        >
          All
        </button>
        <button
          className={`fw-badge ${filterType === 'Critical' ? 'fw-badge-danger' : ''}`}
          onClick={() => setFilterType('Critical')}
          style={{ cursor: 'pointer', padding: '0.4rem 0.8rem', fontSize: '0.85rem', fontWeight: filterType === 'Critical' ? 600 : 400 }}
        >
          Critical
        </button>
        {notificationTypes.map(type => (
          <button
            key={type}
            className={`fw-badge ${filterType === type ? 'fw-badge-active' : ''}`}
            onClick={() => setFilterType(type)}
            style={{ cursor: 'pointer', padding: '0.4rem 0.8rem', fontSize: '0.85rem', fontWeight: filterType === type ? 600 : 400 }}
          >
            {type}
          </button>
        ))}
      </div>

      {/* Notifications List */}
      {filteredNotifications.length > 0 ? (
        <div style={{ display: 'grid', gap: '0.8rem' }}>
          {filteredNotifications.map(notif => (
            <div
              key={notif.id}
              className="fw-card"
              style={{
                borderLeft: `4px solid ${getPriorityBorderColor(notif.priority)}`,
                padding: '1rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '1rem',
              }}
            >
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
                  <span style={{ fontSize: '1.2rem' }}>{notif.icon}</span>
                  <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600 }}>{notif.title}</h3>
                </div>
                <p style={{ margin: '0.3rem 0 0 0', fontSize: '0.85rem', color: 'var(--fw-hint)' }}>
                  {notif.description}
                </p>
                <div style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: 'var(--fw-hint)' }}>
                  {notif.timeContext}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <span className="fw-badge fw-badge-info">{notif.studentName}</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="fw-note">
          <strong>All clear!</strong> {filterType === 'All' ? 'No notifications at this time.' : `No ${filterType.toLowerCase()} notifications.`}
        </div>
      )}

      {/* Empty State for No Students */}
      {activeStudents.length === 0 && (
        <div className="fw-note">
          <strong>No students in your roster yet.</strong> Notifications will appear once students are assigned to you.
        </div>
      )}
    </div>
  );
}
