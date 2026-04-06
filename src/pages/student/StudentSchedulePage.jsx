import { usePortal } from '../../app/providers/PortalProvider';
import { SchedulerPage } from '../shared/SchedulerPage';

export function StudentSchedulePage() {
  const { currentStudent } = usePortal();
  const coachName = currentStudent?.coach || 'Farwa';
  return <SchedulerPage mode="student" coachName={coachName} />;
}
