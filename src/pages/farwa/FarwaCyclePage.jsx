import { useState, useMemo, useCallback } from 'react';
import { usePortal } from '../../app/providers/PortalProvider';

const STAGES = ['AADSAS Open', 'Verified', 'Submitted', 'Secondaries', 'Interviews'];
const LS_KEY = 'acethedat_farwa_cycle';

export function FarwaCyclePage() {
  const { students, farwaStudentIds, milestones, saveMilestone } = usePortal();
  const [stageStates, setStageStates] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(LS_KEY)) || {};
    } catch {
      return {};
    }
  });

  // Get farwa students
  const farwaStudents = useMemo(() => {
    return students.filter(s => farwaStudentIds.includes(s.id));
  }, [students, farwaStudentIds]);

  // Determine stage status for a given student
  const getStageStatuses = useCallback((studentId) => {
    // Check if we have stored states in localStorage
    const stored = stageStates[studentId];
    if (stored && Array.isArray(stored)) {
      return stored;
    }

    // Otherwise, derive from milestones
    const studentMilestones = milestones.filter(m => m.studentId === studentId);
    const statusMap = {};

    STAGES.forEach(stage => {
      // Check if milestone exists and is completed
      const milestone = studentMilestones.find(
        m => m.category === stage || m.title.includes(stage)
      );
      if (milestone && milestone.status === 'completed') {
        statusMap[stage] = 'done';
      } else {
        statusMap[stage] = 'todo';
      }
    });

    // Set first non-done stage to active, if all are done, first is active
    const firstTodo = STAGES.find(stage => statusMap[stage] !== 'done');
    if (firstTodo) {
      statusMap[firstTodo] = 'active';
    } else {
      statusMap[STAGES[0]] = 'active';
    }

    return STAGES.map(stage => statusMap[stage]);
  }, [stageStates, milestones]);

  // Handle stage click - cycle through states
  const handleStageClick = useCallback((studentId, stageIndex) => {
    setStageStates(prev => {
      const updated = { ...prev };
      const current = getStageStatuses(studentId);
      const newStates = [...current];
      const currentStatus = newStates[stageIndex];

      // Cycle: todo → active → done → todo
      if (currentStatus === 'todo') {
        newStates[stageIndex] = 'active';
      } else if (currentStatus === 'active') {
        newStates[stageIndex] = 'done';
      } else {
        newStates[stageIndex] = 'todo';
      }

      updated[studentId] = newStates;
      localStorage.setItem(LS_KEY, JSON.stringify(updated));

      // Save milestone if transitioning to/from done
      const stage = STAGES[stageIndex];
      if (newStates[stageIndex] === 'done') {
        saveMilestone({
          studentId,
          title: stage,
          category: stage,
          status: 'completed',
          completedDate: new Date().toISOString().split('T')[0]
        });
      }

      return updated;
    });
  }, [getStageStatuses, saveMilestone]);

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
                {STAGES.map((stage, idx) => (
                  <button
                    key={stage}
                    onClick={() => handleStageClick(student.id, idx)}
                    className={`fw-stage fw-stage-${statuses[idx]}`}
                    type="button"
                    title={`Click to cycle: ${stage}`}
                  >
                    {stage}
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
