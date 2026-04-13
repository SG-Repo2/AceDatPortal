import { useMemo } from 'react';
import { usePortal } from '../app/providers/PortalProvider';
import { COACH_SPECIALTIES } from '../config/coachProfiles';
import {
  buildFarwaActivityFeed,
  buildFarwaEarnings,
  buildFarwaStats,
  buildFarwaStudentSnapshots,
  buildFarwaUrgentItems,
  createStudentNameResolver,
} from '../utils/dashboardPresenters';

export function useDashboardData(config) {
  const options = typeof config === 'string'
    ? {
        specialty: String(config).trim().toLowerCase() === 'farwa'
          ? COACH_SPECIALTIES.APP_COACH
          : null,
      }
    : (config || {});

  const {
    students,
    coachProfile,
    farwaStudentIds,
    appCoachingStudents,
    appCoachingStudentIds,
    myAppCoachingStudents,
    myAppCoachingStudentIds,
    sessions,
    meetingNotes,
    payments,
    teamPayments,
    schoolLists,
    milestones,
    coachFlags,
    cycleStages,
    personalStatements,
    loading,
  } = usePortal();

  const scopedStudents = useMemo(() => {
    if (options.specialty !== COACH_SPECIALTIES.APP_COACH) return [];
    if (coachProfile?.isMaster) return appCoachingStudents;
    if ((myAppCoachingStudents || []).length > 0) return myAppCoachingStudents;
    return students.filter((student) => farwaStudentIds.includes(student.id));
  }, [
    options.specialty,
    coachProfile,
    appCoachingStudents,
    myAppCoachingStudents,
    students,
    farwaStudentIds,
  ]);

  const scopedStudentIds = useMemo(() => {
    if (options.specialty !== COACH_SPECIALTIES.APP_COACH) return [];
    if (coachProfile?.isMaster) return appCoachingStudentIds;
    if ((myAppCoachingStudentIds || []).length > 0) return myAppCoachingStudentIds;
    return farwaStudentIds;
  }, [
    options.specialty,
    coachProfile,
    appCoachingStudentIds,
    myAppCoachingStudentIds,
    farwaStudentIds,
  ]);

  const specialtyDashboard = useMemo(() => {
    if (options.specialty !== COACH_SPECIALTIES.APP_COACH) return null;

    const nameOf = createStudentNameResolver(students);

    return {
      loading,
      farwaStudents: scopedStudents,
      stats: buildFarwaStats({
        farwaStudents: scopedStudents,
        farwaStudentIds: scopedStudentIds,
        schoolLists,
        milestones,
        personalStatements,
        coachFlags,
      }),
      urgentItems: buildFarwaUrgentItems({
        farwaStudentIds: scopedStudentIds,
        schoolLists,
        milestones,
        personalStatements,
        coachFlags,
        nameOf,
      }),
      studentSnapshots: buildFarwaStudentSnapshots(scopedStudents, {
        schoolLists,
        milestones,
        cycleStages,
        meetingNotes,
      }),
      recentActivity: buildFarwaActivityFeed({
        farwaStudentIds: scopedStudentIds,
        meetingNotes,
        schoolLists,
        milestones,
        personalStatements,
        nameOf,
      }),
      earnings: buildFarwaEarnings({
        farwaStudentIds: scopedStudentIds,
        payments,
        teamPayments,
        sessions,
        meetingNotes,
      }),
    };
  }, [
    options.specialty,
    students,
    scopedStudents,
    scopedStudentIds,
    sessions,
    meetingNotes,
    payments,
    teamPayments,
    schoolLists,
    milestones,
    coachFlags,
    cycleStages,
    personalStatements,
    loading,
  ]);

  return specialtyDashboard;
}
