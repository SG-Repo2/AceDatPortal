import { useMemo } from 'react';
import { usePortal } from '../app/providers/PortalProvider';
import { COACH_SPECIALTIES } from '../config/coachProfiles';
import {
  filterRecordsByStudentIds,
  filterTeamPaymentsByCoachNames,
  getStudentMap,
} from '../utils/selectors';

function normalizeCoachNames(values) {
  return [...new Set(
    (Array.isArray(values) ? values : [values])
      .map((value) => String(value || '').trim())
      .filter(Boolean),
  )];
}

function filterStudentsByIds(students, studentIds) {
  const studentIdSet = new Set(Array.isArray(studentIds) ? studentIds : []);
  if (studentIdSet.size === 0) return [];
  return (Array.isArray(students) ? students : []).filter((student) => studentIdSet.has(student?.id));
}

export function useAppCoachScope() {
  const {
    session,
    coachProfile,
    students,
    sessions,
    meetingNotes,
    coachSessionNotes,
    payments,
    teamPayments,
    schoolLists,
    milestones,
    coachFlags,
    cycleStages,
    documentStatus,
    personalStatements,
    appCoachNames,
    appCoachingStudents,
    appCoachingStudentIds,
    myAppCoachingStudents,
    myAppCoachingStudentIds,
    farwaStudentIds,
    getStudentsForSpecialty,
    getStudentIdsForSpecialty,
    getMyStudentsForSpecialty,
    getMyStudentIdsForSpecialty,
    loading,
  } = usePortal();

  const coachName = coachProfile?.displayName || session?.name || 'Coach';
  const isMasterView = Boolean(coachProfile?.isMaster);

  const specialtyStudents = useMemo(() => {
    if (typeof getStudentsForSpecialty === 'function') {
      return getStudentsForSpecialty(COACH_SPECIALTIES.APP_COACH);
    }

    if (Array.isArray(appCoachingStudents)) {
      return appCoachingStudents;
    }

    return filterStudentsByIds(students, farwaStudentIds);
  }, [appCoachingStudents, farwaStudentIds, getStudentsForSpecialty, students]);

  const specialtyStudentIds = useMemo(() => {
    if (typeof getStudentIdsForSpecialty === 'function') {
      return getStudentIdsForSpecialty(COACH_SPECIALTIES.APP_COACH);
    }

    if (Array.isArray(appCoachingStudentIds)) {
      return appCoachingStudentIds;
    }

    return Array.isArray(farwaStudentIds) ? farwaStudentIds : [];
  }, [appCoachingStudentIds, farwaStudentIds, getStudentIdsForSpecialty]);

  const myStudents = useMemo(() => {
    if (typeof getMyStudentsForSpecialty === 'function') {
      return getMyStudentsForSpecialty(COACH_SPECIALTIES.APP_COACH);
    }

    if (Array.isArray(myAppCoachingStudents)) {
      return myAppCoachingStudents;
    }

    return specialtyStudents;
  }, [getMyStudentsForSpecialty, myAppCoachingStudents, specialtyStudents]);

  const myStudentIds = useMemo(() => {
    if (typeof getMyStudentIdsForSpecialty === 'function') {
      return getMyStudentIdsForSpecialty(COACH_SPECIALTIES.APP_COACH);
    }

    if (Array.isArray(myAppCoachingStudentIds)) {
      return myAppCoachingStudentIds;
    }

    return specialtyStudentIds;
  }, [getMyStudentIdsForSpecialty, myAppCoachingStudentIds, specialtyStudentIds]);

  const activeStudents = useMemo(() => (
    isMasterView ? specialtyStudents : myStudents
  ), [isMasterView, myStudents, specialtyStudents]);

  const activeStudentIds = useMemo(() => (
    isMasterView ? specialtyStudentIds : myStudentIds
  ), [isMasterView, myStudentIds, specialtyStudentIds]);

  const activeStudentIdSet = useMemo(() => (
    new Set(activeStudentIds)
  ), [activeStudentIds]);

  const allStudentMap = useMemo(() => (
    getStudentMap(students)
  ), [students]);

  const activeStudentMap = useMemo(() => (
    getStudentMap(activeStudents)
  ), [activeStudents]);

  const coachNames = useMemo(() => {
    const specialtyNames = normalizeCoachNames(
      Array.isArray(appCoachNames) && appCoachNames.length > 0
        ? appCoachNames
        : specialtyStudents.map((student) => student?.coach),
    );

    return isMasterView
      ? specialtyNames
      : normalizeCoachNames([coachName]);
  }, [appCoachNames, coachName, isMasterView, specialtyStudents]);

  const scopedStudentCollections = useMemo(() => {
    const scopeCollection = (records) => filterRecordsByStudentIds(records, activeStudentIdSet);

    return {
      activeSessions: scopeCollection(sessions),
      activeMeetingNotes: scopeCollection(meetingNotes),
      activeCoachSessionNotes: scopeCollection(coachSessionNotes),
      activePayments: scopeCollection(payments),
      activeSchoolLists: scopeCollection(schoolLists),
      activeMilestones: scopeCollection(milestones),
      activeCoachFlags: scopeCollection(coachFlags),
      activeCycleStages: scopeCollection(cycleStages),
      activeDocumentStatus: scopeCollection(documentStatus),
      activePersonalStatements: scopeCollection(personalStatements),
    };
  }, [
    activeStudentIdSet,
    coachSessionNotes,
    coachFlags,
    cycleStages,
    documentStatus,
    meetingNotes,
    milestones,
    payments,
    personalStatements,
    schoolLists,
    sessions,
  ]);

  const {
    activeSessions,
    activeMeetingNotes,
    activeCoachSessionNotes,
    activePayments,
    activeSchoolLists,
    activeMilestones,
    activeCoachFlags,
    activeCycleStages,
    activeDocumentStatus,
    activePersonalStatements,
  } = scopedStudentCollections;

  const activeTeamPayments = useMemo(() => (
    filterTeamPaymentsByCoachNames(teamPayments, coachNames)
  ), [coachNames, teamPayments]);

  return {
    coachName,
    coachNames,
    isMasterView,
    loading,
    activeStudents,
    activeStudentIds,
    activeStudentIdSet,
    activeStudentMap,
    activeSessions,
    activeMeetingNotes,
    activeCoachSessionNotes,
    activePayments,
    activeTeamPayments,
    activeSchoolLists,
    activeMilestones,
    activeCoachFlags,
    activeCycleStages,
    activeDocumentStatus,
    activePersonalStatements,
    allStudents: students,
    allStudentMap,
  };
}
