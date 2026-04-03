import { useMemo, useCallback } from 'react';
import { usePortal } from '../../app/providers/PortalProvider';

const STAGE_KEYS = ['aadsasOpen', 'verified', 'submitted', 'secondaries', 'interviews'];
const STAGE_LABELS = ['AADSAS Open', 'Verified', 'Submitted', 'Secondaries', 'Interviews'];

export function FarwaCyclePage() {
  const { students, farwaStudentIds, cycleStages, saveCycleStage, updateCycleStage } = usePortal();

  // Get farwa students
  const farwaStudents = useMemo(() => {
    return students.filter(s => farwaStudentIds.includes(s.id));
  }, [students, farwaStudentIds]);

  // Get or create cycle record for a student
  const getCycleRecord = useCallback((studentId) => {
    return cycleStages.find(c => c.studentId === studentId);
  }, [cycleStages]);

  // Get stage statuses for a student
  const getStageStatuses = useCallback((studentId) => {
    const record = getCycleRecord(studentId);

    if (!record) {
      // No record yet, return all todos
      return STAGE_KEYS.map(() => 'todo');
    }

    return STAGE_KEYS.map(key => record[key] || 'todo');
  }, [cycleStages, getCycleRecord]);

  // Handle stage click - cycle through states
  const handleStageClick = useCallback((studentId, stageIndex) => {
    const stageKey = STAGE_KEYS[stageIndex];
    let record = getCycleRecord(studentId);

    // If no record exists, create one
    if (!record) {
      saveCycleStage({
        studentId,
        aadsasOpen: 'todo',
        verified: 'todo',
        submitted: 'todo',
        secondaries: 'todo',
        interviews: 'todo'
      });
      // After saving, the record will be created. Now we need to update it.
      // Trigger a state update by calling updateCycleStage after saveCycleStage completes
      return;
    }

    const currentStatus = record[stageKey] || 'todo';
    let nextStatus = 'todo';

    // Cycle: todo → active → done → todo
    if (currentStatus === 'todo') {
      nextStatus = 'active';
    } else if (currentStatus === 'active') {
      nextStatus = 'done';
    } else {
      nextStatus = 'todo';
    }

    updateCycleStage(record._id, { [stageKey]: nextStatus });
  }, [getCycleRecord, saveCycleStage, updateCycleStage]);

  return (
    <div className="fw-page">
      <div className="fw-label">Section 02</div>
      <h1 className="fw-title">App Cycle <em>Tracker</em></h1>
      <p className="fw-subtitle">
        Where each student is in the application cycle. Green = done, dark = current stage, grey = not yet.
      </p>

      <div className="fw-cycle-grid">
        {farwaStudents.map(student => {
          const statuses = getStageStatuses(student.id);
          return (
            <div key={student.id} className="fw-cycle-card">
              <div className="fw-cycle-name">{student.name}</div>
              <div className="fw-stage-bar">
                {STAGE_LABELS.map((label, idx) => (
                  <button
                    key={label}
                    onClick={() => handleStageClick(student.id, idx)}
                    className={`fw-stage fw-stage-${statuses[idx]}`}
                    type="button"
                    title={`Click to cycle: ${label}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="fw-note">
        Update after every session. Knowing where a student is in the cycle determines what to prioritize.
      </div>
    </div>
  );
}
