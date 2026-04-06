import { useState, useMemo } from 'react';
import { usePortal } from '../../app/providers/PortalProvider';
// farwa.css is loaded globally

export function SarahStudentPortalPage() {
  const {
    currentProfile,
    students,
    milestones,
    cycleStages,
    documentStatus,
    coachSessionNotes,
    schoolLists,
    personalStatements,
  } = usePortal();

  // Get current logged-in student
  const currentStudent = useMemo(() => {
    if (!currentProfile || !students) return null;
    return students.find((s) => s.id === currentProfile.studentId);
  }, [currentProfile, students]);

  // Filter data for current student
  const studentMilestones = useMemo(
    () => milestones?.filter((m) => m.studentId === currentStudent?.id) || [],
    [milestones, currentStudent]
  );

  const studentCycleStages = useMemo(
    () => cycleStages?.filter((cs) => cs.studentId === currentStudent?.id) || [],
    [cycleStages, currentStudent]
  );

  const studentDocumentStatus = useMemo(
    () => documentStatus?.filter((ds) => ds.studentId === currentStudent?.id) || [],
    [documentStatus, currentStudent]
  );

  const studentSessionNotes = useMemo(
    () => coachSessionNotes?.filter((csn) => csn.studentId === currentStudent?.id) || [],
    [coachSessionNotes, currentStudent]
  );

  const studentSchools = useMemo(
    () => schoolLists?.filter((sl) => sl.studentId === currentStudent?.id) || [],
    [schoolLists, currentStudent]
  );

  // Calculate stats
  const milestonesCompleted = useMemo(() => {
    return studentMilestones.filter((m) => m.completed).length;
  }, [studentMilestones]);

  const documentsFinalized = useMemo(() => {
    return studentDocumentStatus.filter((ds) => ds.status === 'finalized').length;
  }, [studentDocumentStatus]);

  const currentApplicationStage = useMemo(() => {
    if (studentCycleStages.length === 0) return 'aadsasOpen';
    const stages = ['aadsasOpen', 'verified', 'submitted', 'secondaries', 'interviews'];
    const activeStages = studentCycleStages
      .filter((cs) => cs.isActive)
      .map((cs) => cs.stageName);

    for (let i = stages.length - 1; i >= 0; i--) {
      if (activeStages.includes(stages[i])) {
        return stages[i];
      }
    }
    return 'aadsasOpen';
  }, [studentCycleStages]);

  // Get last session note
  const lastSessionNote = useMemo(() => {
    if (studentSessionNotes.length === 0) return null;
    return studentSessionNotes.sort(
      (a, b) => new Date(b.dateOfSession) - new Date(a.dateOfSession)
    )[0];
  }, [studentSessionNotes]);

  // Group milestones by timeline
  const groupedMilestones = useMemo(() => {
    const now = new Date();
    const twoWeeksFromNow = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

    const upcoming = studentMilestones.filter((m) => {
      if (m.completed) return false;
      const targetDate = new Date(m.targetDate);
      return targetDate >= now && targetDate <= twoWeeksFromNow;
    });

    const later = studentMilestones.filter((m) => {
      if (m.completed) return false;
      const targetDate = new Date(m.targetDate);
      return targetDate > twoWeeksFromNow;
    });

    const completed = studentMilestones.filter((m) => m.completed);

    return { upcoming, later, completed };
  }, [studentMilestones]);

  // Get time-based greeting
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  // Format date
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  // Determine if upcoming deadlines exist
  const hasUpcomingDeadlines = groupedMilestones.upcoming.length > 0;

  // Stage display info
  const stageLabels = {
    aadsasOpen: 'AADSAS Open',
    verified: 'Verified',
    submitted: 'Submitted',
    secondaries: 'Secondaries',
    interviews: 'Interviews',
  };

  const stageOrder = ['aadsasOpen', 'verified', 'submitted', 'secondaries', 'interviews'];

  if (!currentStudent) {
    return (
      <div className="fw-page">
        <div className="fw-card">
          <p>Loading student profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fw-page">
      {/* WELCOME HEADER */}
      <div className="fw-welcome-section">
        <h1 className="fw-title">
          {getGreeting()}, {currentStudent.firstName}
        </h1>
        <p className="fw-subtitle">
          Here's where you stand on your dental school application.
        </p>
      </div>

      {/* PROGRESS OVERVIEW */}
      <div className="fw-stat-row">
        <div className="fw-stat-card">
          <div className="fw-stat-label">Milestones</div>
          <div className="fw-stat-value">
            {milestonesCompleted}/{studentMilestones.length}
          </div>
          <div className="fw-progress-bar">
            <div
              className="fw-progress-fill"
              style={{
                width: `${
                  studentMilestones.length > 0
                    ? (milestonesCompleted / studentMilestones.length) * 100
                    : 0
                }%`,
              }}
            />
          </div>
        </div>

        <div className="fw-stat-card">
          <div className="fw-stat-label">Documents</div>
          <div className="fw-stat-value">
            {documentsFinalized}/{studentDocumentStatus.length}
          </div>
          <div className="fw-progress-bar">
            <div
              className="fw-progress-fill"
              style={{
                width: `${
                  studentDocumentStatus.length > 0
                    ? (documentsFinalized / studentDocumentStatus.length) * 100
                    : 0
                }%`,
              }}
            />
          </div>
        </div>

        <div className="fw-stat-card">
          <div className="fw-stat-label">Schools</div>
          <div className="fw-stat-value">{studentSchools.length}</div>
          <div className="fw-stat-description">on your list</div>
        </div>

        <div className="fw-stat-card">
          <div className="fw-stat-label">App Stage</div>
          <div className="fw-stat-value" style={{ fontSize: '0.95em' }}>
            {stageLabels[currentApplicationStage]}
          </div>
        </div>
      </div>

      {/* APPLICATION CYCLE TRACKER */}
      <div className="fw-card">
        <h2 className="fw-label">Application Pipeline</h2>
        <div className="fw-stage-bar">
          {stageOrder.map((stage) => {
            const isCompleted = stageOrder.indexOf(stage) < stageOrder.indexOf(currentApplicationStage);
            const isActive = stage === currentApplicationStage;

            return (
              <div
                key={stage}
                className={`fw-stage ${
                  isCompleted ? 'fw-stage-done' : isActive ? 'fw-stage-active' : 'fw-stage-todo'
                }`}
              >
                <div className="fw-stage-label">{stageLabels[stage]}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* MILESTONES & TO-DO */}
      <div className="fw-card">
        <h2 className="fw-label">Milestones & To-Do</h2>

        {groupedMilestones.upcoming.length > 0 && (
          <div className="fw-milestone-section">
            <h3 className="fw-milestone-heading">Upcoming (Next 14 Days)</h3>
            <div className="fw-milestone-list">
              {groupedMilestones.upcoming.map((m) => (
                <div key={m.id} className="fw-milestone-item">
                  <div className="fw-milestone-checkbox-placeholder" />
                  <div className="fw-milestone-content">
                    <div className="fw-milestone-text">{m.description}</div>
                    <div className="fw-milestone-date">
                      Target: {formatDate(m.targetDate)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {groupedMilestones.later.length > 0 && (
          <div className="fw-milestone-section">
            <h3 className="fw-milestone-heading">Later</h3>
            <div className="fw-milestone-list">
              {groupedMilestones.later.map((m) => (
                <div key={m.id} className="fw-milestone-item">
                  <div className="fw-milestone-checkbox-placeholder" />
                  <div className="fw-milestone-content">
                    <div className="fw-milestone-text">{m.description}</div>
                    <div className="fw-milestone-date">
                      Target: {formatDate(m.targetDate)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {groupedMilestones.completed.length > 0 && (
          <div className="fw-milestone-section">
            <h3 className="fw-milestone-heading">Completed</h3>
            <div className="fw-milestone-list">
              {groupedMilestones.completed.map((m) => (
                <div key={m.id} className="fw-milestone-item fw-milestone-completed">
                  <div className="fw-milestone-checkbox-placeholder fw-milestone-checked" />
                  <div className="fw-milestone-content">
                    <div className="fw-milestone-text done">{m.description}</div>
                    <div className="fw-milestone-date">
                      Completed: {formatDate(m.completedDate || m.targetDate)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {studentMilestones.length === 0 && (
          <div className="fw-note fw-note-green">
            No milestones yet. Check back soon or reach out to your coach!
          </div>
        )}

        {milestonesCompleted === studentMilestones.length && studentMilestones.length > 0 && (
          <div className="fw-note fw-note-green">
            Excellent work! You've completed all your milestones. Keep the momentum going!
          </div>
        )}
      </div>

      {/* DOCUMENT STATUS */}
      <div className="fw-card">
        <h2 className="fw-label">Document Status</h2>
        <div className="fw-doc-items">
          {studentDocumentStatus.map((ds) => {
            const statusClass =
              ds.status === 'finalized'
                ? 'fw-ds-done'
                : ds.status === 'in_progress'
                ? 'fw-ds-progress'
                : 'fw-ds-todo';

            return (
              <div key={ds.id} className={`fw-doc-item ${statusClass}`}>
                <div className="fw-doc-name">{ds.documentType}</div>
                <div className="fw-doc-status-badge">
                  {ds.status === 'finalized' && (
                    <span className="fw-badge fw-badge-success">Finalized</span>
                  )}
                  {ds.status === 'in_progress' && (
                    <span className="fw-badge fw-badge-warning">In Progress</span>
                  )}
                  {ds.status === 'not_started' && (
                    <span className="fw-badge fw-badge-default">Not Started</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {studentDocumentStatus.length === 0 && (
          <div className="fw-note">
            No documents assigned yet. Your coach will add them soon.
          </div>
        )}
      </div>

      {/* ACTION ITEMS FROM LAST SESSION */}
      {lastSessionNote && (
        <div className="fw-card">
          <h2 className="fw-label">Latest Session Notes</h2>
          <div className="fw-session-info">
            <p className="fw-session-date">
              Last session: {formatDate(lastSessionNote.dateOfSession)}
            </p>
          </div>

          {lastSessionNote.feedback && (
            <div className="fw-session-section">
              <h3 className="fw-session-heading">Coach Feedback</h3>
              <p className="fw-session-text">{lastSessionNote.feedback}</p>
            </div>
          )}

          {lastSessionNote.deliverable && (
            <div className="fw-session-section">
              <h3 className="fw-session-heading">Next Steps</h3>
              <p className="fw-session-text">{lastSessionNote.deliverable}</p>
            </div>
          )}

          {!lastSessionNote.feedback && !lastSessionNote.deliverable && (
            <div className="fw-note">
              No notes recorded yet from your last session.
            </div>
          )}
        </div>
      )}

      {/* MY SCHOOL LIST */}
      {studentSchools.length > 0 && (
        <div className="fw-card">
          <h2 className="fw-label">My School List</h2>
          <div className="fw-school-list-table">
            <div className="fw-school-list-header">
              <div className="fw-school-col-name">School Name</div>
              <div className="fw-school-col-deadline">Deadline</div>
              <div className="fw-school-col-status">Status</div>
              <div className="fw-school-col-notes">Notes</div>
            </div>

            {studentSchools.map((school) => {
              const deadlineDate = new Date(school.applicationDeadline);
              const now = new Date();
              const isUpcoming = deadlineDate <= now.getTime() + 30 * 24 * 60 * 60 * 1000;

              return (
                <div key={school.id} className="fw-school-list-row">
                  <div className="fw-school-col-name fw-school-name">
                    {school.schoolName}
                  </div>
                  <div
                    className={`fw-school-col-deadline ${
                      isUpcoming ? 'fw-deadline-soon' : ''
                    }`}
                  >
                    {formatDate(school.applicationDeadline)}
                  </div>
                  <div className="fw-school-col-status">
                    {school.applicationStatus === 'submitted' && (
                      <span className="fw-badge fw-badge-success">Submitted</span>
                    )}
                    {school.applicationStatus === 'in_progress' && (
                      <span className="fw-badge fw-badge-warning">In Progress</span>
                    )}
                    {school.applicationStatus === 'not_started' && (
                      <span className="fw-badge fw-badge-default">Not Started</span>
                    )}
                  </div>
                  <div className="fw-school-col-notes fw-school-notes">
                    {school.notes || '—'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* QUICK LINKS */}
      <div className="fw-card fw-quick-links-card">
        <h2 className="fw-label">Quick Links</h2>
        <div className="fw-quick-links">
          <a href="/coach/sarah/ps-checker" className="fw-btn fw-btn-secondary">
            PS Checker
          </a>
          <a href="/coach/sarah/guide" className="fw-btn fw-btn-secondary">
            Session Guide
          </a>
        </div>
      </div>
    </div>
  );
}
