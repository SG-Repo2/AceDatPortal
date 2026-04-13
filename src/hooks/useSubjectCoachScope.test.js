import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useSubjectCoachScope } from './useSubjectCoachScope';

const usePortalMock = vi.fn();

vi.mock('../app/providers/PortalProvider', () => ({
  usePortal: () => usePortalMock(),
}));

function createStudent(id, name, coach) {
  return { id, name, coach };
}

function createPortalState(overrides = {}) {
  const allStudents = [
    createStudent('student-ava', 'Ava Hart', 'Sarah'),
    createStudent('student-ben', 'Ben Ortiz', 'Omar'),
    createStudent('student-legacy', 'Cara Lin', 'Sarah'),
  ];

  const subjectStudents = allStudents.slice(0, 2);
  const myStudents = [allStudents[0]];

  return {
    session: { name: 'Sarah', role: 'coach' },
    coachProfile: { displayName: 'Sarah', isMaster: false },
    students: allStudents,
    sessions: [
      {
        id: 'session-ava-completed',
        studentId: 'student-ava',
        studentName: 'Ava Hart',
        coach: 'Sarah',
        date: '2026-04-03',
        hours: 1.5,
        status: 'Completed',
      },
      {
        id: 'session-ava-scheduled',
        studentId: 'student-ava',
        studentName: 'Ava Hart',
        coach: 'Sarah',
        date: '2026-04-10',
        hours: 2,
        status: 'Scheduled',
      },
      {
        id: 'session-ben-completed',
        studentId: 'student-ben',
        studentName: 'Ben Ortiz',
        coach: 'Omar',
        date: '2026-04-04',
        hours: 1,
        status: 'Completed',
      },
      {
        id: 'session-legacy-completed',
        studentId: 'student-legacy',
        studentName: 'Cara Lin',
        coach: 'Sarah',
        date: '2026-04-05',
        hours: 1.25,
        status: 'Completed',
      },
      {
        id: 'session-other-coach',
        studentId: 'student-legacy',
        studentName: 'Cara Lin',
        coach: 'Taylor',
        date: '2026-04-06',
        hours: 3,
        status: 'Completed',
      },
    ],
    mqlEntries: [
      { id: 'mql-ava-pat', studentId: 'student-ava', section: 'PAT' },
      { id: 'mql-ava-qr', studentId: 'student-ava', section: 'QR' },
      { id: 'mql-ava-rc', studentId: 'student-ava', section: 'RC' },
      { id: 'mql-ben-qr', studentId: 'student-ben', section: 'QR' },
      { id: 'mql-legacy-pat', studentId: 'student-legacy', section: 'PAT' },
    ],
    teamPayments: [
      { id: 'payment-sarah-bonus', payee: 'Coach Sarah bonus', date: '2026-04-01', amount: 80 },
      { id: 'payment-omar', payee: 'Omar payout', date: '2026-04-04', amount: 100 },
      { id: 'payment-sarah', payee: 'Sarah payout', date: '2026-04-05', amount: 120 },
      { id: 'payment-other', payee: 'Taylor payout', date: '2026-04-06', amount: 200 },
    ],
    mySubjectCoachingStudents: myStudents,
    mySubjectCoachingStudentIds: myStudents.map((student) => student.id),
    subjectCoachingStudents: subjectStudents,
    subjectCoachingStudentIds: subjectStudents.map((student) => student.id),
    subjectCoachNames: ['Sarah', 'Omar'],
    loading: false,
    ...overrides,
  };
}

describe('useSubjectCoachScope', () => {
  beforeEach(() => {
    usePortalMock.mockReset();
  });

  it('returns the assigned subject-coach scope with shared aggregates for non-master coaches', () => {
    usePortalMock.mockReturnValue(createPortalState());

    const { result } = renderHook(() => useSubjectCoachScope());

    expect(result.current.coachName).toBe('Sarah');
    expect(result.current.isMasterView).toBe(false);
    expect(result.current.activeStudentIds).toEqual(['student-ava']);
    expect(result.current.activeStudents.map((student) => student.name)).toEqual(['Ava Hart']);
    expect(result.current.activeSessions.map((session) => session.id)).toEqual([
      'session-ava-completed',
      'session-ava-scheduled',
      'session-legacy-completed',
    ]);
    expect(result.current.activeMqlEntries.map((entry) => entry.id)).toEqual([
      'mql-ava-pat',
      'mql-ava-qr',
    ]);
    expect(result.current.activePayments.map((payment) => payment.id)).toEqual([
      'payment-sarah',
      'payment-sarah-bonus',
    ]);
    expect(result.current.totalHours).toBe(2.75);
    expect(result.current.totalEarned).toBe(200);

    expect(Object.keys(result.current.studentStats)).toEqual(['student-ava']);
    expect(result.current.studentStats['student-ava']).toMatchObject({
      name: 'Ava Hart',
      sessions: 2,
      hours: 1.5,
      mqlPAT: 1,
      mqlQR: 1,
    });
    expect(result.current.studentStats['student-ava'].lastSession?.getTime()).toBe(new Date('2026-04-10').getTime());
  });

  it('expands to all subject-coach data for master view while preserving aggregate semantics', () => {
    usePortalMock.mockReturnValue(createPortalState({
      session: { name: 'Thomas', role: 'coach' },
      coachProfile: { displayName: 'Thomas', isMaster: true },
      mySubjectCoachingStudents: [],
      mySubjectCoachingStudentIds: [],
    }));

    const { result } = renderHook(() => useSubjectCoachScope());

    expect(result.current.coachName).toBe('Thomas');
    expect(result.current.isMasterView).toBe(true);
    expect(result.current.activeStudentIds).toEqual(['student-ava', 'student-ben']);
    expect(result.current.activeStudents.map((student) => student.name)).toEqual(['Ava Hart', 'Ben Ortiz']);
    expect(result.current.activeSessions.map((session) => session.id)).toEqual([
      'session-ava-completed',
      'session-ava-scheduled',
      'session-ben-completed',
      'session-legacy-completed',
    ]);
    expect(result.current.activeMqlEntries.map((entry) => entry.id)).toEqual([
      'mql-ava-pat',
      'mql-ava-qr',
      'mql-ben-qr',
    ]);
    expect(result.current.activePayments.map((payment) => payment.id)).toEqual([
      'payment-sarah',
      'payment-omar',
      'payment-sarah-bonus',
    ]);
    expect(result.current.totalHours).toBe(3.75);
    expect(result.current.totalEarned).toBe(300);
    expect(result.current.studentStats['student-ava']).toMatchObject({
      sessions: 2,
      hours: 1.5,
      mqlPAT: 1,
      mqlQR: 1,
    });
    expect(result.current.studentStats['student-ben']).toMatchObject({
      sessions: 1,
      hours: 1,
      mqlPAT: 0,
      mqlQR: 1,
    });
  });

  it('keeps coach-name-matched sessions in scope without folding unmapped students into studentStats', () => {
    usePortalMock.mockReturnValue(createPortalState());

    const { result } = renderHook(() => useSubjectCoachScope());

    expect(result.current.activeSessions.map((session) => session.studentId)).toContain('student-legacy');
    expect(result.current.studentStats['student-legacy']).toBeUndefined();
  });
});
