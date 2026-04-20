import { useMemo } from 'react';
import { usePortal } from '../app/providers/PortalProvider';
import { isSessionCountedForUsage, sumDeliveredHours, sumPaymentAmounts } from '../utils/selectors';

export const SUBJECT_COACH_SECTIONS = ['PAT', 'QR'];

function includesName(payee, name) {
  return String(payee || '').toLowerCase().includes(String(name || '').trim().toLowerCase());
}

/**
 * Build per-student stats for subject coaching pages.
 * Returns { [studentId]: { name, sessions, hours, mqlPAT, mqlQR, lastSession } }
 */
export function buildStudentStats(students, sessions, mqlEntries) {
  const map = {};
  (Array.isArray(students) ? students : []).forEach((student) => {
    map[student.id] = { name: student.name, sessions: 0, hours: 0, mqlPAT: 0, mqlQR: 0, lastSession: null };
  });
  (Array.isArray(sessions) ? sessions : []).forEach((session) => {
    if (!map[session.studentId]) return;
    map[session.studentId].sessions += 1;
    if (isSessionCountedForUsage(session)) map[session.studentId].hours += Number(session.hours) || 0;
    const date = new Date(session.date || 0);
    if (!map[session.studentId].lastSession || date > map[session.studentId].lastSession) {
      map[session.studentId].lastSession = date;
    }
  });
  (Array.isArray(mqlEntries) ? mqlEntries : []).forEach((entry) => {
    if (!map[entry.studentId]) return;
    if (entry.section === 'PAT') map[entry.studentId].mqlPAT += 1;
    if (entry.section === 'QR') map[entry.studentId].mqlQR += 1;
  });
  return map;
}

export function useSubjectCoachScope() {
  const {
    session,
    coachProfile,
    students,
    sessions,
    mqlEntries,
    teamPayments,
    mySubjectCoachingStudents,
    mySubjectCoachingStudentIds,
    subjectCoachingStudents,
    subjectCoachingStudentIds,
    subjectCoachNames,
    loading,
  } = usePortal();

  const coachName = coachProfile?.displayName || session?.name || 'Coach';
  const isMasterView = Boolean(coachProfile?.isMaster);

  const activeStudents = useMemo(() => (
    isMasterView ? subjectCoachingStudents : mySubjectCoachingStudents
  ), [isMasterView, mySubjectCoachingStudents, subjectCoachingStudents]);

  const activeStudentIds = useMemo(() => (
    isMasterView ? subjectCoachingStudentIds : mySubjectCoachingStudentIds
  ), [isMasterView, mySubjectCoachingStudentIds, subjectCoachingStudentIds]);

  const activeStudentIdSet = useMemo(() => (
    new Set(activeStudentIds)
  ), [activeStudentIds]);

  const coachNameSet = useMemo(() => (
    new Set((isMasterView ? subjectCoachNames : [coachName]).map((name) => String(name || '').trim()))
  ), [coachName, isMasterView, subjectCoachNames]);

  const activeSessions = useMemo(() => (
    sessions.filter((entry) => (
      activeStudentIdSet.has(entry.studentId)
      || [...coachNameSet].some((name) => includesName(entry.coach, name))
    ))
  ), [activeStudentIdSet, coachNameSet, sessions]);

  const activeMqlEntries = useMemo(() => (
    mqlEntries.filter((entry) => (
      activeStudentIdSet.has(entry.studentId)
      && SUBJECT_COACH_SECTIONS.includes(entry.section)
    ))
  ), [activeStudentIdSet, mqlEntries]);

  const activePayments = useMemo(() => (
    [...teamPayments.filter((payment) => (
      [...coachNameSet].some((name) => includesName(payment.payee, name))
    ))].sort((left, right) => new Date(right.date || 0) - new Date(left.date || 0))
  ), [coachNameSet, teamPayments]);

  const totalHours = useMemo(() => sumDeliveredHours(activeSessions), [activeSessions]);
  const totalEarned = useMemo(() => sumPaymentAmounts(activePayments), [activePayments]);
  const studentStats = useMemo(
    () => buildStudentStats(activeStudents, activeSessions, activeMqlEntries),
    [activeStudents, activeSessions, activeMqlEntries],
  );

  return {
    coachName,
    isMasterView,
    loading,
    activeStudents,
    activeStudentIds,
    activeStudentIdSet,
    activeSessions,
    activeMqlEntries,
    activePayments,
    totalHours,
    totalEarned,
    studentStats,
    allStudents: students,
  };
}
