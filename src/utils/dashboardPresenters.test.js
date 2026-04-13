import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildActivityFeed,
  buildCoachActivityFeed,
  buildFarwaActivityFeed,
  buildFarwaEarnings,
  buildFarwaStats,
  buildFarwaStudentSnapshots,
  buildFarwaUrgentItems,
  buildFocusItems,
  createStudentNameResolver,
  daysUntil,
  findInactiveStudents,
  formatTimeAgo,
} from './dashboardPresenters';

describe('dashboardPresenters', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-04-12T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('formatTimeAgo', () => {
    it('formats minutes, hours, and days', () => {
      expect(formatTimeAgo(new Date('2026-04-12T11:57:00Z'))).toBe('3m ago');
      expect(formatTimeAgo(new Date('2026-04-12T09:00:00Z'))).toBe('3h ago');
      expect(formatTimeAgo(new Date('2026-04-09T12:00:00Z'))).toBe('3d ago');
    });
  });

  describe('daysUntil', () => {
    it('returns positive and negative day counts', () => {
      expect(daysUntil(new Date('2026-04-15T12:00:00Z'))).toBe(3);
      expect(daysUntil(new Date('2026-04-11T12:00:00Z'))).toBe(-1);
    });
  });

  describe('createStudentNameResolver', () => {
    it('resolves known students and falls back safely', () => {
      const nameOf = createStudentNameResolver([
        { id: 'student-1', name: 'Ava Hart' },
        { id: 'student-2', firstName: 'Leo' },
      ]);

      expect(nameOf('student-1')).toBe('Ava Hart');
      expect(nameOf('student-2')).toBe('Leo');
      expect(nameOf('missing')).toBe('Student');
    });

    it('handles missing student arrays', () => {
      const nameOf = createStudentNameResolver(undefined);
      expect(nameOf('student-1')).toBe('Student');
    });
  });

  describe('buildActivityFeed', () => {
    it('sorts heterogeneous records, skips invalid dates, and adds formatted fields', () => {
      const items = buildActivityFeed([
        {
          records: [
            { id: 'a', happenedAt: new Date('2026-04-12T11:30:00Z') },
            { id: 'skip', happenedAt: 'not-a-date' },
          ],
          map: (record) => ({
            key: record.id,
            text: `Activity ${record.id}`,
            date: record.happenedAt,
          }),
        },
        {
          records: [{ id: 'b', happenedAt: new Date('2026-04-10T12:00:00Z') }],
          map: (record) => ({
            key: record.id,
            text: `Activity ${record.id}`,
            date: record.happenedAt,
          }),
        },
      ]);

      expect(items).toHaveLength(2);
      expect(items[0]).toMatchObject({
        key: 'a',
        timeAgo: '30m ago',
        dateStr: 'Apr 12',
      });
      expect(items[1]).toMatchObject({
        key: 'b',
        timeAgo: '2d ago',
      });
    });

    it('handles empty records and limits results', () => {
      const items = buildActivityFeed([
        {
          records: undefined,
          map: () => null,
        },
        {
          records: [
            { id: '1', date: '2026-04-12T10:00:00Z' },
            { id: '2', date: '2026-04-12T09:00:00Z' },
          ],
          map: (record) => ({ key: record.id, text: record.id, date: record.date }),
        },
      ], { limit: 1 });

      expect(items.map((item) => item.key)).toEqual(['1']);
    });
  });

  describe('buildFocusItems', () => {
    it('prioritizes due payments, inactive students, and outstanding balances', () => {
      const items = buildFocusItems([
        { name: 'Past Due', nextPaymentDate: '2026-04-10', remainingBalance: 0 },
        { name: 'Due Soon', nextPaymentDate: '2026-04-16', remainingBalance: 0 },
        { name: 'Balance Only', remainingBalance: 650 },
      ], [
        { name: 'Inactive Student' },
      ], { limit: 4 });

      expect(items).toHaveLength(4);
      expect(items[0]).toMatchObject({ dot: 'danger' });
      expect(items[0].text).toContain('Past Due');
      expect(items[1]).toMatchObject({ dot: 'warning' });
      expect(items[1].text).toContain('Due Soon');
      expect(items[2].text).toContain('Inactive Student');
      expect(items[3].text).toContain('$650');
    });

    it('returns an empty array for empty inputs', () => {
      expect(buildFocusItems([], [])).toEqual([]);
    });
  });

  describe('findInactiveStudents', () => {
    it('uses the most recent login or data activity per student', () => {
      const students = [
        { id: 'active-login', email: 'active@example.com' },
        { id: 'active-data', email: 'data@example.com' },
        { id: 'inactive', email: 'inactive@example.com' },
      ];

      const inactive = findInactiveStudents(students, {
        mqlEntries: [{ studentId: 'active-data', createdAt: '2026-04-11T12:00:00Z' }],
        practiceTests: [],
        sessions: [{ studentId: 'inactive', date: '2026-03-20T12:00:00Z' }],
        getLastActive: (email) => {
          if (email === 'active@example.com') return new Date('2026-04-12T08:00:00Z').getTime();
          return 0;
        },
      });

      expect(inactive.map((student) => student.id)).toEqual(['inactive']);
    });
  });

  describe('buildCoachActivityFeed', () => {
    it('builds a name-resolved feed from sessions and payments', () => {
      const items = buildCoachActivityFeed(
        [{ id: 'student-1', name: 'Ava Hart' }],
        [{ id: 'session-1', studentId: 'student-1', hours: 2, date: '2026-04-12T09:00:00Z' }],
        [{ id: 'payment-1', studentId: 'student-1', amount: 150, date: '2026-04-12T08:00:00Z' }],
      );

      expect(items.map((item) => item.key)).toEqual(['session-session-1', 'payment-payment-1']);
      expect(items[0].text).toContain('Ava Hart logged a 2h session');
      expect(items[1].text).toContain('Ava Hart logged $150 payment');
    });
  });

  describe('buildFarwaStats', () => {
    it('counts upcoming deadlines, pending docs, and open action items using live field shapes', () => {
      const stats = buildFarwaStats({
        farwaStudents: [{ id: 'student-1' }, { id: 'student-2' }],
        farwaStudentIds: ['student-1', 'student-2'],
        schoolLists: [
          { studentId: 'student-1', deadline: '2026-04-18' },
          { studentId: 'student-2', deadline: '2026-05-20' },
        ],
        milestones: [
          { studentId: 'student-1', targetDate: '2026-04-20', status: 'pending' },
          { studentId: 'student-2', targetDate: '2026-04-13', status: 'completed' },
        ],
        personalStatements: [
          { studentId: 'student-1', type: 'review', status: 'reviewing' },
          { studentId: 'student-2', type: 'review', status: 'approved' },
        ],
        coachFlags: [
          { studentId: 'student-1', type: 'action_item', status: 'open' },
          { studentId: 'student-2', type: 'action_item', status: 'resolved' },
        ],
      });

      expect(stats).toEqual({
        activeStudentCount: 2,
        totalUpcoming: 2,
        pendingDocs: 1,
        unresolvedActions: 1,
      });
    });

    it('handles missing arrays safely', () => {
      expect(buildFarwaStats({ farwaStudents: undefined })).toEqual({
        activeStudentCount: 0,
        totalUpcoming: 0,
        pendingDocs: 0,
        unresolvedActions: 0,
      });
    });
  });

  describe('buildFarwaUrgentItems', () => {
    it('builds and sorts urgent items from current Farwa data shapes', () => {
      const items = buildFarwaUrgentItems({
        farwaStudentIds: ['student-1'],
        schoolLists: [{ studentId: 'student-1', schoolName: 'Marquette', deadline: '2026-04-15' }],
        milestones: [{ studentId: 'student-1', title: 'Essay polish', targetDate: '2026-04-11', status: 'pending' }],
        personalStatements: [{ studentId: 'student-1', type: 'review', status: 'submitted', title: 'PS Draft', updatedAt: '2026-04-12T09:00:00Z' }],
        coachFlags: [{ studentId: 'student-1', type: 'action_item', status: 'open', description: 'Send recommenders', dueDate: '2026-04-09' }],
        nameOf: () => 'Ava Hart',
      }, { limit: 4 });

      expect(items).toHaveLength(4);
      expect(items[0]).toMatchObject({ type: 'action-overdue', urgent: true, link: '/coach/farwa/action-items' });
      expect(items[0].label).toContain('Send recommenders');
      expect(items[1]).toMatchObject({ type: 'overdue', urgent: true, link: '/coach/farwa/progress' });
      expect(items[2]).toMatchObject({ type: 'deadline', link: '/coach/farwa/school-list' });
      expect(items[3]).toMatchObject({ type: 'doc-review', link: '/coach/farwa/doc-review' });
    });

    it('returns an empty array when there is no matching work', () => {
      expect(buildFarwaUrgentItems({ farwaStudentIds: [], nameOf: () => 'Student' })).toEqual([]);
    });
  });

  describe('buildFarwaStudentSnapshots', () => {
    it('shapes per-student snapshot cards from mixed legacy and current records', () => {
      const snapshots = buildFarwaStudentSnapshots([
        { id: 'student-1', name: 'Ava Hart' },
        { id: 'student-2', firstName: 'Leo' },
      ], {
        schoolLists: [
          { studentId: 'student-1' },
          { studentId: 'student-1' },
        ],
        milestones: [
          { studentId: 'student-1', title: 'Essay', targetDate: '2026-04-11', status: 'pending' },
          { studentId: 'student-1', title: 'Interview', targetDate: '2026-04-20', status: 'completed' },
          { studentId: 'student-2', title: 'Legacy item', dueDate: '2026-04-08', completed: true },
        ],
        cycleStages: [
          { studentId: 'student-1', aadsasOpen: 'done', verified: 'active' },
          { studentId: 'student-2', aadsasOpen: 'done', verified: 'done', submitted: 'done' },
        ],
        meetingNotes: [
          { studentId: 'student-1', date: '2026-04-10T12:00:00Z' },
        ],
      });

      expect(snapshots).toEqual([
        expect.objectContaining({
          id: 'student-1',
          name: 'Ava Hart',
          schools: 2,
          completedMilestones: 1,
          totalMilestones: 2,
          milestonePercent: 50,
          currentStage: 'Verified',
          daysSinceSession: 2,
          isAtRisk: true,
          overdueMilestones: 1,
        }),
        expect.objectContaining({
          id: 'student-2',
          name: 'Leo',
          completedMilestones: 1,
          totalMilestones: 1,
          currentStage: 'Submitted',
          lastSession: undefined,
          daysSinceSession: null,
          isAtRisk: false,
        }),
      ]);
    });
  });

  describe('buildFarwaActivityFeed', () => {
    it('aggregates recent activity using current milestone completion fields', () => {
      const items = buildFarwaActivityFeed({
        farwaStudentIds: ['student-1'],
        meetingNotes: [{ id: 'meeting-1', studentId: 'student-1', date: '2026-04-12T10:00:00Z' }],
        schoolLists: [{ id: 'school-1', studentId: 'student-1', schoolName: 'Temple', createdAt: '2026-04-12T08:00:00Z' }],
        milestones: [{ id: 'milestone-1', studentId: 'student-1', title: 'Submit app', status: 'completed', updatedAt: '2026-04-11T12:00:00Z' }],
        personalStatements: [{ id: 'doc-1', studentId: 'student-1', type: 'review', title: 'PS', status: 'reviewing', updatedAt: '2026-04-10T12:00:00Z' }],
        nameOf: () => 'Ava Hart',
      });

      expect(items.map((item) => item.key)).toEqual([
        'session-meeting-1',
        'school-school-1',
        'milestone-milestone-1',
        'doc-doc-1',
      ]);
      expect(items[2].text).toContain('completed "Submit app"');
      expect(items[3].text).toContain(`Ava Hart's "PS" moved to reviewing`);
    });
  });

  describe('buildFarwaEarnings', () => {
    it('aggregates session counts, hours, earnings, and payouts', () => {
      const earnings = buildFarwaEarnings({
        farwaStudentIds: ['student-1'],
        payments: [
          { studentId: 'student-1', amount: '100', date: '2026-04-03' },
          { studentId: 'student-1', amount: '50', date: '2026-03-25' },
          { studentId: 'student-2', amount: '999', date: '2026-04-03' },
          { studentId: 'student-1', amount: '200', date: '2026-04-04', isTeamPayout: true },
        ],
        teamPayments: [
          { payee: 'Farwa', amount: '120' },
          { payee: 'Sarah', amount: '80' },
        ],
        sessions: [
          { studentId: 'student-1', hours: 1.5, date: '2026-04-05T12:00:00Z' },
          { studentId: 'student-1', hours: 2, date: '2026-03-05T12:00:00Z' },
        ],
        meetingNotes: [
          { studentId: 'student-1', date: '2026-04-01T12:00:00Z' },
          { studentId: 'student-1', date: '2026-04-10T12:00:00Z' },
          { studentId: 'student-2', date: '2026-04-10T12:00:00Z' },
        ],
      });

      expect(earnings).toEqual({
        sessionsThisMonth: 2,
        hoursThisMonth: 1.5,
        totalEarnings: 90,
        thisMonthEarnings: 60,
        directPayouts: 120,
      });
    });
  });
});
