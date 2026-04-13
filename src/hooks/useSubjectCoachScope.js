import { useMemo } from 'react';
import { usePortal } from '../app/providers/PortalProvider';

export const SUBJECT_COACH_SECTIONS = ['PAT', 'QR'];

function includesName(payee, name) {
  return String(payee || '').toLowerCase().includes(String(name || '').trim().toLowerCase());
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
    allStudents: students,
  };
}
