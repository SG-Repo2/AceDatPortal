import React, { useState, useMemo } from 'react';
import { usePortal } from '../../app/providers/PortalProvider';
import { BarChart3, Users, AlertTriangle, TrendingUp, Filter, ChevronDown, ChevronUp } from 'lucide-react';

const ERROR_TYPES = [
  { id: 1, label: 'Type 1', name: 'Never learned it', color: '#e74c3c', action: 'Content review — assign reading, flashcards, or video resources' },
  { id: 2, label: 'Type 2', name: 'Mixed it up', color: '#f39c12', action: 'Talk-through session — work the concept together on the whiteboard' },
  { id: 3, label: 'Type 3', name: "Couldn't apply it", color: '#3498db', action: 'Practice problem sets — give novel scenarios to transfer knowledge' },
  { id: 4, label: 'Type 4', name: 'Silly mistake', color: '#9b59b6', action: 'Process drills — timed practice with step-by-step checklists' },
  { id: 5, label: 'Type 5', name: 'Rushed or panicked', color: '#1abc9c', action: 'Strategy coaching — pacing drills, elimination practice, anxiety mgmt' },
];

const SECTIONS = ['Bio', 'GChem', 'OChem', 'PAT', 'QR', 'RC', 'SNS'];

function parseErrorTypeId(errorType) {
  if (typeof errorType === 'number') return errorType;
  if (!errorType) return null;
  const match = String(errorType).match(/Type\s*(\d)/i);
  return match ? parseInt(match[1]) : null;
}

export function CoachMQLAggregator() {
  const { students, mqlEntries } = usePortal();
  const [selectedStudent, setSelectedStudent] = useState('all');
  const [selectedSection, setSelectedSection] = useState('all');
  const [expandedStudents, setExpandedStudents] = useState({});

  const filteredEntries = useMemo(() => {
    let filtered = mqlEntries || [];
    if (selectedStudent !== 'all') {
      filtered = filtered.filter(e => e.studentId === selectedStudent);
    }
    if (selectedSection !== 'all') {
      filtered = filtered.filter(e => e.section === selectedSection);
    }
    return filtered;
  }, [mqlEntries, selectedStudent, selectedSection]);

  // ── Aggregate stats ──
  const stats = useMemo(() => {
    const totalEntries = filteredEntries.length;
    const priorityEntries = filteredEntries.filter(e => (e.patternFlag || '').includes('PRIORITY') || (e.patternFlag || '').includes('3rd'));
    const lowConfidence = filteredEntries.filter(e => e.confidence && e.confidence <= 2);

    // Error type distribution
    const errorDist = {};
    ERROR_TYPES.forEach(t => errorDist[t.id] = 0);
    filteredEntries.forEach(e => {
      const id = parseErrorTypeId(e.errorType);
      if (id && errorDist[id] !== undefined) errorDist[id]++;
    });

    // Section distribution
    const sectionDist = {};
    SECTIONS.forEach(s => sectionDist[s] = 0);
    filteredEntries.forEach(e => {
      if (e.section && sectionDist[e.section] !== undefined) sectionDist[e.section]++;
    });

    // Per-student breakdown
    const studentMap = {};
    filteredEntries.forEach(e => {
      if (!e.studentId) return;
      if (!studentMap[e.studentId]) {
        studentMap[e.studentId] = { total: 0, priority: 0, errors: {}, sections: {}, lowConf: 0, entries: [] };
        ERROR_TYPES.forEach(t => studentMap[e.studentId].errors[t.id] = 0);
        SECTIONS.forEach(s => studentMap[e.studentId].sections[s] = 0);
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

    // Find dominant error per student
    Object.keys(studentMap).forEach(sid => {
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

  const activeStudents = (students || []).filter(s => s.status === 'Active' || s.status === 'In progress');

  const toggleStudent = (sid) => {
    setExpandedStudents(prev => ({ ...prev, [sid]: !prev[sid] }));
  };

  const getStudentName = (id) => {
    const s = (students || []).find(st => st.id === id);
    return s ? s.name : id;
  };

  const maxSectionCount = Math.max(...Object.values(stats.sectionDist), 1);
  const maxErrorCount = Math.max(...Object.values(stats.errorDist), 1);

  return (
    <div className="animate-in" style={styles.container}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>MQL Aggregator</h1>
          <p style={styles.subtitle}>Cross-student error analysis for tutoring & scheduling decisions</p>
        </div>
      </div>

      {/* ─── Coach Guidance Panel ─── */}
      <div style={styles.guidancePanel}>
        <h3 style={styles.guidanceTitle}>How to Use This Dashboard</h3>
        <div style={styles.guidanceGrid}>
          <div style={{ ...styles.guidanceCard, borderLeftColor: '#e74c3c' }}>
            <strong style={styles.guidanceStrong}>High Type 1 (Knowledge Gap) count?</strong>
            <p style={styles.guidanceText}>Student needs content review before more practice tests. Assign targeted reading or video resources.</p>
          </div>
          <div style={{ ...styles.guidanceCard, borderLeftColor: '#f39c12' }}>
            <strong style={styles.guidanceStrong}>High Type 2 (Conceptual Misfire)?</strong>
            <p style={styles.guidanceText}>Dedicate session time to whiteboard walk-throughs. This is where your coaching adds the most value.</p>
          </div>
          <div style={{ ...styles.guidanceCard, borderLeftColor: '#9b59b6' }}>
            <strong style={styles.guidanceStrong}>Lots of PRIORITY flags?</strong>
            <p style={styles.guidanceText}>Recurring mistakes — these are the #1 items for Saturday sessions. Build drills around these concepts.</p>
          </div>
          <div style={{ ...styles.guidanceCard, borderLeftColor: '#1abc9c' }}>
            <strong style={styles.guidanceStrong}>Scheduling insight</strong>
            <p style={styles.guidanceText}>Students with high total missed Qs or low confidence need more frequent sessions. Prioritize them this week.</p>
          </div>
        </div>
      </div>

      {/* ─── Filters ─── */}
      <div style={styles.filterBar}>
        <div style={styles.filterGroup}>
          <Filter size={16} style={{ color: 'var(--text-muted)' }} />
          <select
            style={styles.select}
            value={selectedStudent}
            onChange={e => setSelectedStudent(e.target.value)}
          >
            <option value="all">All Students</option>
            {activeStudents.map(s => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          <select
            style={styles.select}
            value={selectedSection}
            onChange={e => setSelectedSection(e.target.value)}
          >
            <option value="all">All Sections</option>
            {SECTIONS.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {/* ─── Summary Cards ─── */}
      <div style={styles.summaryRow}>
        <div style={styles.summaryCard}>
          <BarChart3 size={22} style={{ color: 'var(--gold)' }} />
          <div style={styles.summaryNum}>{stats.totalEntries}</div>
          <div style={styles.summaryLabel}>Total Missed Questions</div>
        </div>
        <div style={styles.summaryCard}>
          <AlertTriangle size={22} style={{ color: '#e74c3c' }} />
          <div style={{ ...styles.summaryNum, color: '#e74c3c' }}>{stats.priorityEntries.length}</div>
          <div style={styles.summaryLabel}>Priority Flags (3rd+ miss)</div>
        </div>
        <div style={styles.summaryCard}>
          <TrendingUp size={22} style={{ color: '#f39c12' }} />
          <div style={{ ...styles.summaryNum, color: '#f39c12' }}>{stats.lowConfidence.length}</div>
          <div style={styles.summaryLabel}>Low Confidence (1-2)</div>
        </div>
        <div style={styles.summaryCard}>
          <Users size={22} style={{ color: '#3498db' }} />
          <div style={{ ...styles.summaryNum, color: '#3498db' }}>{Object.keys(stats.studentMap).length}</div>
          <div style={styles.summaryLabel}>Students with Entries</div>
        </div>
      </div>

      {/* ─── Charts Row ─── */}
      <div style={styles.chartsRow}>
        {/* Section Breakdown Bar Chart */}
        <div style={styles.chartPanel}>
          <h3 style={styles.chartTitle}>Missed Questions by Section</h3>
          <div style={styles.barChart}>
            {SECTIONS.map(sec => (
              <div key={sec} style={styles.barRow}>
                <div style={styles.barLabel}>{sec}</div>
                <div style={styles.barTrack}>
                  <div
                    style={{
                      ...styles.barFill,
                      width: `${(stats.sectionDist[sec] / maxSectionCount) * 100}%`,
                      background: 'var(--gold)',
                    }}
                  />
                </div>
                <div style={styles.barCount}>{stats.sectionDist[sec]}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Error Type Breakdown */}
        <div style={styles.chartPanel}>
          <h3 style={styles.chartTitle}>Error Type Distribution</h3>
          <div style={styles.barChart}>
            {ERROR_TYPES.map(type => (
              <div key={type.id} style={styles.barRow}>
                <div style={{ ...styles.barLabel, minWidth: 120 }}>{type.name}</div>
                <div style={styles.barTrack}>
                  <div
                    style={{
                      ...styles.barFill,
                      width: `${(stats.errorDist[type.id] / maxErrorCount) * 100}%`,
                      background: type.color,
                    }}
                  />
                </div>
                <div style={styles.barCount}>{stats.errorDist[type.id]}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ─── Per-Student Breakdown ─── */}
      <div style={styles.studentSection}>
        <h3 style={styles.sectionTitle}>Per-Student Analysis</h3>
        <p style={styles.sectionSubtitle}>Click a student to see their error details and recommended coaching actions</p>

        {Object.entries(stats.studentMap)
          .sort(([, a], [, b]) => b.priority - a.priority || b.total - a.total)
          .map(([studentId, sm]) => {
            const isExpanded = expandedStudents[studentId];
            const dominantType = ERROR_TYPES.find(t => t.id === sm.dominantError);
            const name = getStudentName(studentId);

            return (
              <div key={studentId} style={styles.studentCard}>
                <div
                  style={styles.studentHeader}
                  onClick={() => toggleStudent(studentId)}
                >
                  <div style={styles.studentHeaderLeft}>
                    <span style={styles.studentName}>{name}</span>
                    <span style={styles.studentBadge}>{sm.total} missed</span>
                    {sm.priority > 0 && (
                      <span style={styles.priorityBadge}>
                        <AlertTriangle size={12} /> {sm.priority} priority
                      </span>
                    )}
                  </div>
                  <div style={styles.studentHeaderRight}>
                    {dominantType && (
                      <span style={{ ...styles.dominantBadge, background: dominantType.color }}>
                        Dominant: {dominantType.name} ({sm.dominantErrorCount})
                      </span>
                    )}
                    {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </div>
                </div>

                {isExpanded && (
                  <div style={styles.studentBody}>
                    {/* Mini section heatmap */}
                    <div style={styles.miniGrid}>
                      {SECTIONS.map(sec => (
                        <div
                          key={sec}
                          style={{
                            ...styles.miniCell,
                            background: sm.sections[sec] > 0
                              ? `rgba(201,168,76,${Math.min(0.15 + (sm.sections[sec] / Math.max(sm.total, 1)) * 0.85, 1)})`
                              : 'var(--bg-deep)',
                          }}
                        >
                          <div style={styles.miniCount}>{sm.sections[sec]}</div>
                          <div style={styles.miniLabel}>{sec}</div>
                        </div>
                      ))}
                    </div>

                    {/* Error type mini bars */}
                    <div style={styles.miniErrors}>
                      {ERROR_TYPES.map(type => (
                        <div key={type.id} style={styles.miniErrorRow}>
                          <span style={{ ...styles.miniErrorDot, background: type.color }} />
                          <span style={styles.miniErrorName}>{type.name}</span>
                          <span style={styles.miniErrorCount}>{sm.errors[type.id]}</span>
                        </div>
                      ))}
                    </div>

                    {/* Coaching recommendation */}
                    {dominantType && (
                      <div style={styles.recommendation}>
                        <strong>Coaching Recommendation:</strong> {dominantType.action}
                      </div>
                    )}

                    {/* Priority items list */}
                    {sm.entries.filter(e => (e.patternFlag || '').includes('PRIORITY') || (e.patternFlag || '').includes('3rd')).length > 0 && (
                      <div style={styles.priorityList}>
                        <strong style={{ color: '#e74c3c', fontSize: '0.82rem' }}>Priority Items to Address:</strong>
                        {sm.entries
                          .filter(e => (e.patternFlag || '').includes('PRIORITY') || (e.patternFlag || '').includes('3rd'))
                          .map((e, i) => (
                            <div key={i} style={styles.priorityItem}>
                              <span style={styles.prioritySection}>{e.section || '—'}</span>
                              <span style={styles.priorityConcept}>{e.concept || e.questionReference || 'Unspecified concept'}</span>
                              {e.actionItem && <span style={styles.priorityAction}>{e.actionItem}</span>}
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
          <div style={styles.emptyState}>
            No MQL entries found. Students need to log missed questions from their practice tests.
          </div>
        )}
      </div>
    </div>
  );
}

/* ══════════════════════════════════
   Inline Styles
   ══════════════════════════════════ */
const styles = {
  container: {
    padding: '1.5rem 2rem',
    maxWidth: 1100,
    margin: '0 auto',
    fontFamily: '"Segoe UI", Tahoma, Geneva, Verdana, sans-serif',
  },
  header: {
    marginBottom: '1.5rem',
  },
  title: {
    fontSize: '1.5rem',
    fontWeight: 700,
    color: 'var(--text-hi)',
    margin: 0,
  },
  subtitle: {
    fontSize: '0.85rem',
    color: 'var(--text-muted)',
    margin: '0.25rem 0 0',
  },

  // Guidance
  guidancePanel: {
    background: 'var(--bg-panel)',
    border: '1px solid var(--border)',
    borderRadius: 12,
    padding: '1.5rem',
    marginBottom: '1.75rem',
  },
  guidanceTitle: {
    fontSize: '0.95rem',
    fontWeight: 700,
    color: 'var(--text-hi)',
    margin: '0 0 1rem',
  },
  guidanceGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '0.75rem',
  },
  guidanceCard: {
    background: 'var(--bg-deep)',
    borderRadius: 8,
    padding: '0.85rem 1rem',
    borderLeft: '3px solid',
  },
  guidanceStrong: {
    fontSize: '0.8rem',
    color: 'var(--text-hi)',
    display: 'block',
    marginBottom: '0.35rem',
  },
  guidanceText: {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    lineHeight: 1.45,
    margin: 0,
  },

  // Filters
  filterBar: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    marginBottom: '1.5rem',
  },
  filterGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  select: {
    background: 'var(--bg-panel)',
    border: '1px solid var(--border)',
    borderRadius: 8,
    padding: '0.5rem 0.85rem',
    color: 'var(--text-hi)',
    fontSize: '0.85rem',
    fontFamily: 'inherit',
    cursor: 'pointer',
  },

  // Summary cards
  summaryRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
    gap: '0.85rem',
    marginBottom: '1.75rem',
  },
  summaryCard: {
    background: 'var(--bg-panel)',
    border: '1px solid var(--border)',
    borderRadius: 10,
    padding: '1.25rem 1rem',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '0.35rem',
  },
  summaryNum: {
    fontSize: '2rem',
    fontWeight: 800,
    color: 'var(--gold)',
  },
  summaryLabel: {
    fontSize: '0.72rem',
    color: 'var(--text-muted)',
    letterSpacing: '0.5px',
  },

  // Charts
  chartsRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
    gap: '1rem',
    marginBottom: '2rem',
  },
  chartPanel: {
    background: 'var(--bg-panel)',
    border: '1px solid var(--border)',
    borderRadius: 10,
    padding: '1.25rem 1.5rem',
  },
  chartTitle: {
    fontSize: '0.85rem',
    fontWeight: 700,
    color: 'var(--text-hi)',
    margin: '0 0 1rem',
  },
  barChart: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.6rem',
  },
  barRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.65rem',
  },
  barLabel: {
    fontSize: '0.78rem',
    color: 'var(--text-muted)',
    minWidth: 55,
    textAlign: 'right',
  },
  barTrack: {
    flex: 1,
    height: 18,
    background: 'var(--bg-deep)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
    transition: 'width 0.4s ease',
    minWidth: 2,
  },
  barCount: {
    fontSize: '0.8rem',
    fontWeight: 700,
    color: 'var(--text-hi)',
    minWidth: 24,
    textAlign: 'right',
  },

  // Per-student
  studentSection: {
    marginBottom: '2rem',
  },
  sectionTitle: {
    fontSize: '1.1rem',
    fontWeight: 700,
    color: 'var(--text-hi)',
    margin: '0 0 0.25rem',
  },
  sectionSubtitle: {
    fontSize: '0.8rem',
    color: 'var(--text-muted)',
    margin: '0 0 1rem',
  },
  studentCard: {
    background: 'var(--bg-panel)',
    border: '1px solid var(--border)',
    borderRadius: 10,
    marginBottom: '0.65rem',
    overflow: 'hidden',
  },
  studentHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0.85rem 1.25rem',
    cursor: 'pointer',
    transition: 'background 0.15s',
  },
  studentHeaderLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    flexWrap: 'wrap',
  },
  studentName: {
    fontWeight: 700,
    fontSize: '0.92rem',
    color: 'var(--text-hi)',
  },
  studentBadge: {
    fontSize: '0.72rem',
    background: 'rgba(201,168,76,0.12)',
    color: 'var(--gold)',
    padding: '0.2rem 0.55rem',
    borderRadius: 12,
    fontWeight: 600,
  },
  priorityBadge: {
    fontSize: '0.72rem',
    background: 'rgba(231,76,60,0.12)',
    color: '#e74c3c',
    padding: '0.2rem 0.55rem',
    borderRadius: 12,
    fontWeight: 600,
    display: 'flex',
    alignItems: 'center',
    gap: '0.25rem',
  },
  studentHeaderRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    color: 'var(--text-muted)',
  },
  dominantBadge: {
    fontSize: '0.7rem',
    color: '#fff',
    padding: '0.2rem 0.6rem',
    borderRadius: 12,
    fontWeight: 600,
  },
  studentBody: {
    padding: '0 1.25rem 1.25rem',
    borderTop: '1px solid var(--border)',
  },
  miniGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(55px, 1fr))',
    gap: '0.5rem',
    margin: '1rem 0',
  },
  miniCell: {
    borderRadius: 6,
    padding: '0.6rem 0.25rem',
    textAlign: 'center',
    border: '1px solid var(--border)',
  },
  miniCount: {
    fontSize: '1.25rem',
    fontWeight: 800,
    color: 'var(--text-hi)',
  },
  miniLabel: {
    fontSize: '0.65rem',
    color: 'var(--text-muted)',
    marginTop: '0.15rem',
  },
  miniErrors: {
    display: 'flex',
    gap: '1.25rem',
    flexWrap: 'wrap',
    marginBottom: '0.85rem',
  },
  miniErrorRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
  },
  miniErrorDot: {
    width: 8,
    height: 8,
    borderRadius: '50%',
    flexShrink: 0,
  },
  miniErrorName: {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
  },
  miniErrorCount: {
    fontSize: '0.8rem',
    fontWeight: 700,
    color: 'var(--text-hi)',
  },
  recommendation: {
    background: 'rgba(201,168,76,0.08)',
    border: '1px solid rgba(201,168,76,0.2)',
    borderRadius: 8,
    padding: '0.75rem 1rem',
    fontSize: '0.8rem',
    color: 'var(--text-hi)',
    lineHeight: 1.5,
    marginBottom: '0.75rem',
  },
  priorityList: {
    background: 'rgba(231,76,60,0.05)',
    border: '1px solid rgba(231,76,60,0.15)',
    borderRadius: 8,
    padding: '0.75rem 1rem',
  },
  priorityItem: {
    display: 'flex',
    gap: '0.5rem',
    alignItems: 'baseline',
    marginTop: '0.4rem',
    fontSize: '0.78rem',
    color: 'var(--text-mid, #bbb)',
    flexWrap: 'wrap',
  },
  prioritySection: {
    background: 'var(--bg-deep)',
    padding: '0.1rem 0.4rem',
    borderRadius: 4,
    fontSize: '0.7rem',
    fontWeight: 700,
    color: 'var(--text-muted)',
    flexShrink: 0,
  },
  priorityConcept: {
    fontWeight: 600,
    color: 'var(--text-hi)',
  },
  priorityAction: {
    fontStyle: 'italic',
    color: 'var(--text-muted)',
    fontSize: '0.75rem',
  },
  emptyState: {
    textAlign: 'center',
    padding: '3rem',
    color: 'var(--text-muted)',
    fontSize: '0.9rem',
  },
};
