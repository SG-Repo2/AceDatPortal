import React, { useState, useMemo } from 'react';
import { BarChart3, Users, AlertTriangle, TrendingUp, Filter, ChevronDown, ChevronUp } from 'lucide-react';
import { PageShell } from '../../components/common/PageShell';
import { useSubjectCoachScope } from '../../hooks/useSubjectCoachScope';

const ERROR_TYPES = [
  { id: 1, label: 'Type 1', name: 'Never learned it', color: '#e74c3c', action: 'Content review — assign reading, flashcards, or video resources' },
  { id: 2, label: 'Type 2', name: 'Mixed it up', color: '#f39c12', action: 'Talk-through session — work the concept together on the whiteboard' },
  { id: 3, label: 'Type 3', name: "Couldn't apply it", color: '#3498db', action: 'Practice problem sets — give novel scenarios to transfer knowledge' },
  { id: 4, label: 'Type 4', name: 'Silly mistake', color: '#9b59b6', action: 'Process drills — timed practice with step-by-step checklists' },
  { id: 5, label: 'Type 5', name: 'Rushed or panicked', color: '#1abc9c', action: 'Strategy coaching — pacing drills, elimination practice, anxiety mgmt' },
];

const SECTIONS = ['PAT', 'QR'];

function parseErrorTypeId(errorType) {
  if (typeof errorType === 'number') return errorType;
  if (!errorType) return null;
  const match = String(errorType).match(/Type\s*(\d)/i);
  return match ? parseInt(match[1]) : null;
}

export function SubjectCoachMQLPage() {
  const {
    coachName,
    isMasterView,
    activeStudents,
    activeStudentIdSet,
    activeMqlEntries,
    allStudents: students,
  } = useSubjectCoachScope();
  const [selectedStudent, setSelectedStudent] = useState('all');
  const [selectedSection, setSelectedSection] = useState('all');
  const [expandedStudents, setExpandedStudents] = useState({});

  const myStudents = useMemo(
    () => (activeStudents || []).filter((student) => student.status === 'Active' || student.status === 'In progress'),
    [activeStudents],
  );

  const filteredEntries = useMemo(() => {
    let filtered = (activeMqlEntries || []).filter(
      (entry) => activeStudentIdSet.has(entry.studentId) && (entry.section === 'PAT' || entry.section === 'QR'),
    );
    if (selectedStudent !== 'all') {
      filtered = filtered.filter((entry) => entry.studentId === selectedStudent);
    }
    if (selectedSection !== 'all') {
      filtered = filtered.filter((entry) => entry.section === selectedSection);
    }
    return filtered;
  }, [activeMqlEntries, activeStudentIdSet, selectedStudent, selectedSection]);

  // Aggregate stats
  const stats = useMemo(() => {
    const totalEntries = filteredEntries.length;
    const priorityEntries = filteredEntries.filter((e) => (e.patternFlag || '').includes('PRIORITY') || (e.patternFlag || '').includes('3rd'));
    const lowConfidence = filteredEntries.filter((e) => e.confidence && e.confidence <= 2);

    const errorDist = {};
    ERROR_TYPES.forEach((t) => (errorDist[t.id] = 0));
    filteredEntries.forEach((e) => {
      const id = parseErrorTypeId(e.errorType);
      if (id && errorDist[id] !== undefined) errorDist[id]++;
    });

    const sectionDist = {};
    SECTIONS.forEach((s) => (sectionDist[s] = 0));
    filteredEntries.forEach((e) => {
      if (e.section && sectionDist[e.section] !== undefined) sectionDist[e.section]++;
    });

    const studentMap = {};
    filteredEntries.forEach((e) => {
      if (!e.studentId) return;
      if (!studentMap[e.studentId]) {
        studentMap[e.studentId] = { total: 0, priority: 0, errors: {}, sections: {}, lowConf: 0, entries: [] };
        ERROR_TYPES.forEach((t) => (studentMap[e.studentId].errors[t.id] = 0));
        SECTIONS.forEach((s) => (studentMap[e.studentId].sections[s] = 0));
      }
      const sm = studentMap[e.studentId];
      sm.total++;
      sm.entries.push(e);
      if ((e.patternFlag || '').includes('PRIORITY') || (e.patternFlag || '').includes('3rd')) sm.priority++;
      if (e.confidence && e.confidence <= 2) sm.lowConf++;
      const id = parseErrorTypeId(e.errorType);
      if (id) sm.errors[id]++;
      if (e.section) sm.sections[e.section]++;
    });

    Object.keys(studentMap).forEach((sid) => {
      const sm = studentMap[sid];
      let maxType = null, maxCount = 0;
      Object.entries(sm.errors).forEach(([id, count]) => {
        if (count > maxCount) { maxCount = count; maxType = parseInt(id); }
      });
      sm.dominantError = maxType;
      sm.dominantErrorCount = maxCount;
    });

    return { totalEntries, priorityEntries, lowConfidence, errorDist, sectionDist, studentMap };
  }, [filteredEntries]);

  const toggleStudent = (sid) => setExpandedStudents((prev) => ({ ...prev, [sid]: !prev[sid] }));
  const getStudentName = (id) => (students || []).find((s) => s.id === id)?.name || id;

  const maxSectionCount = Math.max(...Object.values(stats.sectionDist), 1);
  const maxErrorCount = Math.max(...Object.values(stats.errorDist), 1);

  return (
    <PageShell
      icon={BarChart3}
      title={isMasterView ? 'Subject Coach MQL' : `${coachName}'s MQL`}
      subtitle={
        isMasterView
          ? 'Missed question analysis for PAT & QR sections across all subject coaches'
          : 'Missed question analysis for PAT & QR sections across your students'
      }
    >
      <div style={{ fontFamily: '"Segoe UI", Tahoma, Geneva, Verdana, sans-serif' }}>

        {/* Guidance */}
        <div style={{ background: 'var(--bg-panel)', border: '1px solid var(--border)', borderRadius: 12, padding: '1.5rem', marginBottom: '1.75rem' }}>
          <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-hi)', margin: '0 0 1rem' }}>How to Use This Dashboard</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
            <div style={{ background: 'var(--bg-deep)', borderRadius: 8, padding: '0.85rem 1rem', borderLeft: '3px solid #e74c3c' }}>
              <strong style={{ fontSize: '0.8rem', color: 'var(--text-hi)', display: 'block', marginBottom: '0.35rem' }}>High Type 1 count?</strong>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-lo)', lineHeight: 1.45, margin: 0 }}>Student needs content review before more practice. Assign targeted PAT/QR resources.</p>
            </div>
            <div style={{ background: 'var(--bg-deep)', borderRadius: 8, padding: '0.85rem 1rem', borderLeft: '3px solid #f39c12' }}>
              <strong style={{ fontSize: '0.8rem', color: 'var(--text-hi)', display: 'block', marginBottom: '0.35rem' }}>Lots of PRIORITY flags?</strong>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-lo)', lineHeight: 1.45, margin: 0 }}>Recurring PAT/QR mistakes — build drills around these concepts in your next session.</p>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
          <Filter size={16} style={{ color: 'var(--text-muted)' }} />
          <select
            className="form-select"
            value={selectedStudent}
            onChange={(e) => setSelectedStudent(e.target.value)}
          >
            <option value="all">All Students</option>
            {myStudents.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <select
            className="form-select"
            value={selectedSection}
            onChange={(e) => setSelectedSection(e.target.value)}
          >
            <option value="all">PAT & QR</option>
            {SECTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        {/* Summary Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.85rem', marginBottom: '1.75rem' }}>
          <div style={{ background: 'var(--bg-panel)', border: '1px solid var(--border)', borderRadius: 10, padding: '1.25rem 1rem', textAlign: 'center' }}>
            <BarChart3 size={22} style={{ color: 'var(--gold)' }} />
            <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--gold)' }}>{stats.totalEntries}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-lo)' }}>Total Missed Questions</div>
          </div>
          <div style={{ background: 'var(--bg-panel)', border: '1px solid var(--border)', borderRadius: 10, padding: '1.25rem 1rem', textAlign: 'center' }}>
            <AlertTriangle size={22} style={{ color: '#e74c3c' }} />
            <div style={{ fontSize: '2rem', fontWeight: 800, color: '#e74c3c' }}>{stats.priorityEntries.length}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-lo)' }}>Priority Flags</div>
          </div>
          <div style={{ background: 'var(--bg-panel)', border: '1px solid var(--border)', borderRadius: 10, padding: '1.25rem 1rem', textAlign: 'center' }}>
            <TrendingUp size={22} style={{ color: '#f39c12' }} />
            <div style={{ fontSize: '2rem', fontWeight: 800, color: '#f39c12' }}>{stats.lowConfidence.length}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-lo)' }}>Low Confidence</div>
          </div>
          <div style={{ background: 'var(--bg-panel)', border: '1px solid var(--border)', borderRadius: 10, padding: '1.25rem 1rem', textAlign: 'center' }}>
            <Users size={22} style={{ color: '#3498db' }} />
            <div style={{ fontSize: '2rem', fontWeight: 800, color: '#3498db' }}>{Object.keys(stats.studentMap).length}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-lo)' }}>Students</div>
          </div>
        </div>

        {/* Charts Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
          {/* Section Breakdown */}
          <div style={{ background: 'var(--bg-panel)', border: '1px solid var(--border)', borderRadius: 10, padding: '1.25rem 1.5rem' }}>
            <h3 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-hi)', margin: '0 0 1rem' }}>PAT vs QR</h3>
            {SECTIONS.map((sec) => (
              <div key={sec} style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.6rem' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-lo)', minWidth: 35, textAlign: 'right' }}>{sec}</div>
                <div style={{ flex: 1, height: 18, background: 'var(--bg-deep)', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ height: '100%', borderRadius: 4, width: `${(stats.sectionDist[sec] / maxSectionCount) * 100}%`, background: 'var(--gold)', transition: 'width 0.4s', minWidth: 2 }} />
                </div>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-hi)', minWidth: 24, textAlign: 'right' }}>{stats.sectionDist[sec]}</div>
              </div>
            ))}
          </div>

          {/* Error Type Breakdown */}
          <div style={{ background: 'var(--bg-panel)', border: '1px solid var(--border)', borderRadius: 10, padding: '1.25rem 1.5rem' }}>
            <h3 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-hi)', margin: '0 0 1rem' }}>Error Type Distribution</h3>
            {ERROR_TYPES.map((type) => (
              <div key={type.id} style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.6rem' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-lo)', minWidth: 120, textAlign: 'right' }}>{type.name}</div>
                <div style={{ flex: 1, height: 18, background: 'var(--bg-deep)', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ height: '100%', borderRadius: 4, width: `${(stats.errorDist[type.id] / maxErrorCount) * 100}%`, background: type.color, transition: 'width 0.4s', minWidth: 2 }} />
                </div>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-hi)', minWidth: 24, textAlign: 'right' }}>{stats.errorDist[type.id]}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Per-Student Breakdown */}
        <div style={{ marginBottom: '2rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-hi)', margin: '0 0 0.25rem' }}>Per-Student Analysis</h3>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-lo)', margin: '0 0 1rem' }}>Click a student to see PAT & QR error details</p>

          {Object.entries(stats.studentMap)
            .sort(([, a], [, b]) => b.priority - a.priority || b.total - a.total)
            .map(([studentId, sm]) => {
              const isExpanded = expandedStudents[studentId];
              const dominantType = ERROR_TYPES.find((t) => t.id === sm.dominantError);
              const name = getStudentName(studentId);

              return (
                <div key={studentId} style={{ background: 'var(--bg-panel)', border: '1px solid var(--border)', borderRadius: 10, marginBottom: '0.65rem', overflow: 'hidden' }}>
                  <div
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.85rem 1.25rem', cursor: 'pointer' }}
                    onClick={() => toggleStudent(studentId)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--text-hi)' }}>{name}</span>
                      <span style={{ fontSize: '0.72rem', background: 'rgba(201,168,76,0.12)', color: 'var(--gold)', padding: '0.2rem 0.55rem', borderRadius: 12, fontWeight: 600 }}>{sm.total} missed</span>
                      {sm.priority > 0 && (
                        <span style={{ fontSize: '0.72rem', background: 'rgba(231,76,60,0.12)', color: '#e74c3c', padding: '0.2rem 0.55rem', borderRadius: 12, fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <AlertTriangle size={12} /> {sm.priority} priority
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--text-lo)' }}>
                      {dominantType && (
                        <span style={{ fontSize: '0.7rem', color: '#fff', background: dominantType.color, padding: '0.2rem 0.6rem', borderRadius: 12, fontWeight: 600 }}>
                          Dominant: {dominantType.name} ({sm.dominantErrorCount})
                        </span>
                      )}
                      {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </div>
                  </div>

                  {isExpanded && (
                    <div style={{ padding: '0 1.25rem 1.25rem', borderTop: '1px solid var(--border)' }}>
                      {/* PAT vs QR heatmap */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.5rem', margin: '1rem 0' }}>
                        {SECTIONS.map((sec) => (
                          <div
                            key={sec}
                            style={{
                              borderRadius: 6, padding: '0.6rem 0.25rem', textAlign: 'center', border: '1px solid var(--border)',
                              background: sm.sections[sec] > 0
                                ? `rgba(201,168,76,${Math.min(0.15 + (sm.sections[sec] / Math.max(sm.total, 1)) * 0.85, 1)})`
                                : 'var(--bg-deep)',
                            }}
                          >
                            <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-hi)' }}>{sm.sections[sec]}</div>
                            <div style={{ fontSize: '0.65rem', color: 'var(--text-lo)', marginTop: '0.15rem' }}>{sec}</div>
                          </div>
                        ))}
                      </div>

                      {/* Error type mini bars */}
                      <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap', marginBottom: '0.85rem' }}>
                        {ERROR_TYPES.map((type) => (
                          <div key={type.id} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                            <span style={{ width: 8, height: 8, borderRadius: '50%', background: type.color, flexShrink: 0 }} />
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-lo)' }}>{type.name}</span>
                            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-hi)' }}>{sm.errors[type.id]}</span>
                          </div>
                        ))}
                      </div>

                      {dominantType && (
                        <div style={{ background: 'rgba(201,168,76,0.08)', border: '1px solid rgba(201,168,76,0.2)', borderRadius: 8, padding: '0.75rem 1rem', fontSize: '0.8rem', color: 'var(--text-hi)', lineHeight: 1.5, marginBottom: '0.75rem' }}>
                          <strong>Coaching Recommendation:</strong> {dominantType.action}
                        </div>
                      )}

                      {sm.entries.filter((e) => (e.patternFlag || '').includes('PRIORITY') || (e.patternFlag || '').includes('3rd')).length > 0 && (
                        <div style={{ background: 'rgba(231,76,60,0.05)', border: '1px solid rgba(231,76,60,0.15)', borderRadius: 8, padding: '0.75rem 1rem' }}>
                          <strong style={{ color: '#e74c3c', fontSize: '0.82rem' }}>Priority Items:</strong>
                          {sm.entries
                            .filter((e) => (e.patternFlag || '').includes('PRIORITY') || (e.patternFlag || '').includes('3rd'))
                            .map((e, i) => (
                              <div key={i} style={{ display: 'flex', gap: '0.5rem', alignItems: 'baseline', marginTop: '0.4rem', fontSize: '0.78rem', color: 'var(--text-mid, #bbb)', flexWrap: 'wrap' }}>
                                <span style={{ background: 'var(--bg-deep)', padding: '0.1rem 0.4rem', borderRadius: 4, fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-lo)' }}>{e.section || '—'}</span>
                                <span style={{ fontWeight: 600, color: 'var(--text-hi)' }}>{e.concept || e.questionReference || 'Unspecified'}</span>
                                {e.actionItem && <span style={{ fontStyle: 'italic', color: 'var(--text-lo)', fontSize: '0.75rem' }}>{e.actionItem}</span>}
                              </div>
                            ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

          {Object.keys(stats.studentMap).length === 0 && (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-lo)', fontSize: '0.9rem' }}>
              No PAT or QR missed questions logged yet by your students.
            </div>
          )}
        </div>
      </div>
    </PageShell>
  );
}

export const SarahMQLPage = SubjectCoachMQLPage;
