import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { usePortalWithToast } from '../../hooks/usePortalWithToast';
import { FileText, Save, Clock, CheckCircle, AlertTriangle, ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';

const CHAR_LIMIT = 4500;

function getCharColor(count) {
  if (count > CHAR_LIMIT) return 'var(--danger)';
  if (count > CHAR_LIMIT * 0.9) return 'var(--warning)';
  if (count > CHAR_LIMIT * 0.75) return 'var(--gold)';
  return 'var(--success)';
}

function getStatusLabel(status) {
  switch (status) {
    case 'draft': return 'Draft';
    case 'in-review': return 'In Review';
    case 'revised': return 'Revised';
    case 'final': return 'Final';
    default: return status || 'Draft';
  }
}

function getStatusColor(status) {
  switch (status) {
    case 'draft': return 'var(--gold)';
    case 'in-review': return 'var(--text-lo)';
    case 'revised': return 'var(--warning)';
    case 'final': return 'var(--success)';
    default: return 'var(--text-muted)';
  }
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export function StudentStatementEditorPage() {
  const {
    currentStudent,
    personalStatements,
    savePersonalStatement,
    updatePersonalStatement,
    deletePersonalStatement,
  } = usePortalWithToast();

  const [content, setContent] = useState('');
  const [activeVersionId, setActiveVersionId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState(null);
  const [showHistory, setShowHistory] = useState(false);
  const [expandedFeedback, setExpandedFeedback] = useState(null);
  const textareaRef = useRef(null);
  const autoSaveTimer = useRef(null);

  // Filter personal statements for current student
  const myStatements = useMemo(() => {
    if (!currentStudent?.id) return [];
    return personalStatements
      .filter(s => s.studentId === currentStudent.id)
      .sort((a, b) => (b.version || 0) - (a.version || 0));
  }, [personalStatements, currentStudent]);

  const activeVersion = useMemo(() => {
    if (!activeVersionId) return myStatements[0] || null;
    return myStatements.find(s => s.id === activeVersionId || s._id === activeVersionId) || myStatements[0] || null;
  }, [myStatements, activeVersionId]);

  // Load active version content
  useEffect(() => {
    if (activeVersion) {
      setContent(activeVersion.content || '');
      setActiveVersionId(activeVersion.id || activeVersion._id);
    }
  }, [activeVersion?.id, activeVersion?._id]);

  // Auto-save after 2 seconds of inactivity
  const handleContentChange = useCallback((e) => {
    const newContent = e.target.value;
    setContent(newContent);

    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => {
      if (activeVersion && newContent !== activeVersion.content) {
        handleSave(newContent);
      }
    }, 2000);
  }, [activeVersion]);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    };
  }, []);

  const handleSave = useCallback(async (text) => {
    if (!currentStudent?.id) return;
    const saveContent = text !== undefined ? text : content;
    setSaving(true);

    try {
      if (activeVersion) {
        await updatePersonalStatement(activeVersion.id || activeVersion._id, {
          content: saveContent,
          updatedAt: new Date().toISOString(),
        });
      } else {
        await savePersonalStatement(currentStudent.id, {
          version: 1,
          status: 'draft',
          content: saveContent,
          feedback: '',
        });
      }
      setLastSaved(new Date());
    } catch (err) {
      console.error('Failed to save:', err);
    } finally {
      setSaving(false);
    }
  }, [activeVersion, content, currentStudent, savePersonalStatement, updatePersonalStatement]);

  const handleNewVersion = useCallback(async () => {
    if (!currentStudent?.id) return;
    const nextVersion = myStatements.length > 0
      ? Math.max(...myStatements.map(s => s.version || 0)) + 1
      : 1;

    const newStatement = await savePersonalStatement(currentStudent.id, {
      version: nextVersion,
      status: 'draft',
      content: content || '',
      feedback: '',
    });

    if (newStatement) {
      setActiveVersionId(newStatement.id || newStatement._id);
    }
  }, [currentStudent, myStatements, content, savePersonalStatement]);

  const handleDeleteVersion = useCallback(async (versionId) => {
    if (!window.confirm('Delete this version? This cannot be undone.')) return;
    await deletePersonalStatement(versionId);
    if (activeVersionId === versionId) {
      setActiveVersionId(null);
      setContent('');
    }
  }, [activeVersionId, deletePersonalStatement]);

  const charCount = content.length;
  const charRemaining = CHAR_LIMIT - charCount;
  const charPct = Math.min((charCount / CHAR_LIMIT) * 100, 100);
  const isOverLimit = charCount > CHAR_LIMIT;

  if (!currentStudent) {
    return <div style={{ padding: 40, color: 'var(--text-muted)' }}>Loading...</div>;
  }

  return (
    <div className="animate-in">
      {/* Header */}
      <div style={{
        background: 'var(--gold-bg)',
        border: '1px solid var(--gold-border)',
        borderRadius: 'var(--r-xl)',
        padding: '24px 28px',
        marginBottom: 20,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
          <FileText size={20} style={{ color: 'var(--gold)' }} />
          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '2px', textTransform: 'uppercase', color: 'var(--gold-dim)' }}>
            Personal Statement Editor
          </div>
        </div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 700, color: 'var(--text-hi)', marginBottom: 6 }}>
          Write & Refine Your Personal Statement
        </div>
        <div style={{ fontSize: 13, color: 'var(--text-lo)', lineHeight: 1.6 }}>
          AADSAS personal statements have a <strong>4,500 character limit</strong> (including spaces).
          Grammarly will check your writing automatically if you have the{' '}
          <a href="https://www.grammarly.com/browser" target="_blank" rel="noopener noreferrer"
            style={{ color: 'var(--gold)', textDecoration: 'underline' }}>
            Grammarly browser extension
          </a>{' '}installed.
        </div>
      </div>

      <div className="resp-grid-2col" style={{ gap: 16 }}>
        {/* Main Editor */}
        <div className="panel" style={{ minHeight: 500 }}>
          <div className="panel-header" style={{ flexWrap: 'wrap', gap: 8 }}>
            <span className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {activeVersion ? `Version ${activeVersion.version}` : 'New Statement'}
              {activeVersion && (
                <span className="tag" style={{
                  background: getStatusColor(activeVersion.status) + '22',
                  color: getStatusColor(activeVersion.status),
                  fontSize: 10,
                  padding: '2px 8px',
                }}>
                  {getStatusLabel(activeVersion.status)}
                </span>
              )}
            </span>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              {saving && (
                <span style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Clock size={12} /> Saving...
                </span>
              )}
              {!saving && lastSaved && (
                <span style={{ fontSize: 11, color: 'var(--success)', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <CheckCircle size={12} /> Saved
                </span>
              )}
              <button
                className="btn btn-gold"
                onClick={() => handleSave()}
                disabled={saving}
                style={{ fontSize: 12, padding: '6px 14px' }}
              >
                <Save size={13} /> Save
              </button>
            </div>
          </div>

          {/* Textarea with Grammarly support */}
          <div style={{ position: 'relative' }}>
            <textarea
              ref={textareaRef}
              value={content}
              onChange={handleContentChange}
              placeholder="Begin writing your personal statement here...

Tell your story. Why dentistry? What experiences shaped your path? What kind of dentist do you want to become?

Tips:
• Lead with a specific moment or experience
• Show, don't tell — use concrete details
• Connect your past to your future in dentistry
• Be authentic — admissions committees read thousands of these
• Every sentence should earn its place"
              data-gramm="true"
              data-gramm_editor="true"
              data-enable-grammarly="true"
              spellCheck="true"
              style={{
                width: '100%',
                minHeight: 380,
                padding: '16px 18px',
                border: `1.5px solid ${isOverLimit ? 'var(--danger)' : 'var(--border)'}`,
                borderRadius: 'var(--r-md)',
                background: 'var(--bg-panel-hover)',
                color: 'var(--text-hi)',
                fontSize: 14,
                lineHeight: 1.7,
                fontFamily: "'Georgia', 'Times New Roman', serif",
                resize: 'vertical',
                outline: 'none',
                transition: 'border-color 0.15s',
              }}
              onFocus={(e) => {
                if (!isOverLimit) e.target.style.borderColor = 'var(--gold)';
              }}
              onBlur={(e) => {
                if (!isOverLimit) e.target.style.borderColor = 'var(--border)';
              }}
            />
          </div>

          {/* Character Counter Bar */}
          <div style={{ marginTop: 12 }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 6,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {isOverLimit && (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--danger)', fontSize: 12, fontWeight: 600 }}>
                    <AlertTriangle size={14} />
                    Over limit by {Math.abs(charRemaining)} characters
                  </span>
                )}
                {!isOverLimit && charCount > 0 && (
                  <span style={{ fontSize: 12, color: 'var(--text-lo)' }}>
                    {charRemaining} characters remaining
                  </span>
                )}
              </div>
              <div style={{ fontSize: 13, fontWeight: 700, color: getCharColor(charCount), fontVariantNumeric: 'tabular-nums' }}>
                {charCount.toLocaleString()} / {CHAR_LIMIT.toLocaleString()}
              </div>
            </div>

            {/* Progress bar */}
            <div style={{
              height: 6,
              borderRadius: 3,
              background: 'var(--border)',
              overflow: 'hidden',
            }}>
              <div style={{
                height: '100%',
                width: `${Math.min(charPct, 100)}%`,
                borderRadius: 3,
                background: getCharColor(charCount),
                transition: 'width 0.2s ease, background 0.2s ease',
              }} />
            </div>

            {/* Character breakdown */}
            <div style={{ display: 'flex', gap: 16, marginTop: 8, fontSize: 11, color: 'var(--text-muted)' }}>
              <span>Words: {content.trim() ? content.trim().split(/\s+/).length : 0}</span>
              <span>Paragraphs: {content.trim() ? content.trim().split(/\n\s*\n/).filter(Boolean).length : 0}</span>
              <span>Sentences: ~{content.trim() ? content.trim().split(/[.!?]+\s/).filter(Boolean).length : 0}</span>
            </div>
          </div>

          {/* Coach Feedback Section */}
          {activeVersion?.feedback && (
            <div style={{
              marginTop: 16,
              padding: '14px 16px',
              borderRadius: 'var(--r-md)',
              background: 'var(--gold-bg)',
              border: '1px solid var(--gold-border)',
            }}>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: 6 }}>
                Coach Feedback
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-hi)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                {activeVersion.feedback}
              </div>
            </div>
          )}
        </div>

        {/* Right Sidebar: Version History + Tips */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Version History */}
          <div className="panel">
            <div className="panel-header">
              <span className="panel-title" style={{ fontSize: 13 }}>Versions</span>
              <button
                className="btn btn-gold"
                onClick={handleNewVersion}
                style={{ fontSize: 11, padding: '4px 10px' }}
              >
                <Plus size={12} /> New Version
              </button>
            </div>

            {myStatements.length === 0 ? (
              <div style={{ padding: '20px 16px', color: 'var(--text-muted)', fontSize: 13, textAlign: 'center' }}>
                No versions yet. Start writing above and save to create your first version.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {myStatements.map((stmt) => {
                  const isActive = (stmt.id || stmt._id) === activeVersionId;
                  return (
                    <div
                      key={stmt.id || stmt._id}
                      style={{
                        padding: '10px 14px',
                        borderRadius: 8,
                        border: `1.5px solid ${isActive ? 'var(--gold)' : 'var(--border)'}`,
                        background: isActive ? 'var(--gold-bg)' : 'transparent',
                        cursor: 'pointer',
                        transition: 'all 0.15s',
                      }}
                      onClick={() => {
                        setActiveVersionId(stmt.id || stmt._id);
                        setContent(stmt.content || '');
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-hi)' }}>
                          Version {stmt.version}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span className="tag" style={{
                            background: getStatusColor(stmt.status) + '22',
                            color: getStatusColor(stmt.status),
                            fontSize: 9,
                            padding: '1px 6px',
                          }}>
                            {getStatusLabel(stmt.status)}
                          </span>
                          <button
                            onClick={(e) => { e.stopPropagation(); handleDeleteVersion(stmt.id || stmt._id); }}
                            style={{
                              background: 'none', border: 'none', cursor: 'pointer',
                              color: 'var(--text-muted)', padding: 2,
                            }}
                            title="Delete version"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                        {(stmt.content || '').length.toLocaleString()} chars
                        {stmt.updatedAt && ` · ${formatDate(stmt.updatedAt)}`}
                      </div>
                      {stmt.feedback && (
                        <div
                          style={{ fontSize: 11, color: 'var(--gold)', marginTop: 4, cursor: 'pointer' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            setExpandedFeedback(expandedFeedback === stmt.id ? null : stmt.id);
                          }}
                        >
                          {expandedFeedback === stmt.id ? (
                            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                              <ChevronUp size={11} /> Hide feedback
                            </span>
                          ) : (
                            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                              <ChevronDown size={11} /> View feedback
                            </span>
                          )}
                        </div>
                      )}
                      {expandedFeedback === stmt.id && stmt.feedback && (
                        <div style={{
                          marginTop: 6, padding: '8px 10px',
                          borderRadius: 6, background: 'var(--bg-panel-hover)',
                          fontSize: 12, color: 'var(--text-lo)', lineHeight: 1.5,
                          whiteSpace: 'pre-wrap',
                        }}>
                          {stmt.feedback}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Writing Tips */}
          <div className="panel">
            <div className="panel-header">
              <span className="panel-title" style={{ fontSize: 13 }}>Writing Tips</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12, color: 'var(--text-lo)', lineHeight: 1.5 }}>
              <div style={{ padding: '8px 12px', borderRadius: 8, background: 'var(--bg-panel-hover)', border: '1px solid var(--border)' }}>
                <strong style={{ color: 'var(--text-hi)' }}>Open strong.</strong> Your first sentence should hook the reader. Avoid clichés like "I've always wanted to be a dentist."
              </div>
              <div style={{ padding: '8px 12px', borderRadius: 8, background: 'var(--bg-panel-hover)', border: '1px solid var(--border)' }}>
                <strong style={{ color: 'var(--text-hi)' }}>Show, don't tell.</strong> Instead of "I'm compassionate," describe a moment where your compassion was evident.
              </div>
              <div style={{ padding: '8px 12px', borderRadius: 8, background: 'var(--bg-panel-hover)', border: '1px solid var(--border)' }}>
                <strong style={{ color: 'var(--text-hi)' }}>Be specific.</strong> Name real experiences, people, and moments. Specificity is what makes a statement memorable.
              </div>
              <div style={{ padding: '8px 12px', borderRadius: 8, background: 'var(--bg-panel-hover)', border: '1px solid var(--border)' }}>
                <strong style={{ color: 'var(--text-hi)' }}>Connect past → future.</strong> Bridge your experiences to your vision as a dentist. What will you bring to the profession?
              </div>
              <div style={{ padding: '8px 12px', borderRadius: 8, background: 'var(--bg-panel-hover)', border: '1px solid var(--border)' }}>
                <strong style={{ color: 'var(--text-hi)' }}>Cut ruthlessly.</strong> At 4,500 characters, every word must earn its place. Remove filler and redundancy.
              </div>
            </div>
          </div>

          {/* Grammarly Status */}
          <div className="panel" style={{ padding: '14px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <img
                src="https://cdn.worldvectorlogo.com/logos/grammarly-1.svg"
                alt="Grammarly"
                style={{ width: 18, height: 18 }}
                onError={(e) => { e.target.style.display = 'none'; }}
              />
              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-hi)' }}>Grammarly Integration</span>
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-lo)', lineHeight: 1.5 }}>
              Install the free{' '}
              <a href="https://www.grammarly.com/browser" target="_blank" rel="noopener noreferrer"
                style={{ color: 'var(--gold)', textDecoration: 'underline' }}>
                Grammarly browser extension
              </a>{' '}
              for real-time grammar, spelling, and clarity checks directly in the editor above. It works automatically — no setup needed.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
