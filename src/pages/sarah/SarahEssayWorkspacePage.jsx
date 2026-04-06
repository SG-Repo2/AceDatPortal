import { useState, useMemo } from 'react';
import { usePortal } from '../../app/providers/PortalProvider';

// Character limits from AADSAS
const CHAR_LIMITS = {
  activity: 700,
  meaningful: 1325,
  ps: 4500,
  disadvantaged: 1325,
};

const ACTIVITY_TYPES = [
  'Research',
  'Clinical',
  'Volunteer',
  'Shadowing',
  'Leadership',
  'Teaching',
  'Work',
  'Other',
];

export function SarahEssayWorkspacePage() {
  const { students, sarahStudentIds, personalStatements, savePersonalStatement, updatePersonalStatement, deletePersonalStatement } = usePortal();

  // Filter to Farwa's students
  const sarahStudents = useMemo(() => {
    return students.filter(s => sarahStudentIds.includes(s.id));
  }, [students, sarahStudentIds]);

  // State
  const [selectedStudentId, setSelectedStudentId] = useState(sarahStudents[0]?.id || '');
  const [activeTab, setActiveTab] = useState('activities'); // activities, meaningful, ps, disadvantaged

  // Get statements for selected student
  const studentStatements = useMemo(() => {
    if (!selectedStudentId) return [];
    return personalStatements.filter(ps => ps.studentId === selectedStudentId);
  }, [selectedStudentId, personalStatements]);

  // Organize statements by type
  const activityStatements = useMemo(() => {
    return studentStatements.filter(s => s.type === 'activity').sort((a, b) => (a.slot || 0) - (b.slot || 0));
  }, [studentStatements]);

  const meaningfulStatements = useMemo(() => {
    return studentStatements.filter(s => s.type === 'meaningful');
  }, [studentStatements]);

  const psStatement = useMemo(() => {
    return studentStatements.find(s => s.type === 'ps');
  }, [studentStatements]);

  const disadvantagedStatement = useMemo(() => {
    return studentStatements.find(s => s.type === 'disadvantaged');
  }, [studentStatements]);

  // Activities marked as most meaningful
  const meaningfulActivitySlots = useMemo(() => {
    return activityStatements
      .map((stmt, idx) => ({ ...stmt, activityIndex: idx }))
      .filter(stmt => stmt.isMostMeaningful);
  }, [activityStatements]);

  // Summary stats
  const summaryStats = useMemo(() => {
    const activitiesCount = activityStatements.length;
    const meaningfulCount = meaningfulActivitySlots.length;
    const psChars = psStatement?.charCount || 0;

    const isComplete = activitiesCount > 0 && psChars > 0;
    const status = isComplete ? 'Complete' : 'In Progress';

    return {
      activitiesCount,
      meaningfulCount,
      psChars,
      status,
    };
  }, [activityStatements, meaningfulActivitySlots, psStatement]);

  // Handlers
  const handleAddActivity = () => {
    const nextSlot = activityStatements.length;
    savePersonalStatement({
      studentId: selectedStudentId,
      type: 'activity',
      activityName: '',
      activityType: 'Other',
      content: '',
      charCount: 0,
      slot: nextSlot,
      isMostMeaningful: false,
    });
  };

  const handleUpdateActivity = (slot, updates) => {
    const stmt = activityStatements[slot];
    if (!stmt) return;
    updatePersonalStatement(stmt.id, updates);
  };

  const handleDeleteActivity = (slot) => {
    const stmt = activityStatements[slot];
    if (!stmt) return;
    deletePersonalStatement(stmt.id);
  };

  const handleActivityChange = (slot, field, value) => {
    const stmt = activityStatements[slot];
    if (!stmt) return;

    if (field === 'isMostMeaningful') {
      // Toggle meaningful flag
      updatePersonalStatement(stmt.id, { isMostMeaningful: value });
    } else {
      // Handle content change with character count
      let charCount = 0;
      if (field === 'content') {
        charCount = value.length;
      }
      updatePersonalStatement(stmt.id, {
        [field]: value,
        ...(field === 'content' && { charCount }),
      });
    }
  };

  const handleMeaningfulEssayChange = (slot, value) => {
    const stmt = meaningfulActivitySlots[slot];
    if (!stmt) return;

    updatePersonalStatement(stmt.id, {
      meaningfulEssay: value,
      meaningfulEssayCharCount: value.length,
    });
  };

  const handlePSChange = (value) => {
    if (psStatement) {
      updatePersonalStatement(psStatement.id, {
        content: value,
        charCount: value.length,
      });
    } else {
      savePersonalStatement({
        studentId: selectedStudentId,
        type: 'ps',
        content: value,
        charCount: value.length,
      });
    }
  };

  const handleDisadvantagedChange = (value) => {
    if (disadvantagedStatement) {
      updatePersonalStatement(disadvantagedStatement.id, {
        content: value,
        charCount: value.length,
      });
    } else {
      savePersonalStatement({
        studentId: selectedStudentId,
        type: 'disadvantaged',
        content: value,
        charCount: value.length,
      });
    }
  };

  const copyToClipboard = (text) => {
    if (text) {
      navigator.clipboard.writeText(text);
    }
  };

  // Character counter helper
  const getCharCountClass = (chars, limit) => {
    if (chars > limit) return 'over';
    if (chars > limit * 0.85) return 'warn';
    return '';
  };

  const getBarColor = (chars, limit) => {
    if (chars > limit) return 'var(--fw-red)';
    if (chars > limit * 0.85) return 'var(--fw-amber)';
    return 'var(--fw-green)';
  };

  const getBarPercent = (chars, limit) => Math.min((chars / limit) * 100, 100);

  // No student selected
  if (!selectedStudentId || sarahStudents.length === 0) {
    return (
      <div className="fw-page">
        <div className="fw-label">Essay Workspace</div>
        <h1 className="fw-title">Activity & Essay <em>Workspace</em></h1>
        <p className="fw-subtitle">
          {sarahStudents.length === 0
            ? 'No students assigned to your coaching.'
            : 'Select a student to get started.'}
        </p>
      </div>
    );
  }

  return (
    <div className="fw-page">
      <div className="fw-label">Essay Workspace</div>
      <h1 className="fw-title">Activity & Essay <em>Workspace</em></h1>
      <p className="fw-subtitle">
        Draft, edit, and track character counts for all AADSAS writing pieces.
      </p>

      {/* Student Selector */}
      <div className="fw-form-group" style={{ marginBottom: '1.75rem' }}>
        <label>Select Student</label>
        <select
          className="fw-input"
          value={selectedStudentId}
          onChange={(e) => setSelectedStudentId(e.target.value)}
          style={{ maxWidth: '300px' }}
        >
          {sarahStudents.map(student => (
            <option key={student.id} value={student.id}>
              {student.name || student.firstName || 'Student'}
            </option>
          ))}
        </select>
      </div>

      {/* Summary Stats */}
      <div className="fw-stat-row">
        <div className="fw-stat-card">
          <div className="fw-stat-label">Activities</div>
          <div className="fw-stat-value">{summaryStats.activitiesCount}/15</div>
          <div className="fw-stat-sub">Entries created</div>
        </div>
        <div className="fw-stat-card">
          <div className="fw-stat-label">Most Meaningful</div>
          <div className="fw-stat-value">{summaryStats.meaningfulCount}/3</div>
          <div className="fw-stat-sub">With essays</div>
        </div>
        <div className="fw-stat-card">
          <div className="fw-stat-label">Personal Statement</div>
          <div className="fw-stat-value">{summaryStats.psChars.toLocaleString()}</div>
          <div className="fw-stat-sub">/ {CHAR_LIMITS.ps.toLocaleString()} chars</div>
        </div>
        <div className="fw-stat-card">
          <div className="fw-stat-label">Status</div>
          <div className="fw-stat-value" style={{ fontSize: '1.2rem', color: summaryStats.status === 'Complete' ? 'var(--fw-green)' : 'var(--fw-amber)' }}>
            {summaryStats.status}
          </div>
          <div className="fw-stat-sub">Overall progress</div>
        </div>
      </div>

      <div className="fw-hr" />

      {/* Tab Navigation */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.75rem', borderBottom: '1px solid var(--fw-bd)', paddingBottom: '1rem' }}>
        {[
          { id: 'activities', label: 'Activity Descriptions' },
          { id: 'meaningful', label: 'Most Meaningful Essays' },
          { id: 'ps', label: 'Personal Statement' },
          { id: 'disadvantaged', label: 'Disadvantaged Essay' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              padding: '0.5rem 0.75rem',
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              fontSize: '0.9rem',
              fontWeight: activeTab === tab.id ? '600' : '400',
              color: activeTab === tab.id ? 'var(--fw-green)' : 'var(--fw-muted)',
              borderBottom: activeTab === tab.id ? '2px solid var(--fw-green)' : 'none',
              transition: 'all 0.15s',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ACTIVITIES TAB */}
      {activeTab === 'activities' && (
        <div>
          {activityStatements.length === 0 ? (
            <div className="fw-note">
              <strong>No activities yet.</strong> Click "Add Activity" below to start creating your activity descriptions.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginBottom: '1.75rem' }}>
              {activityStatements.map((stmt, idx) => {
                const charCount = stmt.charCount || 0;
                const limit = CHAR_LIMITS.activity;
                const countClass = getCharCountClass(charCount, limit);
                const barColor = getBarColor(charCount, limit);
                const barPercent = getBarPercent(charCount, limit);

                return (
                  <div key={stmt.id} className="fw-card" style={{ background: 'var(--bg-panel-elevated)' }}>
                    {/* Header Row */}
                    <div className="fw-flex-between" style={{ marginBottom: '1rem' }}>
                      <div style={{ flex: 1 }}>
                        <div className="fw-card-label">Activity {idx + 1}</div>
                      </div>
                      <button
                        className="fw-btn-del"
                        onClick={() => handleDeleteActivity(idx)}
                        title="Delete activity"
                      >
                        ✕
                      </button>
                    </div>

                    {/* Activity Name and Type */}
                    <div className="fw-form-row">
                      <div className="fw-form-group" style={{ flex: 1 }}>
                        <label>Activity Name</label>
                        <input
                          className="fw-input"
                          type="text"
                          placeholder="e.g., Dental Assistant at Bright Smile Clinic"
                          value={stmt.activityName || ''}
                          onChange={(e) => handleActivityChange(idx, 'activityName', e.target.value)}
                        />
                      </div>
                      <div className="fw-form-group" style={{ minWidth: '180px' }}>
                        <label>Activity Type</label>
                        <select
                          className="fw-input"
                          value={stmt.activityType || 'Other'}
                          onChange={(e) => handleActivityChange(idx, 'activityType', e.target.value)}
                        >
                          {ACTIVITY_TYPES.map(type => (
                            <option key={type} value={type}>{type}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Description Textarea */}
                    <div className="fw-form-group" style={{ marginBottom: '0.85rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                        <label>Description</label>
                        <button
                          className="fw-link"
                          onClick={() => copyToClipboard(stmt.content || '')}
                          title="Copy to clipboard"
                        >
                          Copy
                        </button>
                      </div>
                      <textarea
                        className="fw-notes-area"
                        placeholder="Describe your role, what you learned, and why this activity matters to you (max 700 characters)..."
                        value={stmt.content || ''}
                        onChange={(e) => handleActivityChange(idx, 'content', e.target.value)}
                        style={{
                          minHeight: '120px',
                          lineHeight: '1.6',
                          fontFamily: "'DM Sans', sans-serif",
                          fontSize: '0.82rem',
                        }}
                      />
                    </div>

                    {/* Character Counter and Progress Bar */}
                    <div style={{ marginBottom: '1rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '0.5rem' }}>
                        <div className="fw-stat-sub" style={{ color: 'var(--fw-hint)' }}>
                          {charCount.toLocaleString()} / {limit.toLocaleString()} characters
                        </div>
                        <div className={`fw-ps-count-num ${countClass}`} style={{ fontSize: '1.15rem', marginRight: '0.5rem' }}>
                          {charCount}
                        </div>
                      </div>
                      <div className="fw-ps-bar">
                        <div
                          className="fw-ps-bar-fill"
                          style={{
                            width: `${barPercent}%`,
                            background: barColor,
                          }}
                        />
                      </div>
                    </div>

                    {/* Most Meaningful Checkbox */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingTop: '0.75rem', borderTop: '1px solid var(--fw-bd)' }}>
                      <input
                        type="checkbox"
                        className="fw-cbox"
                        checked={stmt.isMostMeaningful || false}
                        onChange={(e) => handleActivityChange(idx, 'isMostMeaningful', e.target.checked)}
                      />
                      <label style={{ fontSize: '0.82rem', color: 'var(--fw-ink)', cursor: 'pointer', margin: 0 }}>
                        Mark as most meaningful and write additional essay
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Add Activity Button */}
          {activityStatements.length < 15 && (
            <button
              className="fw-btn fw-btn-gold"
              onClick={handleAddActivity}
              style={{ marginBottom: '1.75rem' }}
            >
              + Add Activity
            </button>
          )}
          {activityStatements.length >= 15 && (
            <div className="fw-note" style={{ marginBottom: '1.75rem' }}>
              <strong>Maximum activities reached.</strong> You can track up to 15 activities.
            </div>
          )}
        </div>
      )}

      {/* MOST MEANINGFUL TAB */}
      {activeTab === 'meaningful' && (
        <div>
          {meaningfulActivitySlots.length === 0 ? (
            <div className="fw-note">
              <strong>No meaningful activities yet.</strong> Go to the Activity Descriptions tab and check "Mark as most meaningful" on up to 3 activities.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginBottom: '1.75rem' }}>
              {meaningfulActivitySlots.map((stmt, idx) => {
                const charCount = stmt.meaningfulEssayCharCount || 0;
                const limit = CHAR_LIMITS.meaningful;
                const countClass = getCharCountClass(charCount, limit);
                const barColor = getBarColor(charCount, limit);
                const barPercent = getBarPercent(charCount, limit);

                return (
                  <div key={stmt.id} className="fw-card" style={{ background: 'var(--bg-panel-elevated)' }}>
                    <div className="fw-card-label">
                      {stmt.activityName || `Activity ${stmt.activityIndex + 1}`}
                    </div>
                    <p style={{ fontSize: '0.82rem', color: 'var(--fw-muted)', marginBottom: '0.85rem' }}>
                      {stmt.activityType} | {(stmt.charCount || 0).toLocaleString()} chars (activity description)
                    </p>

                    <div className="fw-form-group" style={{ marginBottom: '0.85rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                        <label>Why This Experience Matters Most</label>
                        <button
                          className="fw-link"
                          onClick={() => copyToClipboard(stmt.meaningfulEssay || '')}
                          title="Copy to clipboard"
                        >
                          Copy
                        </button>
                      </div>
                      <textarea
                        className="fw-notes-area"
                        placeholder="Explain why this activity is your most meaningful and how it shaped your journey to dental school (max 1,325 characters)..."
                        value={stmt.meaningfulEssay || ''}
                        onChange={(e) => handleMeaningfulEssayChange(stmt.activityIndex, e.target.value)}
                        style={{
                          minHeight: '150px',
                          lineHeight: '1.6',
                          fontFamily: "'DM Sans', sans-serif",
                          fontSize: '0.82rem',
                        }}
                      />
                    </div>

                    {/* Character Counter and Progress Bar */}
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '0.5rem' }}>
                        <div className="fw-stat-sub" style={{ color: 'var(--fw-hint)' }}>
                          {charCount.toLocaleString()} / {limit.toLocaleString()} characters
                        </div>
                        <div className={`fw-ps-count-num ${countClass}`} style={{ fontSize: '1.15rem', marginRight: '0.5rem' }}>
                          {charCount}
                        </div>
                      </div>
                      <div className="fw-ps-bar">
                        <div
                          className="fw-ps-bar-fill"
                          style={{
                            width: `${barPercent}%`,
                            background: barColor,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* PERSONAL STATEMENT TAB */}
      {activeTab === 'ps' && (
        <div>
          <div className="fw-ps-editor-wrap">
            <div className="fw-ps-editor-top">
              <label className="fw-ps-editor-label">Personal Statement</label>
              <div className="fw-ps-count-display">
                <div className={`fw-ps-count-num ${getCharCountClass(psStatement?.charCount || 0, CHAR_LIMITS.ps)}`}>
                  {(psStatement?.charCount || 0).toLocaleString()}
                </div>
                <div className="fw-ps-count-sub">/ {CHAR_LIMITS.ps.toLocaleString()} characters</div>
              </div>
            </div>

            <textarea
              className="fw-ps-textarea"
              placeholder="Share your journey, motivations, and what brought you to dentistry. This is your chance to tell your personal story in up to 4,500 characters..."
              value={psStatement?.content || ''}
              onChange={(e) => handlePSChange(e.target.value)}
            />

            <div className="fw-ps-bar-wrap">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <button
                  className="fw-link"
                  onClick={() => copyToClipboard(psStatement?.content || '')}
                  title="Copy to clipboard"
                >
                  Copy to Clipboard
                </button>
                <div className="fw-ps-bar-label" style={{ marginBottom: 0 }}>
                  <span>{(psStatement?.charCount || 0).toLocaleString()} characters used</span>
                  <span style={{ marginLeft: '0.5rem' }}>{(CHAR_LIMITS.ps - (psStatement?.charCount || 0)).toLocaleString()} remaining</span>
                </div>
              </div>
              <div className="fw-ps-bar">
                <div
                  className="fw-ps-bar-fill"
                  style={{
                    width: `${getBarPercent(psStatement?.charCount || 0, CHAR_LIMITS.ps)}%`,
                    background: getBarColor(psStatement?.charCount || 0, CHAR_LIMITS.ps),
                  }}
                />
              </div>
            </div>
          </div>

          <div className="fw-note-green" style={{ marginTop: '1.5rem' }}>
            <strong>Tip:</strong> Your personal statement is a critical part of your application. Take time to craft a compelling narrative that authentically represents who you are.
          </div>
        </div>
      )}

      {/* DISADVANTAGED ESSAY TAB */}
      {activeTab === 'disadvantaged' && (
        <div>
          <div className="fw-ps-editor-wrap">
            <div className="fw-ps-editor-top">
              <label className="fw-ps-editor-label">Disadvantaged Essay</label>
              <div className="fw-ps-count-display">
                <div className={`fw-ps-count-num ${getCharCountClass(disadvantagedStatement?.charCount || 0, CHAR_LIMITS.disadvantaged)}`}>
                  {(disadvantagedStatement?.charCount || 0).toLocaleString()}
                </div>
                <div className="fw-ps-count-sub">/ {CHAR_LIMITS.disadvantaged.toLocaleString()} characters</div>
              </div>
            </div>

            <textarea
              className="fw-ps-textarea"
              placeholder="If applicable, describe any disadvantage or hardship you've overcome that is relevant to your dental school journey (max 1,325 characters)..."
              value={disadvantagedStatement?.content || ''}
              onChange={(e) => handleDisadvantagedChange(e.target.value)}
            />

            <div className="fw-ps-bar-wrap">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <button
                  className="fw-link"
                  onClick={() => copyToClipboard(disadvantagedStatement?.content || '')}
                  title="Copy to clipboard"
                >
                  Copy to Clipboard
                </button>
                <div className="fw-ps-bar-label" style={{ marginBottom: 0 }}>
                  <span>{(disadvantagedStatement?.charCount || 0).toLocaleString()} characters used</span>
                  <span style={{ marginLeft: '0.5rem' }}>{(CHAR_LIMITS.disadvantaged - (disadvantagedStatement?.charCount || 0)).toLocaleString()} remaining</span>
                </div>
              </div>
              <div className="fw-ps-bar">
                <div
                  className="fw-ps-bar-fill"
                  style={{
                    width: `${getBarPercent(disadvantagedStatement?.charCount || 0, CHAR_LIMITS.disadvantaged)}%`,
                    background: getBarColor(disadvantagedStatement?.charCount || 0, CHAR_LIMITS.disadvantaged),
                  }}
                />
              </div>
            </div>
          </div>

          <div className="fw-note" style={{ marginTop: '1.5rem' }}>
            <strong>Optional Essay.</strong> This essay is only required if you have experienced hardship or disadvantage. Be honest and authentic.
          </div>
        </div>
      )}
    </div>
  );
}
