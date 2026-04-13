import { useMemo } from 'react';
import { COACH_SPECIALTIES } from '../config/coachProfiles';
import { useAppCoachScope } from './useAppCoachScope';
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
    coachNames,
    loading,
    activeStudents,
    activeStudentIds,
    activeSessions,
    activeMeetingNotes,
    activePayments,
    activeTeamPayments,
    activeSchoolLists,
    activeMilestones,
    activeCoachFlags,
    activeCycleStages,
    activePersonalStatements,
  } = useAppCoachScope();

  const specialtyDashboard = useMemo(() => {
    if (options.specialty !== COACH_SPECIALTIES.APP_COACH) return null;

    const nameOf = createStudentNameResolver(activeStudents);

    return {
      loading,
      farwaStudents: activeStudents,
      stats: buildFarwaStats({
        farwaStudents: activeStudents,
        farwaStudentIds: activeStudentIds,
        schoolLists: activeSchoolLists,
        milestones: activeMilestones,
        personalStatements: activePersonalStatements,
        coachFlags: activeCoachFlags,
      }),
      urgentItems: buildFarwaUrgentItems({
        farwaStudentIds: activeStudentIds,
        schoolLists: activeSchoolLists,
        milestones: activeMilestones,
        personalStatements: activePersonalStatements,
        coachFlags: activeCoachFlags,
        nameOf,
      }),
      studentSnapshots: buildFarwaStudentSnapshots(activeStudents, {
        schoolLists: activeSchoolLists,
        milestones: activeMilestones,
        cycleStages: activeCycleStages,
        meetingNotes: activeMeetingNotes,
      }),
      recentActivity: buildFarwaActivityFeed({
        farwaStudentIds: activeStudentIds,
        meetingNotes: activeMeetingNotes,
        schoolLists: activeSchoolLists,
        milestones: activeMilestones,
        personalStatements: activePersonalStatements,
        nameOf,
      }),
      earnings: buildFarwaEarnings({
        farwaStudentIds: activeStudentIds,
        payments: activePayments,
        teamPayments: activeTeamPayments,
        sessions: activeSessions,
        meetingNotes: activeMeetingNotes,
        coachNames,
      }),
    };
  }, [
    options.specialty,
    coachNames,
    activeStudents,
    activeStudentIds,
    activeSessions,
    activeMeetingNotes,
    activePayments,
    activeTeamPayments,
    activeSchoolLists,
    activeMilestones,
    activeCoachFlags,
    activeCycleStages,
    activePersonalStatements,
    loading,
  ]);

  return specialtyDashboard;
}
