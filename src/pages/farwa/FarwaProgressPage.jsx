import { useState, useMemo, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { usePortal } from '../../app/providers/PortalProvider';
import { useAppCoachScope } from '../../hooks/useAppCoachScope';
import { useToast } from '../../components/Toast';

const PROGRESS_OVERVIEW_PATH = '/coach/farwa/progress';

function emptyForm() {
  return {
    title: '',
    targetDate: new Date().toISOString().slice(0, 10),
  };
}

export function FarwaProgressPage() {
  const { saveMilestone, deleteMilestone } = usePortal();
  const { activeStudents, activeMilestones } = useAppCoachScope();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();

  const selectedStudentId = searchParams.get('studentId') || '';
  const selectedStudent = useMemo(
    () => activeStudents.find((student) => student.id === selectedStudentId) || null,
    [activeStudents, selectedStudentId],
  );
  const visibleStudents = selectedStudent ? [selectedStudent] : activeStudents;

  const [expandedNotes, setExpandedNotes] = useState({});
  const [studentForms, setStudentForms] = useState({});

  const studentMilestones = useMemo(() => {
    const map = activeStudents.reduce((collection, student) => {
      collection[student.id] = [];
      return collection;
    }, {});

    activeMilestones.forEach((milestone) => {
      if (map[milestone.studentId]) {
        map[milestone.studentId].push(milestone);
      }
    });

    return map;
  }, [activeMilestones, activeStudents]);

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr + 'T12:00:00');
      return d.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: '2-digit' });
    } catch {
      return dateStr;
    }
  };

  const handleMilestoneToggle = useCallback((milestone) => {
    const newStatus = milestone.status === 'completed' ? 'pending' : 'completed';
    const completedDate = newStatus === 'completed' ? new Date().toISOString().slice(0, 10) : null;
    saveMilestone({
      ...milestone,
      status: newStatus,
      completedDate,
    });
  }, [saveMilestone]);

  const handleAddMilestone = useCallback((studentId) => {
    const form = studentForms[studentId] || emptyForm();
    if (!form.title.trim()) {
      showToast('Milestone title is required', 'warning');
      return;
    }

    saveMilestone({
      id: `MS-${Date.now()}`,
      studentId,
      title: form.title,
      category: 'General',
      targetDate: form.targetDate,
      completedDate: null,
      status: 'pending',
      notes: '',
    });

    setStudentForms({
      ...studentForms,
      [studentId]: emptyForm(),
    });
  }, [studentForms, saveMilestone]);

  const handleDeleteMilestone = useCallback((milestone) => {
    if (window.confirm(`Delete milestone "${milestone.title}"?`)) {
      deleteMilestone(milestone.id);
    }
  }, [deleteMilestone]);

  const handleNotesChange = useCallback((studentId, text) => {
    setExpandedNotes({
      ...expandedNotes,
      [studentId]: text,
    });
  }, [expandedNotes]);

  const handleNotesSave = useCallback((studentId, text) => {
    // In a real implementation, you'd save student notes separately
    // For now, we just close the edit mode
    setExpandedNotes({
      ...expandedNotes,
      [studentId]: false,
    });
  }, [expandedNotes]);

  const getProgressPercent = (studentId) => {
    const milestoneList = studentMilestones[studentId] || [];
    if (milestoneList.length === 0) return 0;
    const completed = milestoneList.filter(m => m.status === 'completed').length;
    return Math.round((completed / milestoneList.length) * 100);
  };

  const getStudentPackage = (student) => {
    return student.program || student.package || 'Standard';
  };

  return (
    <div className="fw-page">
      {/* Header */}
      <div className="fw-label">Student Progress</div>
      <h1 className="fw-title">Milestone <em>Tracking</em></h1>
      <p className="fw-subtitle">Monitor student progress toward key milestones and goals.</p>
      {selectedStudent && (
        <div className="fw-note" style={{ marginBottom: '1rem' }}>
          Viewing {selectedStudent.name}'s milestone view. <Link to={PROGRESS_OVERVIEW_PATH} className="fw-link">Show all students</Link>
        </div>
      )}

      {/* Student Cards */}
      {visibleStudents.map(student => (
        <div key={student.id} className="fw-progress-student">
          {/* Header */}
          <div className="fw-ps-header">
            <div>
              <div className="fw-ps-name">{student.name}</div>
              <div className="fw-ps-meta">{getStudentPackage(student)} · {(studentMilestones[student.id] || []).length} milestones</div>
            </div>
            <div className="fw-badge fw-badge-active">Active</div>
          </div>

          {/* Body */}
          <div className="fw-ps-body">
            {/* Progress Bar */}
            <div className="fw-progress-bar-wrap">
              <div className="fw-progress-bar-label">
                <span>Progress</span>
                <span>{getProgressPercent(student.id)}%</span>
              </div>
              <div className="fw-progress-bar">
                <div
                  className="fw-progress-fill"
                  style={{ width: `${getProgressPercent(student.id)}%` }}
                />
              </div>
            </div>

            {/* Milestones List */}
            <ul className="fw-milestone-list">
              {(studentMilestones[student.id] || []).map(milestone => (
                <li key={milestone.id} className="fw-milestone-item">
                  <input
                    type="checkbox"
                    checked={milestone.status === 'completed'}
                    onChange={() => handleMilestoneToggle(milestone)}
                    className="fw-cbox"
                  />
                  <div
                    className={`fw-milestone-text ${milestone.status === 'completed' ? 'done' : ''}`}
                  >
                    {milestone.title}
                  </div>
                  <div className="fw-milestone-date">
                    {formatDate(milestone.targetDate)}
                  </div>
                  <button
                    className="fw-milestone-del"
                    onClick={() => handleDeleteMilestone(milestone)}
                    title="Delete milestone"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>

            {/* Add Milestone Form */}
            <div className="fw-add-milestone">
              <input
                type="text"
                placeholder="Add new milestone..."
                value={(studentForms[student.id] || emptyForm()).title}
                onChange={(e) => {
                  setStudentForms({
                    ...studentForms,
                    [student.id]: {
                      ...((studentForms[student.id] || emptyForm())),
                      title: e.target.value,
                    },
                  });
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleAddMilestone(student.id);
                  }
                }}
              />
              <input
                type="date"
                value={(studentForms[student.id] || emptyForm()).targetDate}
                onChange={(e) => {
                  setStudentForms({
                    ...studentForms,
                    [student.id]: {
                      ...(studentForms[student.id] || emptyForm()),
                      targetDate: e.target.value,
                    },
                  });
                }}
              />
              <button
                className="fw-btn fw-btn-gold fw-btn-sm"
                onClick={() => handleAddMilestone(student.id)}
              >
                Add
              </button>
            </div>

            {/* Coach Notes */}
            <div style={{ marginTop: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.63rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--fw-hint)' }}>
                Coach Notes
              </label>
              <textarea
                className="fw-notes-area"
                placeholder="Add notes about this student's progress..."
                value={expandedNotes[student.id] || ''}
                onChange={(e) => handleNotesChange(student.id, e.target.value)}
              />
            </div>
          </div>
        </div>
      ))}

      {/* Empty State */}
      {visibleStudents.length === 0 && (
        <div className="fw-note">
          <strong>No students yet.</strong> Farwa's student roster will appear here once students are assigned.
        </div>
      )}
    </div>
  );
}
