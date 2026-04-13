import { useMemo } from 'react';
import { usePortal } from '../app/providers/PortalProvider';
import {
  buildFarwaActivityFeed,
  buildFarwaEarnings,
  buildFarwaStats,
  buildFarwaStudentSnapshots,
  buildFarwaUrgentItems,
  createStudentNameResolver,
} from '../utils/dashboardPresenters';

export function useDashboardData(coachName) {
  const normalizedCoachName = String(coachName || '').trim().toLowerCase();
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
    personalStatements,
    loading,
  } = usePortal();

  const farwaDashboard = useMemo(() => {
    if (normalizedCoachName !== 'farwa') return null;

    const farwaStudents = students.filter((student) => farwaStudentIds.includes(student.id));
    const nameOf = createStudentNameResolver(students);

    return {
      loading,
      farwaStudents,
      stats: buildFarwaStats({
        farwaStudents,
        farwaStudentIds,
        schoolLists,
        milestones,
        personalStatements,
        coachFlags,
      }),
      urgentItems: buildFarwaUrgentItems({
        farwaStudentIds,
        schoolLists,
        milestones,
        personalStatements,
        coachFlags,
        nameOf,
      }),
      studentSnapshots: buildFarwaStudentSnapshots(farwaStudents, {
        schoolLists,
        milestones,
        cycleStages,
        meetingNotes,
      }),
      recentActivity: buildFarwaActivityFeed({
        farwaStudentIds,
        meetingNotes,
        schoolLists,
        milestones,
        personalStatements,
        nameOf,
      }),
      earnings: buildFarwaEarnings({
        farwaStudentIds,
        payments,
        teamPayments,
        sessions,
        meetingNotes,
      }),
    };
  }, [
    normalizedCoachName,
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
    personalStatements,
    loading,
  ]);

  return farwaDashboard;
}
