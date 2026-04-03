import { useMemo, useState } from 'react';
import { CalendarDays, Check, Clock, TrendingUp } from 'lucide-react';
import { usePortal } from '../../app/providers/PortalProvider';
import { PageShell } from '../../components/common/PageShell';
import { DAT_SECTIONS, MQL_ERROR_TYPES, WEEKDAY_META, createEmptySectionScores } from '../../data/manualWorkflow';
import { calculateStudyAllocation, SUBJECTS, SECTION_CODE_TO_KEY, DAT_SECTION_CODES } from '../../features/schedules/utils';

/* ─── Week Progress Bar ─── */
function WeekOverview({ days, taskCompletion, studentId }) {
  const allTasks = days.flatMap((d) => d.tasks || []);
  const completed = allTasks.filter((t) => taskCompletion[`${studentId}:${t.id}`]).length;
  const total = allTasks.length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const totalMin = allTasks.reduce((s, t) => s + (t.minutes || t.mins || 0), 0);
  const doneMin = allTasks.filter((t) => taskCompletion[`${studentId}:${t.id}`]).reduce((s, t) => s + (t.minutes || t.mins || 0), 0);

  return (
    <div style={{
      padding: '18px 22px', borderRadius: 'var(--r-lg)',
      background: 'var(--bg-panel)', border: '1px solid var(--border)',
      marginBottom: 20,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
          <span style={{ fontSize: 26, fontWeight: 800, color: 'var(--text-hi)', fontFamily: 'var(--font-display)' }}>{pct}%</span>
          <span style={{ fontSize: 13, color: 'var(--text-lo)' }}>{completed}/{total} tasks</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-lo)' }}>
          <Clock size={13} />
          <span>{(doneMin / 60).toFixed(1)}h / {(totalMin / 60).toFixed(1)}h</span>
        </div>
      </div>
      <div style={{
        width: '100%', height: 6, borderRadius: 3,
        background: 'rgba(255,255,255,0.04)', overflow: 'hidden',
      }}>
        <div style={{
          width: `${pct}%`, height: '100%', borderRadius: 3,
          background: pct === 100 ? 'var(--success)' : 'var(--gold)',
          transition: 'width 0.4s ease',
        }} />
      </div>
    </div>
  );
}

/* ─── Section Allocation Row ─── */
function AllocationRow({ suggestedHours }) {
  return (
    <div style={{
      display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 8,
      marginBottom: 20,
    }}>
      {DAT_SECTION_CODES.map((code) => {
        const key = SECTION_CODE_TO_KEY[code];
        const meta = SUBJECTS[key];
        const hours = suggestedHours[code] || 0;
        return (
          <div key={code} style={{
            padding: '12px 8px', borderRadius: 'var(--r-md)',
            background: 'var(--bg-panel)', border: `1px solid ${meta?.color}20`,
            textAlign: 'center', position: 'relative', overflow: 'hidden',
          }}>
            {/* Subtle color accent at top */}
            <div style={{
              position: 'absolute', top: 0, left: 0, right: 0, height: 2,
              background: meta?.color, opacity: 0.5,
            }} />
            <div style={{ fontSize: 11, fontWeight: 700, color: meta?.color, letterSpacing: '0.02em' }}>
              {key}
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-hi)', marginTop: 4 }}>
              {hours}h
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ─── Day Tab ─── */
function DayTab({ day, index, isActive, dayCompleted, dayTotal, allDone, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        padding: '10px 6px', borderRadius: 12,
        border: isActive ? '1px solid var(--gold-border)' : '1px solid var(--border)',
        background: isActive ? 'var(--gold-bg)' : allDone ? 'var(--success-bg)' : 'var(--bg-panel)',
        cursor: 'pointer', transition: 'all 0.2s ease',
        position: 'relative', textAlign: 'center',
      }}
    >
      {day.isToday && (
        <div style={{
          position: 'absolute', top: -3, right: -3,
          width: 8, height: 8, borderRadius: '50%',
          background: 'var(--gold)', border: '2px solid var(--bg-deep)',
        }} />
      )}
      <div style={{
        fontSize: 12, fontWeight: 700,
        color: isActive ? 'var(--gold)' : allDone ? 'var(--success)' : 'var(--text-hi)',
      }}>
        {day.short}
      </div>
      <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 4 }}>
        {dayCompleted}/{dayTotal}
      </div>
      {/* Mini progress */}
      <div style={{
        width: '100%', height: 2, borderRadius: 1,
        background: 'var(--border)', marginTop: 6, overflow: 'hidden',
      }}>
        <div style={{
          width: dayTotal > 0 ? `${(dayCompleted / dayTotal) * 100}%` : '0%',
          height: '100%', borderRadius: 1,
          background: allDone ? 'var(--success)' : isActive ? 'var(--gold)' : 'var(--text-muted)',
          transition: 'width 0.3s ease',
        }} />
      </div>
    </button>
  );
}

/* ─── Task Row ─── */
function TaskItem({ task, done, onToggle }) {
  const meta = task.section ? SUBJECTS[task.section] : null;
  const color = meta?.color || 'var(--text-lo)';

  return (
    <button
      type="button"
      onClick={onToggle}
      className="today-task-row"
      style={{
        display: 'flex', alignItems: 'center', gap: 12,
        width: '100%', textAlign: 'left', cursor: 'pointer',
        padding: '12px 14px', borderRadius: 'var(--r-md)',
        border: '1px solid var(--border)',
        background: done ? 'var(--success-bg)' : 'var(--bg-panel)',
        opacity: done ? 0.6 : 1,
        transition: 'all 0.2s ease',
        borderLeft: `3px solid ${done ? 'var(--success)' : color}`,
      }}
    >
      <div style={{
        width: 20, height: 20, borderRadius: 6, flexShrink: 0,
        border: done ? 'none' : '2px solid var(--border)',
        background: done ? 'var(--success)' : 'transparent',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        transition: 'all 0.15s ease',
      }}>
        {done && <Check size={12} color="#09160e" strokeWidth={3} />}
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        {meta && (
          <span style={{
            fontSize: 11, fontWeight: 700, color: color,
            marginRight: 8, letterSpacing: '0.01em',
          }}>
            {meta.label}
          </span>
        )}
        <span style={{
          fontSize: 13, color: done ? 'var(--text-lo)' : 'var(--text-hi)',
          textDecoration: done ? 'line-through' : 'none',
          lineHeight: 1.5,
        }}>
          {task.text || 'Study task'}
        </span>
        {task.note && (
          <div style={{ fontSize: 11, color: 'var(--text-lo)', marginTop: 3, fontStyle: 'italic' }}>
            {task.note}
          </div>
        )}
      </div>

      <span style={{
        fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap',
        padding: '3px 8px', borderRadius: 6, background: 'var(--bg-surface)',
        fontWeight: 600,
      }}>
        {task.minutes ?? task.mins ?? 0}m
      </span>
    </button>
  );
}

/* ─── Main Page ─── */
export function StudentWeeklyPlanPage() {
  const {
    currentStudent, weeklyPlan, taskCompletion, toggleTask,
    notes, saveNote, practiceTests, mqlEntries,
    savePracticeTest, addMqlError,
  } = usePortal();

  const [activeDayIndex, setActiveDayIndex] = useState(() => {
    if (!weeklyPlan?.days) return 0;
    const todayIdx = weeklyPlan.days.findIndex((d) => d.isToday);
    return todayIdx >= 0 ? todayIdx : 0;
  });

  const [practiceForm, setPracticeForm] = useState({
    testNumber: 1,
    date: new Date().toISOString().slice(0, 10),
    sectionScores: createEmptySectionScores(),
    notes: '',
  });
  const [mqlForm, setMqlForm] = useState({
    section: 'Bio',
    errorType: MQL_ERROR_TYPES[0],
    questionReference: '',
    description: '',
    correction: '',
  });

  const studentPTs = currentStudent ? practiceTests.filter((t) => t.studentId === currentStudent.id) : [];
  const studentMQLs = currentStudent ? mqlEntries.filter((e) => e.studentId === currentStudent.id) : [];
  const suggestedHours = useMemo(() => (
    currentStudent
      ? calculateStudyAllocation({ ...currentStudent, practiceTests: studentPTs, mqlEntries: studentMQLs })
      : {}
  ), [currentStudent, studentPTs, studentMQLs]);

  if (!currentStudent || !weeklyPlan) {
    return <div style={{ padding: 30, color: 'var(--text-muted)' }}>No weekly plan assigned yet.</div>;
  }

  const activeDay = weeklyPlan.days[activeDayIndex] || weeklyPlan.days[0];
  const activeTasks = activeDay.tasks || [];
  const activeCompleted = activeTasks.filter((t) => taskCompletion[`${currentStudent.id}:${t.id}`]).length;
  const activeMinutes = activeTasks.reduce((s, t) => s + (t.minutes || t.mins || 0), 0);

  function updatePracticeScore(section, value) {
    setPracticeForm((c) => ({ ...c, sectionScores: { ...c.sectionScores, [section]: value } }));
  }

  function handlePracticeSubmit() {
    const hasScore = DAT_SECTIONS.some((s) => practiceForm.sectionScores[s] !== '');
    if (!hasScore) return;
    savePracticeTest(currentStudent.id, {
      testNumber: Number(practiceForm.testNumber) || 1,
      date: practiceForm.date,
      sectionScores: {
        BIO: practiceForm.sectionScores.Bio === '' ? null : Number(practiceForm.sectionScores.Bio),
        GCH: practiceForm.sectionScores.GChem === '' ? null : Number(practiceForm.sectionScores.GChem),
        OCH: practiceForm.sectionScores.OChem === '' ? null : Number(practiceForm.sectionScores.OChem),
        PAT: practiceForm.sectionScores.PAT === '' ? null : Number(practiceForm.sectionScores.PAT),
        RCT: practiceForm.sectionScores.RC === '' ? null : Number(practiceForm.sectionScores.RC),
        QRT: practiceForm.sectionScores.QR === '' ? null : Number(practiceForm.sectionScores.QR),
      },
      notes: practiceForm.notes,
    });
    setPracticeForm({
      testNumber: Math.min(15, Number(practiceForm.testNumber) + 1),
      date: new Date().toISOString().slice(0, 10),
      sectionScores: createEmptySectionScores(),
      notes: '',
    });
  }

  function handleMqlSubmit() {
    if (!mqlForm.questionReference.trim() || !mqlForm.description.trim()) return;
    addMqlError({
      section: mqlForm.section,
      errorType: mqlForm.errorType,
      questionReference: mqlForm.questionReference,
      description: mqlForm.description,
      correction: mqlForm.correction,
      actionItem: mqlForm.correction,
    });
    setMqlForm({ section: 'Bio', errorType: MQL_ERROR_TYPES[0], questionReference: '', description: '', correction: '' });
  }

  return (
    <PageShell icon={CalendarDays} title="Weekly Plan" subtitle={weeklyPlan.weekLabel}>
      {/* Week progress */}
      <WeekOverview days={weeklyPlan.days} taskCompletion={taskCompletion} studentId={currentStudent.id} />

      {/* Section allocation */}
      <div style={{ marginBottom: 4 }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10,
          fontSize: 12, fontWeight: 700, color: 'var(--text-lo)',
          letterSpacing: '0.06em', textTransform: 'uppercase',
        }}>
          <TrendingUp size={13} />
          Recommended Hours This Week
        </div>
        <AllocationRow suggestedHours={suggestedHours} />
      </div>

      {/* Day selector */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6,
        marginBottom: 20,
      }}>
        {weeklyPlan.days.map((day, index) => {
          const dayTasks = day.tasks || [];
          const dayDone = dayTasks.filter((t) => taskCompletion[`${currentStudent.id}:${t.id}`]).length;
          return (
            <DayTab
              key={day.id}
              day={day}
              index={index}
              isActive={index === activeDayIndex}
              dayCompleted={dayDone}
              dayTotal={dayTasks.length}
              allDone={dayTasks.length > 0 && dayDone === dayTasks.length}
              onClick={() => setActiveDayIndex(index)}
            />
          );
        })}
      </div>

      {/* Active day panel */}
      <div style={{
        borderRadius: 'var(--r-lg)', overflow: 'hidden',
        border: '1px solid var(--border)', background: 'var(--bg-panel)',
        marginBottom: 20,
      }}>
        {/* Day header */}
        <div style={{
          padding: '16px 22px',
          borderBottom: '1px solid var(--border)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        }}>
          <div>
            <div style={{
              fontSize: 18, fontWeight: 700, color: 'var(--text-hi)',
              fontFamily: 'var(--font-display)',
            }}>
              {activeDay.label}
              {activeDay.isToday && (
                <span style={{
                  marginLeft: 10, fontSize: 11, fontWeight: 700,
                  padding: '3px 10px', borderRadius: 'var(--r-pill)',
                  background: 'var(--gold-bg)', border: '1px solid var(--gold-border)',
                  color: 'var(--gold)', verticalAlign: 'middle',
                }}>
                  Today
                </span>
              )}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-lo)', marginTop: 4 }}>
              {activeCompleted}/{activeTasks.length} tasks · {activeMinutes} min planned
            </div>
          </div>
          {activeTasks.length > 0 && (
            <div style={{
              fontSize: 22, fontWeight: 800, color: activeCompleted === activeTasks.length ? 'var(--success)' : 'var(--text-hi)',
              fontFamily: 'var(--font-display)',
            }}>
              {activeTasks.length > 0 ? Math.round((activeCompleted / activeTasks.length) * 100) : 0}%
            </div>
          )}
        </div>

        {/* Tasks */}
        <div style={{ padding: '14px 20px', display: 'grid', gap: 8 }}>
          {activeTasks.length > 0 ? activeTasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              done={!!taskCompletion[`${currentStudent.id}:${task.id}`]}
              onToggle={() => toggleTask(task.id)}
            />
          )) : (
            <div style={{ color: 'var(--text-muted)', fontSize: 13, padding: 24, textAlign: 'center' }}>
              No tasks assigned for this day.
            </div>
          )}
        </div>

        {/* Day notes */}
        <div style={{ padding: '0 20px 18px' }}>
          <label style={{
            display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-lo)',
            letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 6,
          }}>
            Notes for {activeDay.label}
          </label>
          <textarea
            className="form-textarea"
            value={notes[`${currentStudent.id}:${activeDay.id}`] || ''}
            onChange={(e) => saveNote(activeDay.id, e.target.value)}
            placeholder="How did this day go? Reflections for your coach..."
            style={{ minHeight: 56, fontSize: 13 }}
          />
        </div>
      </div>

      {/* Collapsible forms */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 14 }}>
        <details style={{
          borderRadius: 'var(--r-lg)', overflow: 'hidden',
          border: '1px solid var(--border)', background: 'var(--bg-panel)',
        }}>
          <summary style={{
            padding: '14px 20px', cursor: 'pointer', listStyle: 'none',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            fontSize: 14, fontWeight: 700, color: 'var(--text-hi)',
          }}>
            Log Practice Test
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 500 }}>tap to expand</span>
          </summary>
          <div style={{ padding: '12px 20px 20px', display: 'grid', gap: 12, borderTop: '1px solid var(--border)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label className="form-label">Test #</label>
                <input className="form-input" type="number" min="1" max="15" value={practiceForm.testNumber}
                  onChange={(e) => setPracticeForm((c) => ({ ...c, testNumber: e.target.value }))} />
              </div>
              <div>
                <label className="form-label">Date</label>
                <input className="form-input" type="date" value={practiceForm.date}
                  onChange={(e) => setPracticeForm((c) => ({ ...c, date: e.target.value }))} />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
              {DAT_SECTIONS.map((section) => (
                <div key={section}>
                  <label className="form-label">{section}</label>
                  <input className="form-input" type="number" min="1" max="30" step="1"
                    value={practiceForm.sectionScores[section]}
                    onChange={(e) => updatePracticeScore(section, e.target.value)} />
                </div>
              ))}
            </div>
            <textarea className="form-textarea" value={practiceForm.notes}
              onChange={(e) => setPracticeForm((c) => ({ ...c, notes: e.target.value }))} placeholder="Optional notes" />
            <button className="btn btn-gold" onClick={handlePracticeSubmit}>Save Practice Test</button>
          </div>
        </details>

        <details style={{
          borderRadius: 'var(--r-lg)', overflow: 'hidden',
          border: '1px solid var(--border)', background: 'var(--bg-panel)',
        }}>
          <summary style={{
            padding: '14px 20px', cursor: 'pointer', listStyle: 'none',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            fontSize: 14, fontWeight: 700, color: 'var(--text-hi)',
          }}>
            Quick MQL Entry
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 500 }}>tap to expand</span>
          </summary>
          <div style={{ padding: '12px 20px 20px', display: 'grid', gap: 12, borderTop: '1px solid var(--border)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <select className="form-select" value={mqlForm.section}
                onChange={(e) => setMqlForm((c) => ({ ...c, section: e.target.value }))}>
                {['Bio', 'GChem', 'OChem', 'PAT', 'RC', 'QR'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <select className="form-select" value={mqlForm.errorType}
                onChange={(e) => setMqlForm((c) => ({ ...c, errorType: e.target.value }))}>
                {MQL_ERROR_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <input className="form-input" value={mqlForm.questionReference}
              onChange={(e) => setMqlForm((c) => ({ ...c, questionReference: e.target.value }))} placeholder="Question reference (e.g., PT3 Q12)" />
            <textarea className="form-textarea" value={mqlForm.description}
              onChange={(e) => setMqlForm((c) => ({ ...c, description: e.target.value }))} placeholder="What went wrong?" />
            <textarea className="form-textarea" value={mqlForm.correction}
              onChange={(e) => setMqlForm((c) => ({ ...c, correction: e.target.value }))} placeholder="Corrective action" />
            <button className="btn btn-subtle" onClick={handleMqlSubmit}>Save MQL Entry</button>
          </div>
        </details>
      </div>
    </PageShell>
  );
}
