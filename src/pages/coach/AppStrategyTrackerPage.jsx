import React, { useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { usePortal } from '../../app/providers/PortalProvider';
import { getSchoolById } from '../../data/dentalSchoolDatabase';
import {
  School,
  CheckCircle,
  Circle,
  Clock,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Edit3,
  Plus,
  Filter,
  GripVertical,
  Trash2,
  X,
} from 'lucide-react';
import './AppStrategyTrackerPage.css';

const PIPELINE_STAGES = [
  { id: 'aadsas', label: 'AADSAS', field: 'aadsasSubmitted' },
  { id: 'supp-received', label: 'Supp Recv', field: 'suppReceived' },
  { id: 'supp-submitted', label: 'Supp Sub', field: 'suppSubmitted' },
  { id: 'fee-paid', label: 'Fee Paid', field: 'feePaid' },
  { id: 'letters', label: 'Letters', field: 'lettersComplete' },
  { id: 'prereqs', label: 'Prereqs', field: 'prereqsComplete' },
  { id: 'interview', label: 'Interview', field: 'interviewCompleted' },
  { id: 'decision', label: 'Decision', field: 'decisionReceived' },
];

const BUCKET_OPTIONS = [
  { value: 'Reach', label: 'Reach', color: 'fw-badge-partial' },
  { value: 'Target', label: 'Target', color: 'fw-badge-active' },
  { value: 'Safer', label: 'Safer', color: 'fw-badge-done' },
  { value: 'Mission Fit', label: 'Mission Fit', color: 'fw-badge-active' },
  { value: 'Strategic Wildcard', label: 'Wildcard', color: 'fw-badge-partial' },
];

const DECISION_OPTIONS = [
  { value: 'pending', label: 'Pending', badge: 'fw-badge-done' },
  { value: 'accepted', label: 'Accepted', badge: 'fw-badge-active' },
  { value: 'waitlisted', label: 'Waitlisted', badge: 'fw-badge-partial' },
  { value: 'rejected', label: 'Rejected', badge: 'fw-badge-unpaid' },
  { value: 'withdrawn', label: 'Withdrawn', badge: 'fw-badge-done' },
];

export function AppStrategyTrackerPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { students, appTracker, saveAppTrackerEntry, updateAppTrackerEntry, removeAppTrackerEntry, currentStudent } = usePortal();

  const studentId = searchParams.get('student') || currentStudent?.id;
  const student = students.find(s => s.id === studentId);
  const trackerEntries = useMemo(
    () => appTracker.filter(entry => entry.studentId === studentId).sort((a, b) => (a.priorityRank || 0) - (b.priorityRank || 0)),
    [appTracker, studentId]
  );

  const [expandedSchools, setExpandedSchools] = useState({});
  const [filterMode, setFilterMode] = useState('all');
  const [sortBy, setSortBy] = useState('priority');
  const [showAddSchool, setShowAddSchool] = useState(false);
  const [draggedEntry, setDraggedEntry] = useState(null);

  // Calculate summary stats
  const stats = useMemo(() => {
    const total = trackerEntries.length;
    const submitted = trackerEntries.filter(e => e.aadsasSubmitted).length;
    const interviews = trackerEntries.filter(e => e.interviewCompleted).length;
    const decisions = trackerEntries.filter(e => e.decision && e.decision !== 'pending').length;
    return { total, submitted, interviews, decisions };
  }, [trackerEntries]);

  // Calculate pipeline counts
  const pipelineStats = useMemo(() => {
    return {
      aadsas: trackerEntries.filter(e => e.aadsasSubmitted).length,
      supplementals: trackerEntries.filter(e => e.suppSubmitted).length,
      underReview: trackerEntries.filter(e => e.suppSubmitted && !e.interviewCompleted && (!e.decision || e.decision === 'pending')).length,
      interviews: trackerEntries.filter(e => e.interviewCompleted).length,
      decisions: trackerEntries.filter(e => e.decision && e.decision !== 'pending').length,
    };
  }, [trackerEntries]);

  // Filter entries
  const filteredEntries = useMemo(() => {
    let result = [...trackerEntries];

    if (filterMode === 'active') {
      result = result.filter(e => e.applying);
    } else if (filterMode === 'needs-attention') {
      result = result.filter(e => {
        const isIncomplete = !e.aadsasSubmitted || !e.suppSubmitted || !e.interviewCompleted;
        return isIncomplete && e.applying;
      });
    }

    if (sortBy === 'priority') {
      result.sort((a, b) => (a.priorityRank || 0) - (b.priorityRank || 0));
    } else if (sortBy === 'name') {
      result.sort((a, b) => (a.schoolName || '').localeCompare(b.schoolName || ''));
    } else if (sortBy === 'decision') {
      const decisionOrder = { accepted: 0, waitlisted: 1, pending: 2, rejected: 3, withdrawn: 4 };
      result.sort((a, b) => (decisionOrder[a.decision] || 5) - (decisionOrder[b.decision] || 5));
    }

    return result;
  }, [trackerEntries, filterMode, sortBy]);

  const handleToggleExpand = (entryId) => {
    setExpandedSchools(prev => ({
      ...prev,
      [entryId]: !prev[entryId],
    }));
  };

  const handleFieldChange = (entryId, fieldName, value) => {
    const entry = trackerEntries.find(e => e.id === entryId);
    if (!entry) return;

    updateAppTrackerEntry(entryId, {
      [fieldName]: value,
      lastUpdated: new Date().toISOString(),
    });
  };

  const handleAddSchool = async (schoolSlug) => {
    const school = getSchoolById(schoolSlug);
    if (!school) return;

    try {
      await saveAppTrackerEntry({
        studentId,
        schoolSlug,
        schoolName: school.name,
        bucket: 'Target',
        priorityRank: trackerEntries.length + 1,
        applying: true,
        lastUpdated: new Date().toISOString(),
      });
    } catch (err) {
      console.error('Failed to add school:', err);
    }

    setShowAddSchool(false);
  };

  const handleRemoveSchool = (entryId) => {
    removeAppTrackerEntry(entryId);
  };

  const handleReorderPriority = (fromIndex, toIndex) => {
    if (fromIndex === toIndex) return;

    const reordered = [...filteredEntries];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);

    reordered.forEach((entry, index) => {
      handleFieldChange(entry.id, 'priorityRank', index + 1);
    });

    setDraggedEntry(null);
  };

  const handleStudentChange = (newStudentId) => {
    setSearchParams({ student: newStudentId });
    setExpandedSchools({});
  };

  if (!student) {
    return (
      <div className="fw-container fw-mt-lg fw-text-center">
        <p className="fw-text-lg fw-text-secondary">Student not found</p>
      </div>
    );
  }

  return (
    <div className="app-strategy-tracker">
      <div className="fw-container fw-max-width-lg fw-pt-lg fw-pb-lg">
        {/* Header */}
        <div className="tracker-header fw-mb-lg">
          <div className="tracker-header-top fw-flex fw-justify-between fw-items-center fw-mb-md">
            <h1 className="fw-text-2xl fw-font-bold">
              Application Tracker — {student.name}
            </h1>
            <div className="student-selector">
              <select
                value={studentId}
                onChange={(e) => handleStudentChange(e.target.value)}
                className="fw-select fw-select-sm"
              >
                {students.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Summary Stats */}
          <div className="tracker-stats fw-grid fw-grid-4 fw-gap-md fw-mb-lg">
            <div className="stat-card fw-p-md fw-bg-light fw-rounded">
              <div className="fw-text-sm fw-text-secondary fw-mb-xs">Total Schools</div>
              <div className="fw-text-3xl fw-font-bold fw-text-primary">{stats.total}</div>
            </div>
            <div className="stat-card fw-p-md fw-bg-light fw-rounded">
              <div className="fw-text-sm fw-text-secondary fw-mb-xs">AADSAS Submitted</div>
              <div className="fw-text-3xl fw-font-bold fw-text-success">{stats.submitted}</div>
            </div>
            <div className="stat-card fw-p-md fw-bg-light fw-rounded">
              <div className="fw-text-sm fw-text-secondary fw-mb-xs">Interviews</div>
              <div className="fw-text-3xl fw-font-bold fw-text-info">{stats.interviews}</div>
            </div>
            <div className="stat-card fw-p-md fw-bg-light fw-rounded">
              <div className="fw-text-sm fw-text-secondary fw-mb-xs">Decisions</div>
              <div className="fw-text-3xl fw-font-bold fw-text-warning">{stats.decisions}</div>
            </div>
          </div>
        </div>

        {/* Pipeline Summary */}
        <div className="pipeline-summary fw-mb-lg fw-p-lg fw-bg-light fw-rounded fw-border">
          <h3 className="fw-text-sm fw-font-semibold fw-text-secondary fw-mb-md fw-uppercase">Pipeline</h3>
          <div className="pipeline-steps fw-flex fw-justify-between fw-items-center">
            <div className="pipeline-step fw-text-center">
              <div className="pipeline-count fw-text-2xl fw-font-bold fw-text-primary">
                {pipelineStats.aadsas}
              </div>
              <div className="fw-text-xs fw-text-secondary fw-mt-xs">AADSAS</div>
            </div>
            <div className="pipeline-arrow">→</div>
            <div className="pipeline-step fw-text-center">
              <div className="pipeline-count fw-text-2xl fw-font-bold fw-text-primary">
                {pipelineStats.supplementals}
              </div>
              <div className="fw-text-xs fw-text-secondary fw-mt-xs">Supps</div>
            </div>
            <div className="pipeline-arrow">→</div>
            <div className="pipeline-step fw-text-center">
              <div className="pipeline-count fw-text-2xl fw-font-bold fw-text-primary">
                {pipelineStats.underReview}
              </div>
              <div className="fw-text-xs fw-text-secondary fw-mt-xs">Under Review</div>
            </div>
            <div className="pipeline-arrow">→</div>
            <div className="pipeline-step fw-text-center">
              <div className="pipeline-count fw-text-2xl fw-font-bold fw-text-primary">
                {pipelineStats.interviews}
              </div>
              <div className="fw-text-xs fw-text-secondary fw-mt-xs">Interviews</div>
            </div>
            <div className="pipeline-arrow">→</div>
            <div className="pipeline-step fw-text-center">
              <div className="pipeline-count fw-text-2xl fw-font-bold fw-text-primary">
                {pipelineStats.decisions}
              </div>
              <div className="fw-text-xs fw-text-secondary fw-mt-xs">Decisions</div>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="tracker-controls fw-flex fw-justify-between fw-items-center fw-mb-lg fw-gap-md">
          <div className="controls-left fw-flex fw-items-center fw-gap-md">
            <div className="control-group">
              <label className="fw-text-sm fw-text-secondary fw-font-semibold fw-mr-sm">Filter:</label>
              <select
                value={filterMode}
                onChange={(e) => setFilterMode(e.target.value)}
                className="fw-select fw-select-sm"
              >
                <option value="all">All Schools</option>
                <option value="active">Active Only</option>
                <option value="needs-attention">Needs Attention</option>
              </select>
            </div>
            <div className="control-group">
              <label className="fw-text-sm fw-text-secondary fw-font-semibold fw-mr-sm">Sort:</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="fw-select fw-select-sm"
              >
                <option value="priority">Priority</option>
                <option value="name">School Name</option>
                <option value="decision">Decision Status</option>
              </select>
            </div>
          </div>
          <button
            onClick={() => setShowAddSchool(!showAddSchool)}
            className="fw-btn fw-btn-primary fw-flex fw-items-center fw-gap-xs"
          >
            <Plus size={16} />
            Add School
          </button>
        </div>

        {/* Add School Modal */}
        {showAddSchool && (
          <div className="add-school-modal fw-mb-lg fw-p-lg fw-bg-light fw-rounded fw-border">
            <div className="fw-flex fw-justify-between fw-items-center fw-mb-md">
              <h3 className="fw-text-lg fw-font-semibold">Add School to List</h3>
              <button
                onClick={() => setShowAddSchool(false)}
                className="fw-btn fw-btn-ghost fw-p-xs"
              >
                <X size={20} />
              </button>
            </div>
            <p className="fw-text-sm fw-text-secondary fw-mb-md">
              Select a school from the database to add to this student's application list.
            </p>
            <div className="add-school-search">
              <input
                type="text"
                placeholder="Search schools..."
                className="fw-input fw-w-full"
              />
            </div>
          </div>
        )}

        {/* Tracker Entries */}
        <div className="tracker-entries fw-flex fw-flex-col fw-gap-md">
          {filteredEntries.length === 0 ? (
            <div className="fw-p-lg fw-text-center fw-bg-light fw-rounded fw-border fw-border-dashed">
              <p className="fw-text-secondary">No schools added yet. Click "Add School" to get started.</p>
            </div>
          ) : (
            filteredEntries.map((entry, index) => (
              <TrackerEntryCard
                key={entry.id}
                entry={entry}
                index={index}
                isExpanded={expandedSchools[entry.id]}
                onToggleExpand={() => handleToggleExpand(entry.id)}
                onFieldChange={handleFieldChange}
                onRemove={() => handleRemoveSchool(entry.id)}
                isDragging={draggedEntry?.id === entry.id}
                onDragStart={() => setDraggedEntry(entry)}
                onDragOver={() => {
                  if (!draggedEntry || draggedEntry.id === entry.id) return;
                  handleReorderPriority(
                    filteredEntries.findIndex(e => e.id === draggedEntry.id),
                    index
                  );
                }}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function TrackerEntryCard({
  entry,
  index,
  isExpanded,
  onToggleExpand,
  onFieldChange,
  onRemove,
  isDragging,
  onDragStart,
  onDragOver,
}) {
  const bucketBadge = BUCKET_OPTIONS.find(b => b.value === entry.bucket);
  const decisionOption = DECISION_OPTIONS.find(d => d.value === entry.decision);

  const completedSteps = PIPELINE_STAGES.filter(stage => {
    const fieldValue = entry[stage.field];
    return fieldValue === true || (fieldValue && fieldValue !== 'pending');
  }).length;

  return (
    <div
      className={`tracker-card fw-rounded fw-border fw-transition ${isDragging ? 'fw-opacity-50' : ''}`}
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
    >
      {/* Collapsed Header */}
      <div className="tracker-card-header fw-p-md fw-flex fw-items-center fw-gap-md fw-cursor-pointer" onClick={onToggleExpand}>
        <div className="drag-handle fw-text-secondary fw-flex-shrink-0">
          <GripVertical size={16} />
        </div>

        <div className="card-priority fw-flex-shrink-0 fw-w-12 fw-h-12 fw-rounded fw-bg-light fw-flex fw-items-center fw-justify-center fw-font-bold fw-text-secondary">
          {index + 1}
        </div>

        <div className="card-main fw-flex-grow">
          <div className="fw-flex fw-items-center fw-gap-md">
            <div className="school-info">
              <div className="fw-flex fw-items-center fw-gap-sm">
                <h3 className="fw-text-md fw-font-semibold">{entry.schoolName}</h3>
                {bucketBadge && (
                  <span className={`fw-badge ${bucketBadge.color} fw-text-xs`}>
                    {bucketBadge.label}
                  </span>
                )}
                {!entry.applying && (
                  <span className="fw-badge fw-badge-done fw-text-xs">Not Applying</span>
                )}
              </div>

              {/* Pipeline Dots */}
              <div className="pipeline-dots fw-flex fw-items-center fw-gap-xs fw-mt-sm">
                {PIPELINE_STAGES.map(stage => (
                  <div
                    key={stage.id}
                    className="pipeline-dot"
                    title={stage.label}
                  >
                    {entry[stage.field] ? (
                      <div className="dot-complete" />
                    ) : (
                      <div className="dot-incomplete" />
                    )}
                  </div>
                ))}
              </div>
            </div>

            {entry.decision && entry.decision !== 'pending' && (
              <span className={`fw-badge ${decisionOption?.badge} fw-text-xs fw-whitespace-nowrap`}>
                {decisionOption?.label}
              </span>
            )}

            {entry.nextStep && (
              <div className="next-step-preview fw-text-sm fw-text-secondary fw-whitespace-nowrap fw-text-ellipsis fw-overflow-hidden">
                Next: {entry.nextStep}
              </div>
            )}
          </div>
        </div>

        <div className="card-toggle fw-flex-shrink-0 fw-text-secondary">
          {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </div>
      </div>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="tracker-card-content fw-p-lg fw-border-top">
          {/* Section 1: Application Status */}
          <div className="card-section fw-mb-lg">
            <h4 className="fw-text-sm fw-font-semibold fw-text-secondary fw-uppercase fw-mb-md">
              Application Status
            </h4>
            <div className="form-grid fw-grid-2 fw-gap-md">
              <div className="form-group">
                <label className="fw-label fw-text-sm fw-font-medium">Applying?</label>
                <input
                  type="checkbox"
                  checked={entry.applying || false}
                  onChange={(e) => onFieldChange(entry.id, 'applying', e.target.checked)}
                  className="fw-checkbox"
                />
              </div>

              <div className="form-group">
                <label className="fw-label fw-text-sm fw-font-medium">Bucket</label>
                <select
                  value={entry.bucket || 'Target'}
                  onChange={(e) => onFieldChange(entry.id, 'bucket', e.target.value)}
                  className="fw-select fw-select-sm"
                >
                  {BUCKET_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group fw-col-span-2">
                <label className="fw-label fw-text-sm fw-font-medium">
                  AADSAS Submitted
                </label>
                <div className="fw-flex fw-items-center fw-gap-md">
                  <input
                    type="checkbox"
                    checked={entry.aadsasSubmitted || false}
                    onChange={(e) => onFieldChange(entry.id, 'aadsasSubmitted', e.target.checked)}
                    className="fw-checkbox"
                  />
                  <input
                    type="date"
                    value={entry.aadsasSubmittedDate || ''}
                    onChange={(e) => onFieldChange(entry.id, 'aadsasSubmittedDate', e.target.value)}
                    className="fw-input fw-input-sm fw-flex-grow"
                    disabled={!entry.aadsasSubmitted}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="fw-label fw-text-sm fw-font-medium">Supp Received?</label>
                <input
                  type="checkbox"
                  checked={entry.suppReceived || false}
                  onChange={(e) => onFieldChange(entry.id, 'suppReceived', e.target.checked)}
                  className="fw-checkbox"
                />
              </div>

              <div className="form-group fw-col-span-2">
                <label className="fw-label fw-text-sm fw-font-medium">
                  Supp Submitted
                </label>
                <div className="fw-flex fw-items-center fw-gap-md">
                  <input
                    type="checkbox"
                    checked={entry.suppSubmitted || false}
                    onChange={(e) => onFieldChange(entry.id, 'suppSubmitted', e.target.checked)}
                    className="fw-checkbox"
                  />
                  <input
                    type="date"
                    value={entry.suppSubmittedDate || ''}
                    onChange={(e) => onFieldChange(entry.id, 'suppSubmittedDate', e.target.value)}
                    className="fw-input fw-input-sm fw-flex-grow"
                    disabled={!entry.suppSubmitted}
                  />
                </div>
              </div>

              <div className="form-group fw-col-span-2">
                <label className="fw-label fw-text-sm fw-font-medium">
                  Fee Paid
                </label>
                <div className="fw-flex fw-items-center fw-gap-md">
                  <input
                    type="checkbox"
                    checked={entry.feePaid || false}
                    onChange={(e) => onFieldChange(entry.id, 'feePaid', e.target.checked)}
                    className="fw-checkbox"
                  />
                  <input
                    type="number"
                    placeholder="Amount ($)"
                    value={entry.feeAmount || ''}
                    onChange={(e) => onFieldChange(entry.id, 'feeAmount', e.target.value)}
                    className="fw-input fw-input-sm fw-flex-grow"
                    disabled={!entry.feePaid}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Materials */}
          <div className="card-section fw-mb-lg fw-pb-lg fw-border-bottom">
            <h4 className="fw-text-sm fw-font-semibold fw-text-secondary fw-uppercase fw-mb-md">
              Materials
            </h4>
            <div className="form-grid fw-grid-3 fw-gap-md">
              <div className="form-group">
                <label className="fw-label fw-text-sm fw-font-medium">Letters Complete?</label>
                <input
                  type="checkbox"
                  checked={entry.lettersComplete || false}
                  onChange={(e) => onFieldChange(entry.id, 'lettersComplete', e.target.checked)}
                  className="fw-checkbox"
                />
              </div>

              <div className="form-group">
                <label className="fw-label fw-text-sm fw-font-medium">Prereqs Complete?</label>
                <input
                  type="checkbox"
                  checked={entry.prereqsComplete || false}
                  onChange={(e) => onFieldChange(entry.id, 'prereqsComplete', e.target.checked)}
                  className="fw-checkbox"
                />
              </div>

              <div className="form-group">
                <label className="fw-label fw-text-sm fw-font-medium">DAT Score Sent?</label>
                <input
                  type="checkbox"
                  checked={entry.datScoreSent || false}
                  onChange={(e) => onFieldChange(entry.id, 'datScoreSent', e.target.checked)}
                  className="fw-checkbox"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Interview */}
          <div className="card-section fw-mb-lg fw-pb-lg fw-border-bottom">
            <h4 className="fw-text-sm fw-font-semibold fw-text-secondary fw-uppercase fw-mb-md">
              Interview
            </h4>
            <div className="form-grid fw-grid-2 fw-gap-md">
              <div className="form-group">
                <label className="fw-label fw-text-sm fw-font-medium">Interview Invite?</label>
                <input
                  type="checkbox"
                  checked={entry.interviewInvite || false}
                  onChange={(e) => onFieldChange(entry.id, 'interviewInvite', e.target.checked)}
                  className="fw-checkbox"
                />
              </div>

              <div className="form-group">
                <label className="fw-label fw-text-sm fw-font-medium">Interview Date</label>
                <input
                  type="date"
                  value={entry.interviewDate || ''}
                  onChange={(e) => onFieldChange(entry.id, 'interviewDate', e.target.value)}
                  className="fw-input fw-input-sm"
                  disabled={!entry.interviewInvite}
                />
              </div>

              <div className="form-group fw-col-span-2">
                <label className="fw-label fw-text-sm fw-font-medium">Interview Completed?</label>
                <input
                  type="checkbox"
                  checked={entry.interviewCompleted || false}
                  onChange={(e) => onFieldChange(entry.id, 'interviewCompleted', e.target.checked)}
                  className="fw-checkbox"
                />
              </div>

              <div className="form-group fw-col-span-2">
                <label className="fw-label fw-text-sm fw-font-medium">Interview Format</label>
                <select
                  value={entry.interviewFormat || ''}
                  onChange={(e) => onFieldChange(entry.id, 'interviewFormat', e.target.value)}
                  className="fw-select fw-select-sm"
                >
                  <option value="">—</option>
                  <option value="virtual">Virtual</option>
                  <option value="in-person">In-Person</option>
                  <option value="hybrid">Hybrid</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 4: Decision & Notes */}
          <div className="card-section">
            <h4 className="fw-text-sm fw-font-semibold fw-text-secondary fw-uppercase fw-mb-md">
              Decision & Follow-Up
            </h4>
            <div className="form-grid fw-grid-2 fw-gap-md fw-mb-md">
              <div className="form-group">
                <label className="fw-label fw-text-sm fw-font-medium">Decision</label>
                <select
                  value={entry.decision || 'pending'}
                  onChange={(e) => onFieldChange(entry.id, 'decision', e.target.value)}
                  className="fw-select fw-select-sm"
                >
                  {DECISION_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="fw-label fw-text-sm fw-font-medium">Deposit Paid?</label>
                <input
                  type="checkbox"
                  checked={entry.depositPaid || false}
                  onChange={(e) => onFieldChange(entry.id, 'depositPaid', e.target.checked)}
                  className="fw-checkbox"
                  disabled={entry.decision !== 'accepted'}
                />
              </div>
            </div>

            <div className="form-group fw-mb-md">
              <label className="fw-label fw-text-sm fw-font-medium">Next Step</label>
              <input
                type="text"
                placeholder="e.g., Wait for decision, Schedule interview..."
                value={entry.nextStep || ''}
                onChange={(e) => onFieldChange(entry.id, 'nextStep', e.target.value)}
                className="fw-input fw-input-sm fw-w-full"
              />
            </div>

            <div className="form-group fw-mb-md">
              <label className="fw-label fw-text-sm fw-font-medium">Next Step Owner</label>
              <select
                value={entry.nextStepOwner || 'student'}
                onChange={(e) => onFieldChange(entry.id, 'nextStepOwner', e.target.value)}
                className="fw-select fw-select-sm"
              >
                <option value="student">Student</option>
                <option value="coach">Coach</option>
              </select>
            </div>

            <div className="form-group fw-mb-md">
              <label className="fw-label fw-text-sm fw-font-medium">Coach Notes</label>
              <textarea
                placeholder="Internal notes about this school..."
                value={entry.coachNotes || ''}
                onChange={(e) => onFieldChange(entry.id, 'coachNotes', e.target.value)}
                className="fw-textarea fw-w-full"
                rows="3"
              />
            </div>

            <div className="form-group">
              <label className="fw-label fw-text-sm fw-font-medium">Student Notes</label>
              <textarea
                placeholder="Notes shared with student..."
                value={entry.studentNotes || ''}
                onChange={(e) => onFieldChange(entry.id, 'studentNotes', e.target.value)}
                className="fw-textarea fw-w-full"
                rows="3"
              />
            </div>

            {entry.lastUpdated && (
              <div className="fw-text-xs fw-text-secondary fw-mt-md">
                Last updated: {new Date(entry.lastUpdated).toLocaleDateString()}
              </div>
            )}
          </div>

          {/* Remove Button */}
          <div className="fw-mt-lg fw-pt-lg fw-border-top">
            <button
              onClick={onRemove}
              className="fw-btn fw-btn-outline-danger fw-flex fw-items-center fw-gap-xs"
            >
              <Trash2 size={16} />
              Remove School
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
