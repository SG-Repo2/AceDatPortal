/**
 * Dashboard presenter utilities — pure functions that transform raw portal data
 * into view-ready objects for coach dashboards.
 *
 * These keep data shaping logic out of page components so pages stay
 * orchestration-focused and the shaping logic is testable in isolation.
 */
import { formatCurrency } from './formatters';
import { getStudentMap } from './selectors';

// ─── Time Formatting ─────────────────────────────────────────────

const MINUTE = 60_000;
const HOUR = 3_600_000;
const DAY = 86_400_000;
const FARWA_STAGE_ORDER = ['aadsasOpen', 'verified', 'submitted', 'secondaries', 'interviews'];
const FARWA_STAGE_LABELS = {
  aadsasOpen: 'AADSAS Open',
  verified: 'Verified',
  submitted: 'Submitted',
  secondaries: 'Secondaries',
  interviews: 'Interviews',
};

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function getMilestoneDueDate(milestone) {
  return milestone?.dueDate || milestone?.targetDate || '';
}

function isMilestoneCompleted(milestone) {
  return milestone?.completed === true || String(milestone?.status || '').toLowerCase() === 'completed';
}

function isCoachFlagResolved(flag) {
  const status = String(flag?.status || '').toLowerCase();
  return flag?.resolved === true || flag?.completed === true || status === 'resolved' || status === 'completed';
}

function getCoachFlagLabel(flag) {
  return flag?.note || flag?.description || 'Action item';
}

function getFarwaCurrentStage(stageRecord) {
  if (!stageRecord) return 'Not started';

  const activeStage = FARWA_STAGE_ORDER.find((key) => String(stageRecord[key] || '').toLowerCase() === 'active');
  if (activeStage) return FARWA_STAGE_LABELS[activeStage];

  for (let i = FARWA_STAGE_ORDER.length - 1; i >= 0; i -= 1) {
    const key = FARWA_STAGE_ORDER[i];
    if (String(stageRecord[key] || '').toLowerCase() === 'done') {
      return FARWA_STAGE_LABELS[key];
    }
  }

  return 'Not started';
}

/** Human-readable relative time string (e.g. "3m ago", "2h ago", "5d ago"). */
export function formatTimeAgo(date) {
  const diff = Date.now() - (date instanceof Date ? date.getTime() : new Date(date).getTime());
  if (diff < HOUR) return `${Math.max(1, Math.round(diff / MINUTE))}m ago`;
  if (diff < DAY) return `${Math.round(diff / HOUR)}h ago`;
  return `${Math.round(diff / DAY)}d ago`;
}

/** Days between now and a given date. Positive = future, negative = past. */
export function daysUntil(date) {
  const target = date instanceof Date ? date : new Date(date);
  return Math.ceil((target.getTime() - Date.now()) / DAY);
}

// ─── Student Name Resolution ─────────────────────────────────────

/** Build a name-lookup function from a students array. O(1) per lookup. */
export function createStudentNameResolver(students) {
  const map = getStudentMap(students);
  return (id) => {
    const s = map[id];
    return s ? (s.name || s.firstName || 'Student') : 'Student';
  };
}

// ─── Activity Feed ───────────────────────────────────────────────

/**
 * Build a unified, sorted, time-stamped activity feed from heterogeneous records.
 *
 * @param {Array<{records: any[], map: (record) => {key, text, date}|null}>} sources
 *   Each source provides its own records and a mapping function that returns
 *   `{ key, text, date }` or `null` to skip a record.
 * @param {object} opts
 * @param {number} [opts.limit=10] — max items returned
 * @returns {Array<{key, text, date: Date, timeAgo: string}>}
 */
export function buildActivityFeed(sources, { limit = 10 } = {}) {
  const items = [];
  for (const { records, map } of asArray(sources)) {
    for (const record of asArray(records)) {
      const mapped = map(record);
      if (!mapped) continue;
      const date = mapped.date instanceof Date ? mapped.date : new Date(mapped.date);
      if (Number.isNaN(date.getTime())) continue;
      items.push({ ...mapped, date });
    }
  }
  items.sort((a, b) => b.date - a.date);
  return items.slice(0, limit).map((item) => ({
    ...item,
    timeAgo: formatTimeAgo(item.date),
    dateStr: item.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
  }));
}

// ─── Thomas Coach Dashboard Presenters ───────────────────────────

/**
 * Build the "Today's Focus" alert items for the coach dashboard.
 *
 * @param {Array} students - enriched student array
 * @param {Array} inactiveStudents - students flagged as inactive
 * @param {number} [limit=5]
 * @returns {Array<{text, dot, priority}>}
 */
export function buildFocusItems(students, inactiveStudents, { limit = 5 } = {}) {
  const items = [];

  for (const student of asArray(students)) {
    if (!student.nextPaymentDate) continue;
    const days = daysUntil(`${student.nextPaymentDate}T12:00:00`);
    if (days > 7 || days < -3) continue;

    items.push({
      text: days <= 0
        ? `${student.name}'s payment was due ${Math.abs(days)} day${Math.abs(days) !== 1 ? 's' : ''} ago`
        : `${student.name}'s next payment is due in ${days} day${days !== 1 ? 's' : ''}`,
      dot: days <= 0 ? 'danger' : 'warning',
      priority: days <= 0 ? 0 : 1,
    });
  }

  if (asArray(inactiveStudents).length > 0) {
    items.push({
      text: `${inactiveStudents.map((s) => s.name).join(', ')} ${inactiveStudents.length === 1 ? "hasn't" : "haven't"} logged in this week`,
      dot: 'warning',
      priority: 2,
    });
  }

  for (const student of asArray(students)) {
    if ((student.remainingBalance || 0) > 500) {
      items.push({
        text: `${student.name} has ${formatCurrency(student.remainingBalance)} outstanding`,
        dot: 'danger',
        priority: 3,
      });
    }
  }

  items.sort((a, b) => a.priority - b.priority);
  return items.slice(0, limit);
}

/**
 * Identify students who have not had any activity in the last 7 days.
 *
 * @param {Array} students
 * @param {object} deps - { mqlEntries, practiceTests, sessions, getLastActive }
 * @returns {Array} inactive student objects
 */
export function findInactiveStudents(students, { mqlEntries = [], practiceTests = [], sessions = [], getLastActive }) {
  const WEEK = 7 * DAY;
  const now = Date.now();
  const lastDataActivity = {};

  for (const entry of asArray(mqlEntries)) {
    const ts = new Date(entry.createdAt || entry.date || 0).getTime();
    if (!lastDataActivity[entry.studentId] || ts > lastDataActivity[entry.studentId]) {
      lastDataActivity[entry.studentId] = ts;
    }
  }

  for (const test of asArray(practiceTests)) {
    const ts = new Date(test.createdAt || test.takenOn || 0).getTime();
    if (!lastDataActivity[test.studentId] || ts > lastDataActivity[test.studentId]) {
      lastDataActivity[test.studentId] = ts;
    }
  }

  for (const session of asArray(sessions)) {
    const ts = new Date(session.date || 0).getTime();
    if (!lastDataActivity[session.studentId] || ts > lastDataActivity[session.studentId]) {
      lastDataActivity[session.studentId] = ts;
    }
  }

  return asArray(students).filter((student) => {
    const loginTs = getLastActive?.(student.email) || 0;
    const dataTs = lastDataActivity[student.id] || 0;
    const mostRecent = Math.max(loginTs, dataTs);
    return !mostRecent || (now - mostRecent > WEEK);
  });
}

/**
 * Build the Thomas dashboard recent activity feed (sessions + payments).
 */
export function buildCoachActivityFeed(students, sessions, payments, { limit = 10 } = {}) {
  const nameOf = createStudentNameResolver(students);
  return buildActivityFeed([
    {
      records: sessions,
      map: (s) => ({
        key: `session-${s.id}`,
        text: `${s.studentName || nameOf(s.studentId)} logged a ${s.hours}h session`,
        date: s.date,
        type: 'session',
      }),
    },
    {
      records: payments,
      map: (p) => ({
        key: `payment-${p.id}`,
        text: `${nameOf(p.studentId)} logged ${formatCurrency(p.amount)} payment`,
        date: p.date,
        type: 'payment',
      }),
    },
  ], { limit });
}

// ─── Farwa Dashboard Presenters ──────────────────────────────────

/**
 * Calculate Farwa's top-level dashboard stats.
 */
export function buildFarwaStats({ farwaStudents, farwaStudentIds, schoolLists, milestones, personalStatements, coachFlags }) {
  const now = new Date();
  const twoWeeks = new Date(now);
  twoWeeks.setDate(twoWeeks.getDate() + 14);

  const upcomingDeadlines = asArray(schoolLists).filter((sl) => {
    if (!asArray(farwaStudentIds).includes(sl.studentId) || !sl.deadline) return false;
    const d = new Date(sl.deadline);
    return d >= now && d <= twoWeeks;
  }).length;

  const milestonesUpcoming = asArray(milestones).filter((m) => {
    const dueDate = getMilestoneDueDate(m);
    if (!asArray(farwaStudentIds).includes(m.studentId) || !dueDate || isMilestoneCompleted(m)) return false;
    const d = new Date(dueDate);
    return d >= now && d <= twoWeeks;
  }).length;

  const pendingDocs = asArray(personalStatements).filter((ps) =>
    asArray(farwaStudentIds).includes(ps.studentId) && ps.type === 'review' && ps.status !== 'approved'
  ).length;

  const unresolvedActions = asArray(coachFlags).filter((f) =>
    asArray(farwaStudentIds).includes(f.studentId) && f.type === 'action_item' && !isCoachFlagResolved(f)
  ).length;

  return {
    activeStudentCount: asArray(farwaStudents).length,
    totalUpcoming: upcomingDeadlines + milestonesUpcoming,
    pendingDocs,
    unresolvedActions,
  };
}

/**
 * Build Farwa's urgent items panel data.
 */
export function buildFarwaUrgentItems({ farwaStudentIds, schoolLists, milestones, personalStatements, coachFlags, nameOf }, { limit = 8 } = {}) {
  const items = [];
  const now = new Date();
  const twoWeeks = new Date(now);
  twoWeeks.setDate(twoWeeks.getDate() + 14);

  for (const sl of asArray(schoolLists)) {
    if (!asArray(farwaStudentIds).includes(sl.studentId) || !sl.deadline) continue;
    const d = new Date(sl.deadline);
    if (d < now || d > twoWeeks) continue;
    items.push({
      type: 'deadline',
      iconName: 'Calendar',
      label: `${nameOf(sl.studentId)} — ${sl.schoolName || 'School'} deadline`,
      date: d,
      dateStr: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      urgent: (d - now) / DAY < 5,
      link: '/coach/farwa/school-list',
    });
  }

  for (const m of asArray(milestones)) {
    const dueDate = getMilestoneDueDate(m);
    if (!asArray(farwaStudentIds).includes(m.studentId) || isMilestoneCompleted(m) || !dueDate) continue;
    const d = new Date(dueDate);
    if (d < now) {
      items.push({
        type: 'overdue',
        iconName: 'AlertTriangle',
        label: `${nameOf(m.studentId)} — "${m.title || 'Milestone'}" overdue`,
        date: d,
        dateStr: `${Math.ceil((now - d) / DAY)}d overdue`,
        urgent: true,
        link: '/coach/farwa/progress',
      });
    } else if (d <= twoWeeks) {
      items.push({
        type: 'milestone',
        iconName: 'Target',
        label: `${nameOf(m.studentId)} — "${m.title || 'Milestone'}" due`,
        date: d,
        dateStr: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        urgent: (d - now) / DAY < 3,
        link: '/coach/farwa/progress',
      });
    }
  }

  for (const ps of asArray(personalStatements)) {
    if (!asArray(farwaStudentIds).includes(ps.studentId) || ps.type !== 'review' || ps.status !== 'submitted') continue;
    items.push({
      type: 'doc-review',
      iconName: 'FileText',
      label: `${nameOf(ps.studentId)} — "${ps.title || 'Document'}" awaiting review`,
      date: ps.updatedAt ? new Date(ps.updatedAt) : new Date(),
      dateStr: 'Needs review',
      urgent: false,
      link: '/coach/farwa/doc-review',
    });
  }

  for (const f of asArray(coachFlags)) {
    if (!asArray(farwaStudentIds).includes(f.studentId) || f.type !== 'action_item' || isCoachFlagResolved(f) || !f.dueDate) continue;
    const d = new Date(f.dueDate);
    if (d >= now) continue;
    items.push({
      type: 'action-overdue',
      iconName: 'Target',
      label: `${nameOf(f.studentId)} — "${getCoachFlagLabel(f)}" overdue`,
      date: d,
      dateStr: `${Math.ceil((now - d) / DAY)}d overdue`,
      urgent: true,
      link: '/coach/farwa/action-items',
    });
  }

  items.sort((a, b) => {
    if (a.urgent !== b.urgent) return a.urgent ? -1 : 1;
    return a.date - b.date;
  });

  return items.slice(0, limit);
}

/**
 * Build Farwa's student snapshot cards.
 */
export function buildFarwaStudentSnapshots(farwaStudents, { schoolLists, milestones, cycleStages, meetingNotes }) {
  return asArray(farwaStudents).map((student) => {
    const sid = student.id;
    const schools = asArray(schoolLists).filter((sl) => sl.studentId === sid).length;

    const stuMilestones = asArray(milestones).filter((m) => m.studentId === sid);
    const completedMilestones = stuMilestones.filter((m) => isMilestoneCompleted(m)).length;
    const totalMilestones = stuMilestones.length;
    const milestonePercent = totalMilestones > 0
      ? Math.round((completedMilestones / totalMilestones) * 100) : 0;

    const stage = asArray(cycleStages).find((cs) => cs.studentId === sid);
    const currentStage = getFarwaCurrentStage(stage);

    const stuNotes = asArray(meetingNotes)
      .filter((n) => n.studentId === sid && n.date)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
    const lastSession = stuNotes[0]?.date;
    const daysSinceSession = lastSession ? Math.ceil((Date.now() - new Date(lastSession).getTime()) / DAY) : null;

    const overdueMilestones = stuMilestones.filter((m) =>
      !isMilestoneCompleted(m) && getMilestoneDueDate(m) && new Date(getMilestoneDueDate(m)) < new Date()
    ).length;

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
      isAtRisk: daysSinceSession > 14 || overdueMilestones > 0,
      overdueMilestones,
    };
  });
}

/**
 * Build Farwa's activity feed from meeting notes, school lists, milestones, and docs.
 */
export function buildFarwaActivityFeed({ farwaStudentIds, meetingNotes, schoolLists, milestones, personalStatements, nameOf }, { limit = 7 } = {}) {
  return buildActivityFeed([
    {
      records: asArray(meetingNotes).filter((n) => asArray(farwaStudentIds).includes(n.studentId) && n.date),
      map: (n) => ({
        key: `session-${n.id || n.date}`,
        text: `Session logged with ${nameOf(n.studentId)}`,
        date: n.date,
        type: 'session',
        iconName: 'MessageSquare',
      }),
    },
    {
      records: asArray(schoolLists).filter((sl) => asArray(farwaStudentIds).includes(sl.studentId) && sl.createdAt),
      map: (sl) => ({
        key: `school-${sl.id || sl.createdAt}`,
        text: `${nameOf(sl.studentId)} added ${sl.schoolName || 'a school'} to their list`,
        date: sl.createdAt,
        type: 'school',
        iconName: 'School',
      }),
    },
    {
      records: asArray(milestones).filter((m) => (
        asArray(farwaStudentIds).includes(m.studentId) && isMilestoneCompleted(m) && m.updatedAt
      )),
      map: (m) => ({
        key: `milestone-${m.id || m.updatedAt}`,
        text: `${nameOf(m.studentId)} completed "${m.title || 'a milestone'}"`,
        date: m.updatedAt,
        type: 'milestone',
        iconName: 'CheckCircle',
      }),
    },
    {
      records: asArray(personalStatements).filter((ps) => (
        asArray(farwaStudentIds).includes(ps.studentId) && ps.type === 'review' && ps.updatedAt
      )),
      map: (ps) => ({
        key: `doc-${ps.id || ps.updatedAt}`,
        text: `${nameOf(ps.studentId)}'s "${ps.title || 'document'}" moved to ${ps.status || 'review'}`,
        date: ps.updatedAt,
        type: 'doc',
        iconName: 'FileText',
      }),
    },
  ], { limit });
}

/**
 * Calculate Farwa's sessions this month + earnings.
 */
export function buildFarwaEarnings({
  farwaStudentIds,
  payments,
  teamPayments,
  sessions,
  meetingNotes,
  coachNames = ['Farwa'],
}) {
  const FARWA_SPLIT = 0.6;
  const now = new Date();
  const normalizedCoachNames = [...new Set(
    asArray(coachNames)
      .map((name) => String(name || '').trim().toLowerCase())
      .filter(Boolean),
  )];
  const isThisMonth = (dateStr) => {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  };

  // Sessions this month
  const sessionsThisMonth = asArray(meetingNotes).filter(
    (n) => n.date && asArray(farwaStudentIds).includes(n.studentId) && isThisMonth(n.date)
  ).length;

  const hoursThisMonth = asArray(sessions)
    .filter((s) => s.date && asArray(farwaStudentIds).includes(s.studentId) && isThisMonth(s.date))
    .reduce((sum, s) => sum + (s.hours || 0), 0);

  // Earnings
  const farwaPayments = asArray(payments).filter(
    (p) => !p.isTeamPayout && asArray(farwaStudentIds).includes(p.studentId)
  );
  const totalEarnings = farwaPayments.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0) * FARWA_SPLIT;
  const thisMonthEarnings = farwaPayments
    .filter((p) => isThisMonth(p.date))
    .reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0) * FARWA_SPLIT;
  const directPayouts = asArray(teamPayments)
    .filter((p) => normalizedCoachNames.some((coachName) => String(p.payee || '').toLowerCase().includes(coachName)))
    .reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);

  return {
    sessionsThisMonth,
    hoursThisMonth,
    totalEarnings,
    thisMonthEarnings,
    directPayouts,
  };
}
