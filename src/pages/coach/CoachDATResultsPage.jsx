import { useState, useMemo, useCallback } from 'react';
import { usePortalWithToast } from '../../hooks/usePortalWithToast';
import { Award, Edit2, Check, X, Trophy, TrendingUp } from 'lucide-react';
import { EmptyState } from '../../components/EmptyState';

const DAT_SECTIONS = ['AA', 'TS', 'Bio', 'GChem', 'OChem', 'PAT', 'QR', 'RC'];
const SECTION_LABELS = {
  AA: 'Academic Average',
  TS: 'Total Science',
  Bio: 'Biology',
  GChem: 'Gen Chemistry',
  OChem: 'Org Chemistry',
  PAT: 'Perceptual Ability',
  QR: 'Quantitative Reasoning',
  RC: 'Reading Comprehension',
};

function getScoreTier(score) {
  if (score == null) return null;
  if (score >= 500) return 'elite';
  if (score >= 400) return 'strong';
  if (score >= 330) return 'average';
  return 'weak';
}

function getScoreColor(score) {
  const tier = getScoreTier(score);
  if (tier === 'elite') return 'var(--success)';
  if (tier === 'strong') return 'var(--info)';
  if (tier === 'average') return 'var(--warning)';
  if (tier === 'weak') return 'var(--danger)';
  return 'var(--text-muted)';
}

function emptyScoreForm() {
  return DAT_SECTIONS.reduce((acc, s) => ({ ...acc, [s]: '' }), { datDate: '' });
}

export function CoachDATResultsPage() {
  const { students, updateStudent } = usePortalWithToast();

  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyScoreForm());

  // Only show DAT coaching students (not Farwa's application students)
  const datStudents = useMemo(
    () => students.filter(s => s.coach !== 'Farwa' && s.program !== 'Application Coaching'),
    [students],
  );

  const studentsWithScores = useMemo(
    () => datStudents.filter(s => s.datScores && Object.values(s.datScores).some(v => v != null)),
    [datStudents],
  );

  const studentsWithoutScores = useMemo(
    () => datStudents.filter(s => !s.datScores || !Object.values(s.datScores).some(v => v != null)),
    [datStudents],
  );

  // Averages across all students with scores
  const averages = useMemo(() => {
    if (studentsWithScores.length === 0) return null;
    return DAT_SECTIONS.reduce((acc, sec) => {
      const vals = studentsWithScores.map(s => s.datScores?.[sec]).filter(v => v != null);
      acc[sec] = vals.length > 0 ? Math.round(vals.reduce((sum, v) => sum + v, 0) / vals.length / 10) * 10 : null;
      return acc;
    }, {});
  }, [studentsWithScores]);

  const handleEdit = useCallback((student) => {
    const scores = student.datScores || {};
    setForm({
      ...DAT_SECTIONS.reduce((acc, s) => ({ ...acc, [s]: scores[s] ?? '' }), {}),
      datDate: student.datDate || '',
    });
    setEditingId(student.id);
  }, []);

  const handleSave = useCallback(() => {
    if (!editingId) return;
    const datScores = {};
    DAT_SECTIONS.forEach(sec => {
      const val = form[sec];
      datScores[sec] = val === '' ? null : Number(val);
    });
    updateStudent(editingId, { datScores, datDate: form.datDate });
    setEditingId(null);
    setForm(emptyScoreForm());
  }, [editingId, form, updateStudent]);

  const handleCancel = useCallback(() => {
    setEditingId(null);
    setForm(emptyScoreForm());
  }, []);

  // Best score across all students for each section (for highlighting)
  const bestScores = useMemo(() => {
    return DAT_SECTIONS.reduce((acc, sec) => {
      const vals = studentsWithScores.map(s => s.datScores?.[sec]).filter(v => v != null);
      acc[sec] = vals.length > 0 ? Math.max(...vals) : null;
      return acc;
    }, {});
  }, [studentsWithScores]);

  return (
    <div className="animate-in">
      <div className="section-header" style={{ marginBottom: 20 }}>
        <div>
          <div className="section-header-title">Official DAT Results</div>
          <div className="section-header-sub">
            Track and compare your students' official DAT scores (200-600 scale)
          </div>
        </div>
      </div>

      {/* Averages Row */}
      {averages && (
        <div className="panel" style={{ marginBottom: 20, overflow: 'hidden', padding: 0 }}>
          <div style={{ padding: '12px 18px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <TrendingUp size={15} style={{ color: 'var(--gold)' }} />
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-hi)' }}>
              Class Averages ({studentsWithScores.length} student{studentsWithScores.length !== 1 ? 's' : ''})
            </span>
          </div>
          <div style={{ display: 'flex', gap: 0, overflowX: 'auto' }}>
            {DAT_SECTIONS.map(sec => (
              <div key={sec} style={{
                flex: 1, minWidth: 80, padding: '14px 10px', textAlign: 'center',
                borderRight: '1px solid var(--border)',
              }}>
                <div style={{ fontSize: 10, color: 'var(--text-lo)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 }}>
                  {sec}
                </div>
                <div style={{ fontSize: 20, fontWeight: 700, color: averages[sec] ? getScoreColor(averages[sec]) : 'var(--text-muted)' }}>
                  {averages[sec] ?? '—'}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Comparison Table */}
      {studentsWithScores.length > 0 && (
        <div className="panel" style={{ padding: 0, overflow: 'hidden', marginBottom: 20 }}>
          <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-hi)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Trophy size={15} style={{ color: 'var(--gold)' }} /> Score Comparison
            </span>
          </div>
          <div className="table-shell" style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ position: 'sticky', left: 0, background: 'var(--bg-panel)', zIndex: 2 }}>Student</th>
                  <th>Date</th>
                  {DAT_SECTIONS.map(sec => (
                    <th key={sec} style={{ textAlign: 'center', minWidth: 60 }}>{sec}</th>
                  ))}
                  <th style={{ width: 44 }} />
                </tr>
              </thead>
              <tbody>
                {studentsWithScores.map(student => {
                  const isEditing = editingId === student.id;
                  const scores = student.datScores || {};

                  if (isEditing) {
                    return (
                      <tr key={student.id} style={{ background: 'rgba(201,168,76,0.04)' }}>
                        <td style={{ position: 'sticky', left: 0, background: 'var(--bg-panel-hover)', zIndex: 2, fontWeight: 600 }}>
                          {student.name}
                        </td>
                        <td>
                          <input className="form-input" type="date" value={form.datDate} onChange={e => setForm(f => ({ ...f, datDate: e.target.value }))} style={{ minWidth: 120, padding: '6px 8px', fontSize: 12 }} />
                        </td>
                        {DAT_SECTIONS.map(sec => (
                          <td key={sec} style={{ textAlign: 'center' }}>
                            <input
                              className="form-input"
                              type="number" min="200" max="600" step="10"
                              value={form[sec]}
                              onChange={e => setForm(f => ({ ...f, [sec]: e.target.value }))}
                              style={{ width: 64, textAlign: 'center', padding: '6px 4px', fontSize: 13 }}
                              placeholder="—"
                            />
                          </td>
                        ))}
                        <td>
                          <div style={{ display: 'flex', gap: 4 }}>
                            <button className="btn btn-gold btn--sm" onClick={handleSave} style={{ padding: '4px 6px', minHeight: 'auto' }} title="Save">
                              <Check size={13} />
                            </button>
                            <button className="btn btn-subtle btn--sm" onClick={handleCancel} style={{ padding: '4px 6px', minHeight: 'auto' }} title="Cancel">
                              <X size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr key={student.id}>
                      <td style={{ position: 'sticky', left: 0, background: 'var(--bg-panel)', zIndex: 2, fontWeight: 600 }}>
                        {student.name}
                      </td>
                      <td style={{ whiteSpace: 'nowrap', color: 'var(--text-lo)', fontSize: 12 }}>
                        {student.datDate ? new Date(student.datDate + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}
                      </td>
                      {DAT_SECTIONS.map(sec => {
                        const val = scores[sec];
                        const isBest = val != null && val === bestScores[sec] && studentsWithScores.length > 1;
                        return (
                          <td key={sec} style={{ textAlign: 'center' }}>
                            {val != null ? (
                              <span style={{
                                fontWeight: 700, fontSize: 14,
                                color: getScoreColor(val),
                                ...(isBest ? { textDecoration: 'underline', textDecorationColor: 'var(--gold)', textUnderlineOffset: 3 } : {}),
                              }}>
                                {val}
                              </span>
                            ) : (
                              <span style={{ color: 'var(--text-muted)' }}>—</span>
                            )}
                          </td>
                        );
                      })}
                      <td>
                        <button className="btn btn-subtle btn--sm" onClick={() => handleEdit(student)} style={{ padding: '4px 6px', minHeight: 'auto' }} title="Edit">
                          <Edit2 size={13} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Students Without Scores */}
      {studentsWithoutScores.length > 0 && (
        <div className="panel" style={{ marginBottom: 20 }}>
          <div className="panel-header">
            <span className="panel-title">
              Awaiting Scores ({studentsWithoutScores.length})
            </span>
          </div>
          <div className="stagger" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
            {studentsWithoutScores.map(student => {
              const isEditing = editingId === student.id;

              if (isEditing) {
                return (
                  <div key={student.id} className="card-highlighted" style={{ padding: 14 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-hi)', marginBottom: 10 }}>{student.name}</div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6, marginBottom: 8 }}>
                      {DAT_SECTIONS.map(sec => (
                        <div key={sec}>
                          <label style={{ fontSize: 10, color: 'var(--text-lo)', textTransform: 'uppercase', letterSpacing: 0.4 }}>{sec}</label>
                          <input
                            className="form-input"
                            type="number" min="200" max="600" step="10"
                            value={form[sec]}
                            onChange={e => setForm(f => ({ ...f, [sec]: e.target.value }))}
                            style={{ padding: '6px 8px', fontSize: 12, textAlign: 'center' }}
                            placeholder="—"
                          />
                        </div>
                      ))}
                    </div>
                    <div style={{ marginBottom: 8 }}>
                      <label style={{ fontSize: 10, color: 'var(--text-lo)', textTransform: 'uppercase', letterSpacing: 0.4 }}>Date Taken</label>
                      <input className="form-input" type="date" value={form.datDate} onChange={e => setForm(f => ({ ...f, datDate: e.target.value }))} style={{ padding: '6px 8px', fontSize: 12 }} />
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-gold btn--sm" onClick={handleSave} style={{ flex: 1 }}>Save</button>
                      <button className="btn btn-subtle btn--sm" onClick={handleCancel} style={{ flex: 1 }}>Cancel</button>
                    </div>
                  </div>
                );
              }

              return (
                <div key={student.id} className="card-interactive" onClick={() => handleEdit(student)} style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--gold-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Award size={18} style={{ color: 'var(--gold)' }} />
                  </div>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-hi)' }}>{student.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-lo)' }}>
                      {student.testDate ? `Test date: ${student.testDate}` : 'Click to enter scores'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {datStudents.length === 0 && (
        <EmptyState
          icon={Award}
          title="No students yet"
          subtitle="Add DAT coaching students to start tracking their official scores."
        />
      )}

      {/* Legend */}
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 11, color: 'var(--text-lo)', marginTop: 8 }}>
        <span><span style={{ color: 'var(--success)', fontWeight: 700 }}>500+</span> Elite</span>
        <span><span style={{ color: 'var(--info)', fontWeight: 700 }}>400-490</span> Strong</span>
        <span><span style={{ color: 'var(--warning)', fontWeight: 700 }}>330-390</span> Average</span>
        <span><span style={{ color: 'var(--danger)', fontWeight: 700 }}>200-320</span> Needs Work</span>
        {studentsWithScores.length > 1 && (
          <span><span style={{ textDecoration: 'underline', textDecorationColor: 'var(--gold)', textUnderlineOffset: 3 }}>Underlined</span> = highest in class</span>
        )}
      </div>
    </div>
  );
}
