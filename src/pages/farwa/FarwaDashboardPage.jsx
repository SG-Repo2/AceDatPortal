import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePortal } from '../../app/providers/PortalProvider';
import {
  AlertTriangle,
  Calendar,
  CheckCircle,
  Clock,
  FileText,
  MessageSquare,
  School,
  Target,
  Users,
  ChevronRight,
  ArrowUpRight,
} from 'lucide-react';

export function FarwaDashboardPage() {
  const navigate = useNavigate();
  const {
    students,
    farwaStudentIds,
    sessions,
    meetingNotes,
    payments,
    teamPayments,
    schoolLists,
    milestones,
    coachFlags,
    cycleStages,
    documentStatus,
    personalStatements,
    coachSessionNotes,
  } = usePortal();

  // ── Filter to only Farwa's students ──
  const farwaStudents = useMemo(() => {
    return students.filter(s => farwaStudentIds.includes(s.id));
  }, [students, farwaStudentIds]);

  // ── Helper: get student name by ID ──
  const studentName = (id) => {
    const s = students.find(st => st.id === id);
    return s ? (s.name || s.firstName || 'Student') : 'Student';
  };

  // ── Top-level stats ──
  const stats = useMemo(() => {
    const activeStudentCount = farwaStudents.length;

    // Upcoming deadlines within 14 days
    const now = new Date();
    const twoWeeks = new Date(now);
    twoWeeks.setDate(twoWeeks.getDate() + 14);

    const upcomingDeadlines = schoolLists
      .filter(sl => farwaStudentIds.includes(sl.studentId) && sl.deadline)
      .filter(sl => {
        const d = new Date(sl.deadline);
        return d >= now && d <= twoWeeks;
      }).length;

    const milestonesUpcoming = milestones
      .filter(m => farwaStudentIds.includes(m.studentId) && m.dueDate && !m.completed)
      .filter(m => {
        const d = new Date(m.dueDate);
        return d >= now && d <= twoWeeks;
      }).length;

    const totalUpcoming = upcomingDeadlines + milestonesUpcoming;

    // Documents pending review (personalStatements with type 'review' not approved)
    const pendingDocs = personalStatements
      .filter(ps =>
        farwaStudentIds.includes(ps.studentId) &&
        ps.type === 'review' &&
        ps.status !== 'approved'
      ).length;

    // Unresolved action items
    const unresolvedActions = coachFlags
      .filter(f =>
        farwaStudentIds.includes(f.studentId) &&
        f.type === 'action_item' &&
        !f.resolved
      ).length;

    return { activeStudentCount, totalUpcoming, pendingDocs, unresolvedActions };
  }, [farwaStudents, farwaStudentIds, schoolLists, milestones, personalStatements, coachFlags]);

  // ── Urgent items (combined, sorted by date) ──
  const urgentItems = useMemo(() => {
    const items = [];
    const now = new Date();
    const twoWeeks = new Date(now);
    twoWeeks.setDate(twoWeeks.getDate() + 14);

    // Upcoming school deadlines
    schoolLists
      .filter(sl => farwaStudentIds.includes(sl.studentId) && sl.deadline)
      .forEach(sl => {
        const d = new Date(sl.deadline);
        if (d >= now && d <= twoWeeks) {
          items.push({
            type: 'deadline',
            icon: Calendar,
            label: `${studentName(sl.studentId)} — ${sl.schoolName || 'School'} deadline`,
            date: d,
            dateStr: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            urgent: (d - now) / 86400000 < 5,
            link: '/coach/farwa/school-list',
          });
        }
      });

    // Overdue milestones
    milestones
      .filter(m => farwaStudentIds.includes(m.studentId) && !m.completed && m.dueDate)
      .forEach(m => {
        const d = new Date(m.dueDate);
        if (d < now) {
          items.push({
            type: 'overdue',
            icon: AlertTriangle,
            label: `${studentName(m.studentId)} — "${m.title || 'Milestone'}" overdue`,
            date: d,
            dateStr: `${Math.ceil((now - d) / 86400000)}d overdue`,
            urgent: true,
            link: '/coach/farwa/progress',
          });
        } else if (d <= twoWeeks) {
          items.push({
            type: 'milestone',
            icon: Target,
            label: `${studentName(m.studentId)} — "${m.title || 'Milestone'}" due`,
            date: d,
            dateStr: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            urgent: (d - now) / 86400000 < 3,
            link: '/coach/farwa/progress',
          });
        }
      });

    // Docs awaiting review
    personalStatements
      .filter(ps =>
        farwaStudentIds.includes(ps.studentId) &&
        ps.type === 'review' &&
        ps.status === 'submitted'
      )
      .forEach(ps => {
        items.push({
          type: 'doc-review',
          icon: FileText,
          label: `${studentName(ps.studentId)} — "${ps.title || 'Document'}" awaiting review`,
          date: ps.updatedAt ? new Date(ps.updatedAt) : new Date(),
          dateStr: 'Needs review',
          urgent: false,
          link: '/coach/farwa/doc-review',
        });
      });

    // Overdue action items
    coachFlags
      .filter(f =>
        farwaStudentIds.includes(f.studentId) &&
        f.type === 'action_item' &&
        !f.resolved &&
        f.dueDate
      )
      .forEach(f => {
        const d = new Date(f.dueDate);
        if (d < now) {
          items.push({
            type: 'action-overdue',
            icon: Target,
            label: `${studentName(f.studentId)} — "${f.note || 'Action item'}" overdue`,
            date: d,
            dateStr: `${Math.ceil((now - d) / 86400000)}d overdue`,
            urgent: true,
            link: '/coach/farwa/action-items',
          });
        }
      });

    // Sort: urgent first, then by date ascending
    items.sort((a, b) => {
      if (a.urgent !== b.urgent) return a.urgent ? -1 : 1;
      return a.date - b.date;
    });

    return items.slice(0, 8);
  }, [farwaStudentIds, schoolLists, milestones, personalStatements, coachFlags, students]);

  // ── Student snapshot cards ──
  const studentSnapshots = useMemo(() => {
    return farwaStudents.map(student => {
      const sid = student.id;

      // School count
      const schools = schoolLists.filter(sl => sl.studentId === sid).length;

      // Milestone completion
      const stuMilestones = milestones.filter(m => m.studentId === sid);
      const completedMilestones = stuMilestones.filter(m => m.completed).length;
      const totalMilestones = stuMilestones.length;
      const milestonePercent = totalMilestones > 0
        ? Math.round((completedMilestones / totalMilestones) * 100)
        : 0;

      // Cycle stage
      const stage = cycleStages.find(cs => cs.studentId === sid);
      const currentStage = stage?.currentStage || 'Not started';

      // Last session
      const stuNotes = meetingNotes
        .filter(n => n.studentId === sid && n.date)
        .sort((a, b) => new Date(b.date) - new Date(a.date));
      const lastSession = stuNotes[0]?.date;
      const daysSinceSession = lastSession
        ? Math.ceil((new Date() - new Date(lastSession)) / 86400000)
        : null;

      // At-risk flags
      const overdueMilestones = stuMilestones.filter(m =>
        !m.completed && m.dueDate && new Date(m.dueDate) < new Date()
      ).length;
      const isAtRisk = daysSinceSession > 14 || overdueMilestones > 0;

      return {
        id: sid,
        name: student.name || student.firstName || 'Student',
        schools,
        completedMilestones,
        totalMilestones,
        milestonePercent,
        currentStage,
        lastSession,
        daysSinceSession,
        isAtRisk,
        overdueMilestones,
      };
    });
  }, [farwaStudents, schoolLists, milestones, cycleStages, meetingNotes]);

  // ── Recent activity feed ──
  const recentActivity = useMemo(() => {
    const activities = [];

    // Recent meeting notes
    meetingNotes
      .filter(n => farwaStudentIds.includes(n.studentId) && n.date)
      .forEach(n => {
        activities.push({
          type: 'session',
          icon: MessageSquare,
          text: `Session logged with ${studentName(n.studentId)}`,
          date: new Date(n.date),
          dateStr: new Date(n.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        });
      });

    // Recent school additions
    schoolLists
      .filter(sl => farwaStudentIds.includes(sl.studentId) && sl.createdAt)
      .forEach(sl => {
        activities.push({
          type: 'school',
          icon: School,
          text: `${studentName(sl.studentId)} added ${sl.schoolName || 'a school'} to their list`,
          date: new Date(sl.createdAt),
          dateStr: new Date(sl.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        });
      });

    // Recent milestone completions
    milestones
      .filter(m => farwaStudentIds.includes(m.studentId) && m.completed && m.updatedAt)
      .forEach(m => {
        activities.push({
          type: 'milestone',
          icon: CheckCircle,
          text: `${studentName(m.studentId)} completed "${m.title || 'a milestone'}"`,
          date: new Date(m.updatedAt),
          dateStr: new Date(m.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        });
      });

    // Recent document submissions
    personalStatements
      .filter(ps =>
        farwaStudentIds.includes(ps.studentId) &&
        ps.type === 'review' &&
        ps.updatedAt
      )
      .forEach(ps => {
        activities.push({
          type: 'doc',
          icon: FileText,
          text: `${studentName(ps.studentId)}'s "${ps.title || 'document'}" moved to ${ps.status || 'review'}`,
          date: new Date(ps.updatedAt),
          dateStr: new Date(ps.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        });
      });

    activities.sort((a, b) => b.date - a.date);
    return activities.slice(0, 7);
  }, [farwaStudentIds, meetingNotes, schoolLists, milestones, personalStatements, students]);

  // ── Quick actions ──
  const quickActions = [
    { label: 'Log a Session', icon: MessageSquare, to: '/coach/farwa/sessions' },
    { label: 'Add School for Student', icon: School, to: '/coach/farwa/school-list' },
    { label: 'Review a Document', icon: FileText, to: '/coach/farwa/doc-review' },
    { label: 'View Action Items', icon: Target, to: '/coach/farwa/action-items' },
    { label: 'Check Timeline', icon: Calendar, to: '/coach/farwa/timeline' },
  ];

  return (
    <div className="fw-page" style={{ maxWidth: 1000 }}>
      {/* Header */}
      <div className="fw-label">Ace The DAT · Coach Portal</div>
      <h1 className="fw-title">Welcome back, <em>Farwa.</em></h1>
      <p className="fw-subtitle">Your application and admissions command center.</p>

      {/* ── Stats Row ── */}
      <div className="fw-stat-row">
        <div className="fw-stat-card" style={{ cursor: 'pointer' }} onClick={() => navigate('/coach/farwa/students')}>
          <div className="fw-stat-label">Active Students</div>
          <div className="fw-stat-value">{stats.activeStudentCount}</div>
          <div className="fw-stat-sub">in program</div>
        </div>

        <div className="fw-stat-card" style={{ cursor: 'pointer' }} onClick={() => navigate('/coach/farwa/timeline')}>
          <div className="fw-stat-label">Due in 14 Days</div>
          <div className="fw-stat-value" style={stats.totalUpcoming > 0 ? { color: 'var(--fw-amber)' } : {}}>
            {stats.totalUpcoming}
          </div>
          <div className="fw-stat-sub">deadlines & milestones</div>
        </div>

        <div className="fw-stat-card" style={{ cursor: 'pointer' }} onClick={() => navigate('/coach/farwa/doc-review')}>
          <div className="fw-stat-label">Docs to Review</div>
          <div className="fw-stat-value" style={stats.pendingDocs > 0 ? { color: 'var(--fw-amber)' } : {}}>
            {stats.pendingDocs}
          </div>
          <div className="fw-stat-sub">awaiting feedback</div>
        </div>

        <div className="fw-stat-card" style={{ cursor: 'pointer' }} onClick={() => navigate('/coach/farwa/action-items')}>
          <div className="fw-stat-label">Open Actions</div>
          <div className="fw-stat-value" style={stats.unresolvedActions > 0 ? { color: 'var(--fw-red)' } : {}}>
            {stats.unresolvedActions}
          </div>
          <div className="fw-stat-sub">unresolved items</div>
        </div>
      </div>

      {/* ── Urgent Items Panel ── */}
      {urgentItems.length > 0 && (
        <div className="fw-card" style={{ marginBottom: '1.25rem' }}>
          <div className="fw-card-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <AlertTriangle size={12} style={{ color: 'var(--fw-red)' }} />
            Needs Your Attention
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {urgentItems.map((item, i) => {
              const Icon = item.icon;
              return (
                <div
                  key={i}
                  onClick={() => navigate(item.link)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '0.5rem 0.65rem',
                    borderRadius: 6,
                    cursor: 'pointer',
                    background: item.urgent ? 'var(--fw-redl)' : 'transparent',
                    transition: 'background 0.15s',
                  }}
                  onMouseEnter={e => { if (!item.urgent) e.currentTarget.style.background = '#fafaf8'; }}
                  onMouseLeave={e => { if (!item.urgent) e.currentTarget.style.background = 'transparent'; }}
                >
                  <Icon
                    size={14}
                    style={{ color: item.urgent ? 'var(--fw-red)' : 'var(--fw-amber)', flexShrink: 0 }}
                  />
                  <span style={{ flex: 1, fontSize: '0.82rem', color: 'var(--fw-ink)' }}>
                    {item.label}
                  </span>
                  <span style={{
                    fontSize: '0.7rem',
                    fontWeight: 500,
                    color: item.urgent ? 'var(--fw-red)' : 'var(--fw-hint)',
                    flexShrink: 0,
                  }}>
                    {item.dateStr}
                  </span>
                  <ChevronRight size={13} style={{ color: 'var(--fw-hint)', flexShrink: 0 }} />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Quick Actions ── */}
      <div style={{ display: 'flex', gap: 8, marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        {quickActions.map((action, i) => {
          const Icon = action.icon;
          return (
            <button
              key={i}
              className="fw-btn fw-btn-ghost"
              onClick={() => navigate(action.to)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <Icon size={13} />
              {action.label}
            </button>
          );
        })}
      </div>

      {/* ── Two-column layout: Students + Activity ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '1rem', alignItems: 'start' }}>
        {/* Left: Student Snapshots */}
        <div>
          <div className="fw-card-label" style={{ marginBottom: '0.5rem' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Users size={11} /> Student Overview
            </span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {studentSnapshots.length === 0 && (
              <div className="fw-note">No students assigned yet.</div>
            )}
            {studentSnapshots.map(snap => (
              <div
                key={snap.id}
                className="fw-card"
                style={{
                  cursor: 'pointer',
                  marginBottom: 0,
                  borderLeft: snap.isAtRisk ? '3px solid var(--fw-red)' : '3px solid var(--fw-green)',
                  transition: 'box-shadow 0.15s',
                }}
                onClick={() => navigate('/coach/farwa/students')}
                onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.06)'; }}
                onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; }}
              >
                {/* Top row: name + stage badge */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontWeight: 500, fontSize: '0.88rem', color: 'var(--fw-ink)' }}>
                    {snap.name}
                  </span>
                  <span
                    className="fw-badge"
                    style={{
                      background: snap.currentStage === 'Not started' ? 'var(--fw-cd)' : 'var(--fw-eml)',
                      color: snap.currentStage === 'Not started' ? 'var(--fw-hint)' : 'var(--fw-em)',
                    }}
                  >
                    {snap.currentStage}
                  </span>
                </div>

                {/* Milestone progress bar */}
                {snap.totalMilestones > 0 && (
                  <div style={{ marginBottom: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--fw-hint)', marginBottom: 3 }}>
                      <span>Milestones</span>
                      <span>{snap.completedMilestones}/{snap.totalMilestones} ({snap.milestonePercent}%)</span>
                    </div>
                    <div className="fw-progress-bar">
                      <div className="fw-progress-fill" style={{ width: `${snap.milestonePercent}%` }} />
                    </div>
                  </div>
                )}

                {/* Bottom row: schools, last session, alerts */}
                <div style={{ display: 'flex', gap: 14, alignItems: 'center', fontSize: '0.73rem', color: 'var(--fw-hint)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                    <School size={11} /> {snap.schools} school{snap.schools !== 1 ? 's' : ''}
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                    <Clock size={11} />
                    {snap.lastSession
                      ? `${snap.daysSinceSession}d ago`
                      : 'No sessions'}
                  </span>
                  {snap.daysSinceSession > 14 && (
                    <span style={{ color: 'var(--fw-red)', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 3 }}>
                      <AlertTriangle size={11} /> Inactive
                    </span>
                  )}
                  {snap.overdueMilestones > 0 && (
                    <span style={{ color: 'var(--fw-red)', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 3 }}>
                      <AlertTriangle size={11} /> {snap.overdueMilestones} overdue
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Recent Activity */}
        <div>
          <div className="fw-card-label" style={{ marginBottom: '0.5rem' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Clock size={11} /> Recent Activity
            </span>
          </div>
          <div className="fw-card" style={{ padding: '0.6rem 0' }}>
            {recentActivity.length === 0 && (
              <div style={{ padding: '1rem', fontSize: '0.82rem', color: 'var(--fw-hint)', textAlign: 'center' }}>
                No recent activity to show.
              </div>
            )}
            {recentActivity.map((activity, i) => {
              const Icon = activity.icon;
              return (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    padding: '0.55rem 1rem',
                    borderBottom: i < recentActivity.length - 1 ? '1px solid var(--fw-cd)' : 'none',
                  }}
                >
                  <Icon size={13} style={{ color: 'var(--fw-gold)', marginTop: 2, flexShrink: 0 }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--fw-ink)', lineHeight: 1.45 }}>
                      {activity.text}
                    </div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--fw-hint)', marginTop: 2 }}>
                      {activity.dateStr}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Sessions Summary Mini-Card */}
          <div className="fw-card" style={{ marginTop: 8 }}>
            <div className="fw-card-label">Sessions This Month</div>
            {(() => {
              const now = new Date();
              const thisMonth = meetingNotes.filter(n => {
                if (!n.date || !farwaStudentIds.includes(n.studentId)) return false;
                const d = new Date(n.date);
                return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
              });
              const totalHours = sessions
                .filter(s => {
                  if (!s.date || !farwaStudentIds.includes(s.studentId)) return false;
                  const d = new Date(s.date);
                  return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
                })
                .reduce((sum, s) => sum + (s.hours || 0), 0);

              return (
                <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
                  <div>
                    <div style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.3rem', fontWeight: 600, color: 'var(--fw-green)' }}>
                      {thisMonth.length}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--fw-hint)' }}>sessions</div>
                  </div>
                  <div style={{ width: 1, height: 30, background: 'var(--fw-bd)' }} />
                  <div>
                    <div style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.3rem', fontWeight: 600, color: 'var(--fw-green)' }}>
                      {totalHours.toFixed(1)}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--fw-hint)' }}>hours</div>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Earnings Mini-Card — 60% of student payments */}
          <div className="fw-card" style={{ marginTop: 8 }}>
            <div className="fw-card-label">Earnings (60% split)</div>
            {(() => {
              const FARWA_SPLIT = 0.6;
              // Sum all student payments for Farwa's students
              const farwaPayments = payments.filter(p =>
                !p.isTeamPayout && farwaStudentIds.includes(p.studentId)
              );
              const totalStudentRevenue = farwaPayments.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
              const totalEarnings = totalStudentRevenue * FARWA_SPLIT;

              const now = new Date();
              const thisMonthRevenue = farwaPayments
                .filter(p => {
                  if (!p.date) return false;
                  const d = new Date(p.date);
                  return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
                })
                .reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
              const thisMonthEarnings = thisMonthRevenue * FARWA_SPLIT;

              // Also include direct team payouts already received
              const directPayouts = teamPayments
                .filter((payment) => (payment.payee || '').toLowerCase().includes('farwa'))
                .reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);

              return (
                <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
                  <div>
                    <div style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.3rem', fontWeight: 600, color: 'var(--fw-green)' }}>
                      ${totalEarnings.toFixed(0)}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--fw-hint)' }}>owed (all time)</div>
                  </div>
                  <div style={{ width: 1, height: 30, background: 'var(--fw-bd)' }} />
                  <div>
                    <div style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.3rem', fontWeight: 600, color: 'var(--fw-green)' }}>
                      ${thisMonthEarnings.toFixed(0)}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--fw-hint)' }}>this month</div>
                  </div>
                  <div style={{ width: 1, height: 30, background: 'var(--fw-bd)' }} />
                  <div>
                    <div style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.3rem', fontWeight: 600, color: 'var(--fw-green)' }}>
                      ${directPayouts.toFixed(0)}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--fw-hint)' }}>paid out</div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </div>

      {/* ── Footer Note ── */}
      <div className="fw-note" style={{ marginTop: '1.5rem' }}>
        <strong>Tip:</strong> Cards with a red left border indicate students who need attention — either no session in 14+ days or overdue milestones. Click any card or stat to jump to the relevant page.
      </div>
    </div>
  );
}
