import React, { useState, useEffect } from 'react';
import { Search, Download, Plus, X, Check, AlertTriangle } from 'lucide-react';
import { usePortal } from '../../app/providers/PortalProvider';
import { useToast } from '../../components/Toast';
import { EmptyState } from '../../components/EmptyState';
import { sanitize, clampLength, generateLocalId } from '../../utils/validation';

const ERROR_TYPES = [
  { id: 1, name: 'Never learned it', color: '#e74c3c', desc: 'You couldn\'t recall the concept or facts. This is a pure content gap — time to study this topic.' },
  { id: 2, name: 'Mixed it up', color: '#f39c12', desc: 'You knew the facts but got them tangled. Classic mix-up — talk this through with Thomas.' },
  { id: 3, name: 'Couldn\'t apply it', color: '#3498db', desc: 'You understood the concept but couldn\'t use it on this question type. Need more practice problems.' },
  { id: 4, name: 'Silly mistake', color: '#9b59b6', desc: 'You knew what to do but made a careless error — misread, miscalculated, or got sloppy under pressure.' },
  { id: 5, name: 'Rushed or panicked', color: '#1abc9c', desc: 'Pacing or test anxiety got you. Fix this with timing drills and strategy review.' },
];

const HOW_TO_STEPS = [
  { icon: '①', text: 'After finishing a practice test, go through every missed question **before looking at the answer key explanation**.' },
  { icon: '②', text: 'Try to understand the question yourself first. What concept was it testing? Where did your reasoning break down?' },
  { icon: '③', text: 'Assign an Error Type (1–5). **Be honest.** Most students misclassify execution errors as knowledge gaps and waste time on content they already know.' },
  { icon: '④', text: 'Write the correct reasoning **in your own words** — not copied from the answer key. If you can\'t write it out, you don\'t understand it yet.' },
  { icon: '⑤', text: '**Bring this completed log to every Thomas session.** This IS the session. The data here tells us exactly what to work on.' },
];

const SECTIONS = ['Bio', 'GChem', 'OChem', 'PAT', 'QR', 'RC'];

const PATTERN_FLAGS = ['First time', 'Missed before', '3rd+ time — PRIORITY'];

function renderBoldText(text) {
  const parts = text.split(/\*\*(.*?)\*\*/g);
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i}>{part}</strong> : part
  );
}

function parseStoredErrorType(errorType) {
  if (typeof errorType === 'number') {
    return errorType >= 1 && errorType <= ERROR_TYPES.length ? errorType : null;
  }

  if (typeof errorType === 'string' && errorType.startsWith('Type ')) {
    const num = parseInt(errorType.replace(/^Type\s+/, ''), 10);
    if (!isNaN(num) && num >= 1 && num <= ERROR_TYPES.length) return num;
  }

  return errorType || null;
}

function hydrateMqlEntry(entry) {
  return {
    ...entry,
    errorType: parseStoredErrorType(entry.errorType),
    questionRef: entry.questionReference || entry.questionRef || '',
    _localId: entry._localId || entry.id || entry._id || generateLocalId(),
  };
}

function createEmptyEntry() {
  return {
    _localId: generateLocalId(),
    section: '',
    questionRef: '',
    myAnswer: '',
    correctAnswer: '',
    errorType: null,
    concept: '',
    explanation: '',
    correctReasoning: '',
    actionItem: '',
    patternFlag: '',
    confidence: null,
    resolved: false,
  };
}

function formatErrorTypeForSave(errorType) {
  if (typeof errorType === 'string' && errorType.trim()) {
    return errorType.trim();
  }

  if (typeof errorType === 'number' && errorType >= 1 && errorType <= ERROR_TYPES.length) {
    return `Type ${errorType} - ${ERROR_TYPES[errorType - 1].name}`;
  }

  return '';
}

function buildMqlSavePayload(entry, studentId) {
  return {
    studentId,
    section: entry.section,
    errorType: formatErrorTypeForSave(entry.errorType),
    questionReference: entry.questionRef,
    explanation: entry.explanation,
    correctReasoning: entry.correctReasoning,
    actionItem: entry.actionItem,
    myAnswer: entry.myAnswer,
    correctAnswer: entry.correctAnswer,
    concept: entry.concept,
    patternFlag: entry.patternFlag,
    confidence: entry.confidence,
    resolved: entry.resolved || false,
  };
}

export function StudentMQLPage() {
  const { currentStudent, getStudentMqlEntries, addMqlError, updateMqlError } = usePortal();
  const { showToast } = useToast();
  const [entries, setEntries] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState('idle'); // idle | saving | saved
  const [searchQuery, setSearchQuery] = useState('');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [viewMode, setViewMode] = useState('full'); // full | quick | review
  const [filterResolved, setFilterResolved] = useState('all'); // all | unresolved | resolved

  useEffect(() => {
    const loadEntries = async () => {
      if (!currentStudent?.id) return;
      const existingEntries = await getStudentMqlEntries(currentStudent.id);
      if (existingEntries && existingEntries.length > 0) {
        setEntries(existingEntries.map(hydrateMqlEntry));
      } else {
        setEntries([createEmptyEntry()]);
      }
    };
    loadEntries();
  }, [currentStudent?.id, getStudentMqlEntries]);

  // Track unsaved changes before leaving page (browser close/refresh)
  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  // Block in-app navigation when there are unsaved changes
  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const handleClick = (e) => {
      const anchor = e.target.closest('a[href]');
      if (anchor && anchor.getAttribute('href')?.startsWith('/')) {
        if (!window.confirm('You have unsaved changes. Are you sure you want to leave?')) {
          e.preventDefault();
          e.stopPropagation();
        }
      }
    };
    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, [hasUnsavedChanges]);

  const handleUpdateEntry = (localId, field, value) => {
    if (typeof value === 'string') {
      value = sanitize(clampLength(value, field === 'explanation' || field === 'correctReasoning' || field === 'actionItem' ? 2000 : 500));
    }
    setEntries(prev => prev.map(e =>
      e._localId === localId ? { ...e, [field]: value } : e
    ));
    setHasUnsavedChanges(true);
    setSaveStatus('idle');
  };

  const handleAddQuestion = () => {
    const newEntry = createEmptyEntry();
    setEntries(prev => [...prev, newEntry]);
    // Scroll to new entry after render
    setTimeout(() => {
      const el = document.getElementById(`mql-entry-${newEntry._localId}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
  };

  const handleRemoveEntry = (localId) => {
    if (entries.length <= 1) {
      showToast('You need at least one question entry.', 'info');
      return;
    }
    setEntries(prev => prev.filter(e => e._localId !== localId));
    setHasUnsavedChanges(true);
  };

  const handleSaveAll = async () => {
    setIsSaving(true);
    setSaveStatus('saving');
    try {
      const validEntries = entries.filter(entry => entry.section || entry.errorType);
      if (validEntries.length === 0) {
        showToast('Add at least one question with a section or error type before saving.', 'info');
        setIsSaving(false);
        setSaveStatus('idle');
        return;
      }

      for (const entry of validEntries) {
        const payload = buildMqlSavePayload(entry, currentStudent.id);
        if (entry.id) {
          await updateMqlError(entry.id, payload);
        } else {
          await addMqlError(payload);
        }
      }

      const refreshedEntries = await getStudentMqlEntries(currentStudent.id);
      setEntries(
        refreshedEntries && refreshedEntries.length > 0
          ? refreshedEntries.map(hydrateMqlEntry)
          : [createEmptyEntry()],
      );
      showToast('All entries saved!', 'success');
      setHasUnsavedChanges(false);
      setSaveStatus('saved');
    } catch (error) {
      console.error('Error saving entries:', error);
      showToast('Error saving entries. Please try again.', 'error');
      setSaveStatus('idle');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePrint = () => window.print();

  const handleExportCSV = () => {
    if (entries.length === 0) {
      showToast('No entries to export', 'info');
      return;
    }
    const headers = ['Section', 'Question Ref', 'My Answer', 'Correct Answer', 'Error Type', 'Concept', 'Why Wrong', 'Correct Reasoning', 'Action Item', 'Pattern Flag', 'Confidence'];
    const rows = entries
      .filter(e => e.section || e.errorType)
      .map(e => [
        e.section || '',
        e.questionRef || '',
        e.myAnswer || '',
        e.correctAnswer || '',
        e.errorType ? `Type ${e.errorType} - ${ERROR_TYPES[e.errorType - 1]?.name || ''}` : '',
        e.concept || '',
        (e.explanation || '').replace(/"/g, '""'),
        (e.correctReasoning || '').replace(/"/g, '""'),
        (e.actionItem || '').replace(/"/g, '""'),
        e.patternFlag || '',
        e.confidence || '',
      ]);

    const csv = [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MQL-${currentStudent?.name || 'export'}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('MQL exported to CSV!', 'success');
  };

  const countBySection = () => {
    const counts = {};
    SECTIONS.forEach(sec => counts[sec] = 0);
    entries.forEach(entry => {
      if (entry.section && counts.hasOwnProperty(entry.section)) {
        counts[entry.section]++;
      }
    });
    return counts;
  };

  const countByErrorType = () => {
    const counts = {};
    ERROR_TYPES.forEach(type => counts[type.id] = 0);
    entries.forEach(entry => {
      if (entry.errorType) {
        counts[entry.errorType]++;
      }
    });
    return counts;
  };

  const filteredEntries = entries.filter(entry => {
    // Resolution filter
    if (filterResolved === 'unresolved' && entry.resolved) return false;
    if (filterResolved === 'resolved' && !entry.resolved) return false;
    // Review mode only shows unresolved with content
    if (viewMode === 'review' && (entry.resolved || (!entry.section && !entry.errorType))) return false;
    // Search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        (entry.concept || '').toLowerCase().includes(q) ||
        (entry.explanation || '').toLowerCase().includes(q) ||
        (entry.correctReasoning || '').toLowerCase().includes(q) ||
        (entry.questionRef || '').toLowerCase().includes(q) ||
        (entry.section || '').toLowerCase().includes(q) ||
        (entry.actionItem || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const sectionCounts = countBySection();
  const errorCounts = countByErrorType();

  return (
    <div className="animate-in mql-container">
      {/* ─── Header ─── */}
      <div className="mql-header">
        <div className="mql-header-left">
          <span className="mql-header-name">{(currentStudent?.name || 'Student').toUpperCase()} — MQL</span>
        </div>
        <button className="mql-print-btn" onClick={handlePrint}>
          Print / Save PDF
        </button>
      </div>

      {/* ─── How to Use This Log ─── */}
      <div className="mql-howto-panel">
        <h2 className="mql-howto-title">How to use this log</h2>
        <div className="mql-howto-steps">
          {HOW_TO_STEPS.map((step, i) => (
            <div key={i} className="mql-howto-step">
              <span className="mql-howto-icon">{step.icon}</span>
              <p className="mql-howto-text">{renderBoldText(step.text)}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ─── Error Type Quick Reference ─── */}
      <div className="mql-ref-heading">ERROR TYPE QUICK REFERENCE</div>
      <div className="mql-quick-ref">
        {ERROR_TYPES.map(type => (
          <div
            key={type.id}
            className="mql-ref-card"
            style={{ borderTopColor: type.color }}
          >
            <div className="mql-ref-num" style={{ color: type.color }}>{type.id}</div>
            <div className="mql-ref-name">{type.name}</div>
            <div className="mql-ref-desc">{type.desc}</div>
          </div>
        ))}
      </div>

      {/* ─── Mode Tabs ─── */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        {[
          { key: 'full', label: 'Full Entry' },
          { key: 'quick', label: 'Quick Add' },
          { key: 'review', label: 'Review Queue' },
        ].map((mode) => (
          <button
            key={mode.key}
            onClick={() => setViewMode(mode.key)}
            style={{
              padding: '8px 16px', borderRadius: 'var(--r-pill, 100px)',
              border: `1px solid ${viewMode === mode.key ? 'var(--gold)' : 'var(--border)'}`,
              background: viewMode === mode.key ? 'var(--gold-bg)' : 'var(--bg-panel)',
              color: viewMode === mode.key ? 'var(--gold)' : 'var(--text-mid)',
              fontSize: 13, fontWeight: 600, cursor: 'pointer',
            }}
          >
            {mode.label}
            {mode.key === 'review' && (() => {
              const unresolved = entries.filter(e => !e.resolved && (e.section || e.errorType)).length;
              return unresolved > 0 ? <span style={{ marginLeft: 6, padding: '1px 6px', borderRadius: 10, background: 'var(--danger)', color: '#fff', fontSize: 11 }}>{unresolved}</span> : null;
            })()}
          </button>
        ))}
      </div>

      {/* ─── Toolbar: Search + Export + Filter ─── */}
      <div className="mql-toolbar">
        <div className="mql-search-wrapper">
          <Search size={16} className="mql-search-icon" />
          <input
            className="mql-input mql-search-input"
            type="text"
            placeholder="Search questions by concept, reasoning, or reference..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button className="mql-search-clear" onClick={() => setSearchQuery('')}>&times;</button>
          )}
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <select
            value={filterResolved}
            onChange={(e) => setFilterResolved(e.target.value)}
            style={{
              padding: '8px 12px', borderRadius: 'var(--r-sm, 8px)',
              border: '1px solid var(--border)', background: 'var(--bg-panel)',
              color: 'var(--text-mid)', fontSize: 12, cursor: 'pointer',
            }}
          >
            <option value="all">All entries</option>
            <option value="unresolved">Unresolved only</option>
            <option value="resolved">Resolved only</option>
          </select>
          <button className="mql-export-btn" onClick={handleExportCSV}>
            <Download size={16} />
            Export CSV
          </button>
        </div>
      </div>

      {searchQuery && (
        <div className="mql-search-results-info">
          Showing {filteredEntries.length} of {entries.length} entries matching &ldquo;{searchQuery}&rdquo;
        </div>
      )}

      {/* ─── All Question Entries (scrollable list) ─── */}
      <div className="mql-entries-list">
        {entries.length === 0 ? (
          <EmptyState
            title="No missed questions logged"
            subtitle="Start logging missed questions from your practice tests to track patterns."
            action={{ label: 'Add Question', onClick: handleAddQuestion }}
          />
        ) : (
          filteredEntries.map((entry, idx) => {
            const globalIdx = entries.findIndex(e => e._localId === entry._localId);
            const topicLabel = entry.concept || entry.section || '';
            return (
              <div
                key={entry._localId}
                id={`mql-entry-${entry._localId}`}
                className="mql-entry"
              >
                {/* Card header */}
                <div className="mql-entry-header">
                  <div className="mql-entry-header-left">
                    <span className="mql-entry-qnum">Q{globalIdx + 1}</span>
                    {topicLabel && <span className="mql-entry-topic">{topicLabel}</span>}
                    {entry.resolved && (
                      <span style={{
                        fontSize: 11, fontWeight: 700, padding: '2px 8px',
                        borderRadius: 'var(--r-pill, 100px)',
                        background: 'var(--success-bg)', color: 'var(--success)',
                        border: '1px solid var(--success-border)',
                      }}>Resolved</span>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <button
                      style={{
                        padding: '4px 10px', borderRadius: 'var(--r-sm, 8px)',
                        border: `1px solid ${entry.resolved ? 'var(--success-border)' : 'var(--border)'}`,
                        background: entry.resolved ? 'var(--success-bg)' : 'transparent',
                        color: entry.resolved ? 'var(--success)' : 'var(--text-lo)',
                        fontSize: 11, fontWeight: 600, cursor: 'pointer',
                      }}
                      onClick={() => handleUpdateEntry(entry._localId, 'resolved', !entry.resolved)}
                      title={entry.resolved ? 'Mark as unresolved' : 'Mark as resolved'}
                    >
                      {entry.resolved ? '✓ Resolved' : 'Mark Resolved'}
                    </button>
                    <button
                      className="mql-entry-close"
                      onClick={() => handleRemoveEntry(entry._localId)}
                      title="Remove this entry"
                      aria-label="Remove entry"
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>

                {/* Section pills */}
                <div className="mql-field-group">
                  <label className="mql-label">SECTION</label>
                  <div className="mql-pills">
                    {SECTIONS.map(section => (
                      <button
                        key={section}
                        className={`mql-pill ${entry.section === section ? 'active' : ''}`}
                        onClick={() => handleUpdateEntry(entry._localId, 'section', section)}
                      >
                        {section}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Question ref + answers */}
                <div className="mql-row-2col">
                  <div className="mql-field-group">
                    <label className="mql-label">QUESTION # ON TEST</label>
                    <input
                      className="mql-input"
                      type="text"
                      placeholder="e.g., Q5 on PT2"
                      value={entry.questionRef || ''}
                      onChange={e => handleUpdateEntry(entry._localId, 'questionRef', e.target.value)}
                    />
                  </div>
                  <div className="mql-field-group">
                    <label className="mql-label">MY ANSWER → CORRECT ANSWER</label>
                    <div className="mql-answer-row">
                      <input
                        className="mql-input mql-answer-input"
                        type="text"
                        placeholder="A"
                        value={entry.myAnswer || ''}
                        onChange={e => handleUpdateEntry(entry._localId, 'myAnswer', e.target.value)}
                      />
                      <span className="mql-arrow">→</span>
                      <input
                        className="mql-input mql-answer-input"
                        type="text"
                        placeholder="C"
                        value={entry.correctAnswer || ''}
                        onChange={e => handleUpdateEntry(entry._localId, 'correctAnswer', e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                {/* Error type pills */}
                <div className="mql-field-group">
                  <label className="mql-label">ERROR TYPE</label>
                  <div className="mql-pills mql-pills-error">
                    {ERROR_TYPES.map(type => (
                      <button
                        key={type.id}
                        className={`mql-pill mql-pill-error ${entry.errorType === type.id ? 'active' : ''}`}
                        style={entry.errorType === type.id ? { background: type.color, borderColor: type.color } : {}}
                        onClick={() => handleUpdateEntry(entry._localId, 'errorType', type.id)}
                      >
                        {type.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Concept */}
                <div className="mql-field-group">
                  <label className="mql-label">CONCEPT BEING TESTED</label>
                  <input
                    className="mql-input"
                    type="text"
                    placeholder="Enter the main concept tested by this question"
                    value={entry.concept || ''}
                    onChange={e => handleUpdateEntry(entry._localId, 'concept', e.target.value)}
                  />
                </div>

                {/* Full mode: detailed fields */}
                {viewMode !== 'quick' && (
                  <>
                    {/* Why wrong */}
                    <div className="mql-field-group">
                      <label className="mql-label">WHY I GOT IT WRONG — IN MY OWN WORDS</label>
                      <textarea
                        className="mql-textarea"
                        placeholder="Explain what went wrong from your perspective..."
                        value={entry.explanation || ''}
                        onChange={e => handleUpdateEntry(entry._localId, 'explanation', e.target.value)}
                      />
                    </div>

                    {/* Correct reasoning */}
                    <div className="mql-field-group">
                      <label className="mql-label">CORRECT REASONING — WRITE THE FULL LOGIC AS IF EXPLAINING IT TO SOMEONE ELSE</label>
                      <textarea
                        className="mql-textarea mql-textarea-lg"
                        placeholder="Walk through the complete logic and reasoning..."
                        value={entry.correctReasoning || ''}
                        onChange={e => handleUpdateEntry(entry._localId, 'correctReasoning', e.target.value)}
                      />
                    </div>

                    {/* Action item */}
                    <div className="mql-field-group">
                      <label className="mql-label">MY ACTION ITEM — WHAT EXACTLY WILL I DO?</label>
                      <textarea
                        className="mql-textarea"
                        placeholder="e.g., Re-read Ch.12 section on meiosis, make 10 Anki cards on this topic..."
                        value={entry.actionItem || ''}
                        onChange={e => handleUpdateEntry(entry._localId, 'actionItem', e.target.value)}
                      />
                    </div>
                  </>
                )}

                {/* Pattern flag + Confidence row */}
                <div className="mql-bottom-row">
                  <div className="mql-field-group mql-field-inline">
                    <label className="mql-label">PATTERN FLAG</label>
                    <div className="mql-pills">
                      {PATTERN_FLAGS.map(flag => (
                        <button
                          key={flag}
                          className={`mql-pill mql-pill-sm ${entry.patternFlag === flag ? 'active' : ''} ${flag.includes('PRIORITY') ? 'mql-pill-priority' : ''}`}
                          onClick={() => handleUpdateEntry(entry._localId, 'patternFlag', flag)}
                        >
                          {flag}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="mql-field-group mql-field-inline">
                    <label className="mql-label">CONFIDENCE AFTER REVIEW (1–5)</label>
                    <div className="mql-confidence-row">
                      {[1, 2, 3, 4, 5].map(num => (
                        <button
                          key={num}
                          className={`mql-conf-btn ${entry.confidence === num ? 'active' : ''}`}
                          onClick={() => handleUpdateEntry(entry._localId, 'confidence', num)}
                        >
                          {num}
                        </button>
                      ))}
                      {saveStatus === 'saved' && (
                        <span className="mql-save-indicator">
                          <Check size={14} /> Saved
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add question button */}
      {!searchQuery && (
        <button className="mql-add-btn" onClick={handleAddQuestion}>
          <Plus size={18} />
          Add missed question
        </button>
      )}

      {/* ─── Test Summary Analysis ─── */}
      <div className="mql-summary-panel">
        <h2 className="mql-summary-title">Test Summary Analysis</h2>
        <p className="mql-summary-subtitle">Complete after filling all question blocks. Bring notes to Saturday's session.</p>

        <div className="mql-summary-section">
          <h3 className="mql-summary-heading">QUESTIONS MISSED BY SECTION</h3>
          <div className="mql-summary-grid">
            {SECTIONS.map(section => (
              <div key={section} className="mql-summary-box">
                <div className="mql-summary-count">{sectionCounts[section]}</div>
                <div className="mql-summary-label">{section}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="mql-summary-section">
          <h3 className="mql-summary-heading">ERROR TYPE BREAKDOWN</h3>
          <div className="mql-summary-grid mql-summary-grid-5">
            {ERROR_TYPES.map(type => (
              <div key={type.id} className="mql-summary-box" style={{ borderTopColor: type.color, borderTopWidth: 3, borderTopStyle: 'solid' }}>
                <div className="mql-summary-count" style={{ color: type.color }}>{errorCounts[type.id]}</div>
                <div className="mql-summary-label">{type.name}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ─── Save button ─── */}
      <div className="mql-save-bar">
        <button
          className="mql-save-btn"
          onClick={handleSaveAll}
          disabled={isSaving}
        >
          {isSaving ? 'Saving...' : hasUnsavedChanges ? 'Save All Entries' : 'All Saved'}
        </button>
        {hasUnsavedChanges && (
          <span className="mql-unsaved-badge">
            <AlertTriangle size={14} /> Unsaved changes
          </span>
        )}
      </div>
    </div>
  );
}

export const __testables = {
  buildMqlSavePayload,
  formatErrorTypeForSave,
  hydrateMqlEntry,
  parseStoredErrorType,
};
