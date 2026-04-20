import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAppCoachScope } from './useAppCoachScope';

const usePortalMock = vi.fn();

vi.mock('../app/providers/PortalProvider', () => ({
  usePortal: () => usePortalMock(),
}));

function createStudent(id, name, coach) {
  return { id, name, coach };
}

function createPortalState(overrides = {}) {
  const allStudents = [
    createStudent('student-farwa', 'Ava Hart', 'Farwa'),
    createStudent('student-nadia', 'Jules Kim', 'Nadia'),
    createStudent('student-sarah', 'PAT Student', 'Sarah'),
  ];

  const appStudents = allStudents.slice(0, 2);
  const myStudents = [allStudents[1]];

  return {
    session: { name: 'Nadia', role: 'coach' },
    coachProfile: { displayName: 'Nadia', isMaster: false },
    students: allStudents,
    sessions: [
      { id: 'session-1', studentId: 'student-nadia', date: '2026-04-03', hours: 1.5 },
      { id: 'session-2', studentId: 'student-farwa', date: '2026-04-02', hours: 1 },
      { id: 'session-3', studentId: 'student-sarah', date: '2026-04-01', hours: 1 },
    ],
    meetingNotes: [
      { id: 'note-1', studentId: 'student-nadia', date: '2026-04-03' },
      { id: 'note-2', studentId: 'student-farwa', date: '2026-04-02' },
    ],
    coachSessionNotes: [
      { id: 'coach-note-1', studentId: 'student-nadia', date: '2026-04-03', deliverable: 'Finalize list' },
      { id: 'coach-note-2', studentId: 'student-farwa', date: '2026-04-02', deliverable: 'Polish draft' },
    ],
    payments: [
      { id: 'payment-1', studentId: 'student-nadia', date: '2026-04-03', amount: 200 },
      { id: 'payment-2', studentId: 'student-farwa', date: '2026-04-02', amount: 180 },
    ],
    teamPayments: [
      { id: 'team-1', payee: 'Nadia payout', date: '2026-04-03', amount: 120 },
      { id: 'team-2', payee: 'Farwa payout', date: '2026-04-02', amount: 100 },
      { id: 'team-3', payee: 'Coach Nadia bonus', date: '2026-04-01', amount: 80 },
    ],
    schoolLists: [
      { id: 'school-1', studentId: 'student-nadia', schoolName: 'UIC' },
      { id: 'school-2', studentId: 'student-farwa', schoolName: 'Marquette' },
    ],
    milestones: [
      { id: 'milestone-1', studentId: 'student-nadia', title: 'Essay Draft' },
      { id: 'milestone-2', studentId: 'student-farwa', title: 'Recommendations' },
    ],
    coachFlags: [
      { id: 'flag-1', studentId: 'student-nadia', type: 'action_item' },
      { id: 'flag-2', studentId: 'student-farwa', type: 'action_item' },
    ],
    cycleStages: [
      { id: 'cycle-1', studentId: 'student-nadia', submitted: 'done' },
      { id: 'cycle-2', studentId: 'student-farwa', submitted: 'active' },
    ],
    documentStatus: [
      { id: 'doc-1', studentId: 'student-nadia', documentType: 'Resume', status: 'completed' },
      { id: 'doc-2', studentId: 'student-farwa', documentType: 'Resume', status: 'submitted' },
    ],
    personalStatements: [
      { id: 'ps-1', studentId: 'student-nadia', type: 'review', status: 'submitted' },
      { id: 'ps-2', studentId: 'student-farwa', type: 'review', status: 'reviewing' },
    ],
    appCoachNames: ['Farwa', 'Nadia'],
    appCoachingStudents: appStudents,
    appCoachingStudentIds: appStudents.map((student) => student.id),
    myAppCoachingStudents: myStudents,
    myAppCoachingStudentIds: myStudents.map((student) => student.id),
    farwaStudentIds: appStudents.map((student) => student.id),
    getStudentsForSpecialty: vi.fn(() => appStudents),
    getStudentIdsForSpecialty: vi.fn(() => appStudents.map((student) => student.id)),
    getMyStudentsForSpecialty: vi.fn(() => myStudents),
    getMyStudentIdsForSpecialty: vi.fn(() => myStudents.map((student) => student.id)),
    loading: false,
    ...overrides,
  };
}

function expectScopedCollectionIds(scope, expectedIdsByCollection) {
  Object.entries(expectedIdsByCollection).forEach(([key, ids]) => {
    expect(scope[key].map((record) => record.id)).toEqual(ids);
  });
}

describe('useAppCoachScope', () => {
  beforeEach(() => {
    usePortalMock.mockReset();
  });

  it('returns only the assigned app-coach read scope for non-master coaches', () => {
    usePortalMock.mockReturnValue(createPortalState());

    const { result } = renderHook(() => useAppCoachScope());

    expect(result.current.coachName).toBe('Nadia');
    expect(result.current.isMasterView).toBe(false);
    expect(result.current.activeStudentIds).toEqual(['student-nadia']);
    expect(result.current.activeStudents.map((student) => student.name)).toEqual(['Jules Kim']);
    expectScopedCollectionIds(result.current, {
      activeSessions: ['session-1'],
      activeMeetingNotes: ['note-1'],
      activeCoachSessionNotes: ['coach-note-1'],
      activePayments: ['payment-1'],
      activeSchoolLists: ['school-1'],
      activeMilestones: ['milestone-1'],
      activeCoachFlags: ['flag-1'],
      activeCycleStages: ['cycle-1'],
      activeDocumentStatus: ['doc-1'],
      activePersonalStatements: ['ps-1'],
    });
    expect(result.current.activeTeamPayments.map((payment) => payment.id)).toEqual(['team-1', 'team-3']);
  });

  it('expands to all app-coach data for master view', () => {
    usePortalMock.mockReturnValue(createPortalState({
      session: { name: 'Thomas', role: 'coach' },
      coachProfile: { displayName: 'Thomas', isMaster: true },
      myAppCoachingStudents: [],
      myAppCoachingStudentIds: [],
    }));

    const { result } = renderHook(() => useAppCoachScope());

    expect(result.current.isMasterView).toBe(true);
    expect(result.current.coachNames).toEqual(['Farwa', 'Nadia']);
    expect(result.current.activeStudentIds).toEqual(['student-farwa', 'student-nadia']);
    expectScopedCollectionIds(result.current, {
      activeSessions: ['session-1', 'session-2'],
      activeMeetingNotes: ['note-1', 'note-2'],
      activeCoachSessionNotes: ['coach-note-1', 'coach-note-2'],
      activePayments: ['payment-1', 'payment-2'],
      activeSchoolLists: ['school-1', 'school-2'],
      activeMilestones: ['milestone-1', 'milestone-2'],
      activeCoachFlags: ['flag-1', 'flag-2'],
      activeCycleStages: ['cycle-1', 'cycle-2'],
      activeDocumentStatus: ['doc-1', 'doc-2'],
      activePersonalStatements: ['ps-1', 'ps-2'],
    });
    expect(result.current.activeTeamPayments.map((payment) => payment.id)).toEqual(['team-1', 'team-2', 'team-3']);
  });

  it('falls back to legacy app-coach ids when specialty helpers are unavailable', () => {
    usePortalMock.mockReturnValue(createPortalState({
      appCoachingStudents: undefined,
      appCoachingStudentIds: undefined,
      myAppCoachingStudents: undefined,
      myAppCoachingStudentIds: undefined,
      getStudentsForSpecialty: undefined,
      getStudentIdsForSpecialty: undefined,
      getMyStudentsForSpecialty: undefined,
      getMyStudentIdsForSpecialty: undefined,
      farwaStudentIds: ['student-farwa'],
      coachProfile: { displayName: 'Farwa', isMaster: false },
      session: { name: 'Farwa', role: 'coach' },
    }));

    const { result } = renderHook(() => useAppCoachScope());

    expect(result.current.activeStudentIds).toEqual(['student-farwa']);
    expect(result.current.activeStudents.map((student) => student.name)).toEqual(['Ava Hart']);
  });
});
