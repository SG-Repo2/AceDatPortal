import { useMemo, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { usePortal } from '../../app/providers/PortalProvider';
import { PageShell } from '../../components/common/PageShell';
import { DAT_SECTIONS, MQL_ERROR_TYPES, WEEKDAY_META, createEmptySectionScores } from '../../data/manualWorkflow';
import { calculateStudyAllocation, SUBJECTS, SECTION_CODE_TO_KEY, DAT_SECTION_CODES } from '../../features/schedules/utils';

/** Mini progress bar for day tabs */
function DayProgress({ completed, total }) {
  const pct = total > 0 ? (completed / total) * 100 : 0;
  return (
    <div style={{
      width: '100%', height: 3, borderRadius: 2,
      background: 'var(--border)', marginTop: 6, overflow: 'hidden',
    }}>
      <div style={{
        width: `${pct}%`, height: '100%',
        background: pct === 100 ? 'var(--success)' : 'var(--gold)',
        transition: 'width 0.3s ease',
        borderRadius: 2,
      }} />
    </div>
  );
}

/** Week-level overview bar showing progress across all days */
function WeekOverview({ days, taskCompletion, studentId }) {
  const allTasks = days.flatMap((day) => day.tasks || []);
  const completed = allTasks.filter((t) => taskCompletion[`${studentId}:${t.id}`]).length;
  const total = allTasks.length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const totalMinutes = allTasks.reduce((sum, t) => sum + (t.minutes || t.mins || 0), 0);
  const completedMinutes = allTasks
    .filter((t) => taskCompletion[`${studentId}:${t.id}`])
    .reduce((sum, t) => sum + (t.minutes || t.mins || 0), 0);

  return (
    <div style={{
      padding: '16px 20px', borderRadius: 'var(--r-lg)',
      background: 'var(--bg-panel)', border: '1px solid var(--border)',
      marginBottom: 18,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}>
        <div>
          <span style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-hi)' }}>{pct}%</span>
          <span style={{ fontSize: 13, color: 'var(--text-lo)', marginLeft: 8 }}>
            {completed}/{total} tasks complete
          </span>
        </div>
        <span style={{ fontSize: 12, color: 'var(--text-lo)' }}>
          {Math.round(completedMinutes / 60 * 10) / 10}h / {Math.round(totalMinutes / 60 * 10) / 10}h studied
        </span>
      </div>
      <div style={{
        width: '100%', height: 8, borderRadius: 4,
        background: 'var(--border)', overflow: 'hidden',
      }}>
        <div style={{
          width: `${pct}%`, height: '100%',
          background: pct === 100
            ? 'var(--success)'
            : pct >= 60 ? 'var(--gold)' : 'var(--warning)',
          transition: 'width 0.4s ease',
          borderRadius: 4,
        }} />
      </div>
    </div>
  );
}

/** Single task row with section color and toggle */
function TaskItem({ task, done, onToggle }) {
  const meta = task.section ? SUBJECTS[task.section] : null;

  return (
    <button
      type="button"
      onClick={onToggle}
      style={{
        display: 'flex', alignItems: 'center', gap: 12,
        width: '100%', textAlign: 'left', cursor: 'pointer',
        padding: '12px 14px', borderRadius: 'var(--r-md)',
        border: '1px solid var(--border)',
        background: done ? 'var(--success-bg)' : 'var(--bg-panel-hover)',
        opacity: done ? 0.65 : 1,
        transition: 'all 0.2s ease',
        borderLeft: meta ? `3px solid ${meta.color}` : '3px solid var(--border)',
      }}
    >
      {/* Checkbox */}
      <div style={{
        width: 20, height: 20, borderRadius: 5, flexShrink: 0,
        border: done ? 'none' : '2px solid var(--border)',
        background: done ? 'var(--success)' : 'transparent',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        transition: 'all 0.2s ease',
      }}>
        {done && (
          <svg width="12" height="9" viewBox="0 0 13 10" fill="none">
            <path d="M1.5 5L5 8.5L11.5 1.5" stroke="#09160e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        {meta && (
          <span style={{ fontSize: 11, fontWeight: 700, color: meta.color, marginRight: 8 }}>
            {meta.label}
          </span>
        )}
        <span style={{
          fontSize: 13, color: 'var(--text-hi)',
          textDecoration: done ? 'line-through' : 'none',
        }}>
          {task.text || 'Study task'}
        </span>
      </div>

      <span style={{
        fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap',
        padding: '2px 6px', borderRadius: 4, background: 'var(--bg-surface)',
      }}>
        {task.minutes ?? task.mins ?? 0}m
      </span>
    </button>
  );
}

export function StudentWeeklyPlanPage() {
  const {
    currentStudent,
    weeklyPlan,
    taskCompletion,
    toggleTask,
    notes,
    saveNote,
    practiceTests,
    mqlEntries,
    savePracticeTest,
    addMqlError,
  } = usePortal();

  const [activeDayIndex, setActiveDayIndex] = useState(() => {
    // Default to today's day if available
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

  const studentPracticeTests = currentStudent
    ? practiceTests.filter((test) => test.studentId === currentStudent.id)
    : [];
  const studentMqlEntries = currentStudent
    ? mqlEntries.filter((entry) => entry.studentId === currentStudent.id)
    : [];
  const suggestedHours = useMemo(() => (
    currentStudent
      ? calculateStudyAllocation({
        ...currentStudent,
        practiceTests: studentPracticeTests,
        mqlEntries: studentMqlEntries,
      })
      : {}
  ), [currentStudent, studentMqlEntries, studentPracticeTests]);

  if (!currentStudent || !weeklyPlan) {
    return <div style={{ padding: 30, color: 'var(--text-muted)' }}>No weekly plan assigned yet.</div>;
  }

  const activeDay = weeklyPlan.days[activeDayIndex] || weeklyPlan.days[0];

  function updatePracticeScore(section, value) {
    setPracticeForm((current) => ({
      ...current,
      sectionScores: { ...current.sectionScores, [section]: value },
    }));
  }

  function handlePracticeSubmit() {
    const hasAnyScore = DAT_SECTIONS.some((section) => practiceForm.sectionScores[section] !== '');
    if (!hasAnyScore) return;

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

    setMqlForm({
      section: 'Bio',
      errorType: MQL_ERROR_TYPES[0],
      questionReference: '',
      description: '',
      correction: '',
    });
  }

  return (
    <PageShell
      icon={CalendarDays}
      title="Weekly Plan"
      subtitle={weeklyPlan.weekLabel}
    >
      {/* Weekly Progress Overview */}
      <WeekOverview
        days={weeklyPlan.days}
        taskCompletion={taskCompletion}
        studentId={currentStudent.id}
      />

      {/* Suggested Hours */}
      <div className="panel" style={{ marginBottom: 18 }}>
        <div className="panel-header">
          <span className="panel-title">Recommended Hours This Week</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(80px, 1fr))', gap: 10 }}>
          {DAT_SECTION_CODES.map((code) => {
            const key = SECTION_CODE_TO_KEY[code];
            const meta = SUBJECTS[key];
            return (
              <div key={code} style={{
                padding: '10px 12px', borderRadius: 'var(--r-md)',
                background: meta?.surface || 'var(--bg-panel-hover)',
                border: `1px solid ${meta?.color || 'var(--border)'}22`,
                textAlign: 'center',
              }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: meta?.color || 'var(--text-lo)' }}>{key}</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-hi)', marginTop: 2 }}>{suggestedHours[code] || 0}h</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Day Tabs with progress indicators */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(52px, 1fr))', gap: 8, marginBottom: 18 }}>
        {weeklyPlan.days.map((day, index) => {
          const dayTasks = day.tasks || [];
          const dayCompleted = dayTasks.filter((t) => taskCompletion[`${currentStudent.id}:${t.id}`]).length;
          const isActive = index === activeDayIndex;
          const allDone = dayTasks.length > 0 && dayCompleted === dayTasks.length;

          return (
            <button
              key={day.id}
              type="button"
              onClick={() => setActiveDayIndex(index)}
              style={{
                padding: '10px 8px',
                borderRadius: 14,
                border: `1px solid ${isActive ? day.color : allDone ? 'var(--success-border)' : 'var(--border)'}`,
                background: isActive ? day.bg : allDone ? 'var(--success-bg)' : 'var(--bg-panel)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                position: 'relative',
              }}
            >
              {day.isToday && (
                <div style={{
                  position: 'absolute', top: -3, right: -3,
                  width: 8, height: 8, borderRadius: '50%',
                  background: 'var(--gold)', border: '2px solid var(--bg-base)',
                }} />
              )}
              <div style={{
                fontSize: 12, fontWeight: 700,
                color: isActive ? day.color : allDone ? 'var(--success)' : 'var(--text-hi)',
              }}>
                {day.short}
              </div>
              <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 4 }}>
                {dayCompleted}/{dayTasks.length}
              </div>
              <DayProgress completed={dayCompleted} total={dayTasks.length} />
            </button>
          );
        })}
      </div>

      {/* Active Day Tasks */}
      <div className="panel" style={{ marginBottom: 18 }}>
        <div style={{
          padding: '14px 20px', borderBottom: '1px solid var(--border)',
          background: activeDay.bg, display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        }}>
          <div>
            <div style={{ fontSize: 17, fontWeight: 700, color: activeDay.color }}>{activeDay.label}</div>
            <div style={{ fontSize: 12, color: 'var(--text-lo)', marginTop: 2 }}>
              {(activeDay.tasks || []).reduce((sum, t) => sum + (t.minutes || t.mins || 0), 0)} min planned
              {activeDay.isToday && <span style={{ marginLeft: 8, color: 'var(--gold)', fontWeight: 700 }}>Today</span>}
            </div>
          </div>
        </div>
        <div style={{ padding: '14px 20px', display: 'grid', gap: 8 }}>
          {activeDay.tasks.length > 0 ? activeDay.tasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              done={!!taskCompletion[`${currentStudent.id}:${task.id}`]}
              onToggle={() => toggleTask(task.id)}
            />
          )) : (
            <div style={{ color: 'var(--text-muted)', fontSize: 13, padding: 20, textAlign: 'center' }}>
              No tasks assigned for this day.
            </div>
          )}
        </div>

        {/* Notes for this day */}
        <div style={{ padding: '0 20px 16px' }}>
          <label className="form-label">Notes for {activeDay.label}</label>
          <textarea
            className="form-textarea"
            value={notes[`${currentStudent.id}:${activeDay.id}`] || ''}
            onChange={(event) => saveNote(activeDay.id, event.target.value)}
            placeholder="How did this day go? Reflections for your coach..."
            style={{ minHeight: 60 }}
          />
        </div>
      </div>

      {/* Inline Forms (collapsed by default) */}
      <div className="resp-grid-form" style={{ gap: 18 }}>
        <details className="panel" style={{ borderRadius: 'var(--r-lg)' }}>
          <summary className="panel-header" style={{ cursor: 'pointer', listStyle: 'none' }}>
            <span className="panel-title">Log Practice Test</span>
            <span style={{ fontSize: 12, color: 'var(--text-lo)' }}>expand</span>
          </summary>
          <div style={{ padding: '12px 20px 20px', display: 'grid', gap: 12 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
              <div>
                <label className="form-label">Practice Test #</label>
                <input className="form-input" type="number" min="1" max="15" value={practiceForm.testNumber} onChange={(event) => setPracticeForm((current) => ({ ...current, testNumber: event.target.value }))} />
              </div>
              <div>
                <label className="form-label">Date</label>
                <input className="form-input" type="date" value={practiceForm.date} onChange={(event) => setPracticeForm((current) => ({ ...current, date: event.target.value }))} />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))', gap: 12 }}>
              {DAT_SECTIONS.map((section) => (
                <div key={section}>
                  <label className="form-label">{section}</label>
                  <input className="form-input" type="number" min="1" max="30" step="1" value={practiceForm.sectionScores[section]} onChange={(event) => updatePracticeScore(section, event.target.value)} />
                </div>
              ))}
            </div>
            <textarea className="form-textarea" value={practiceForm.notes} onChange={(event) => setPracticeForm((current) => ({ ...current, notes: event.target.value }))} placeholder="Optional notes" />
            <button className="btn btn-gold" onClick={handlePracticeSubmit}>Save Practice Test</button>
          </div>
        </details>

        <details className="panel" style={{ borderRadius: 'var(--r-lg)' }}>
          <summary className="panel-header" style={{ cursor: 'pointer', listStyle: 'none' }}>
            <span className="panel-title">Quick MQL Entry</span>
            <span style={{ fontSize: 12, color: 'var(--text-lo)' }}>expand</span>
          </summary>
          <div style={{ padding: '12px 20px 20px', display: 'grid', gap: 12 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
              <select className="form-select" value={mqlForm.section} onChange={(event) => setMqlForm((current) => ({ ...current, section: event.target.value }))}>
                {['Bio', 'GChem', 'OChem', 'PAT', 'RC', 'QR'].map((section) => <option key={section} value={section}>{section}</option>)}
              </select>
              <select className="form-select" value={mqlForm.errorType} onChange={(event) => setMqlForm((current) => ({ ...current, errorType: event.target.value }))}>
                {MQL_ERROR_TYPES.map((errorType) => <option key={errorType} value={errorType}>{errorType}</option>)}
              </select>
            </div>
            <input className="form-input" value={mqlForm.questionReference} onChange={(event) => setMqlForm((current) => ({ ...current, questionReference: event.target.value }))} placeholder="Question reference (e.g., PT3 Q12)" />
            <textarea className="form-textarea" value={mqlForm.description} onChange={(event) => setMqlForm((current) => ({ ...current, description: event.target.value }))} placeholder="What went wrong?" />
            <textarea className="form-textarea" value={mqlForm.correction} onChange={(event) => setMqlForm((current) => ({ ...current, correction: event.target.value }))} placeholder="Corrective action" />
            <button className="btn btn-subtle" onClick={handleMqlSubmit}>Save MQL Entry</button>
          </div>
        </details>
      </div>
    </PageShell>
  );
}
