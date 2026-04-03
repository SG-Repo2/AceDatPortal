import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { usePortal } from '../../app/providers/PortalProvider';
import { DashboardSkeleton } from '../../components/LoadingSkeleton';
import { WelcomeModal } from '../../components/WelcomeModal';
import { getMqlStatsBySection, getStudentTrendSeries, getStudentUsageSummary, getNextScheduledSession } from '../../utils/selectors';
import { formatHours, formatCurrency } from '../../utils/formatters';
import { SUBJECTS } from '../../features/schedules/utils';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function getTodayDayKey() {
  return new Date().toLocaleDateString('en-US', { weekday: 'long' });
}

/** SVG ring progress indicator — Haniyeh-inspired */
function ProgressRing({ percent, size = 88, stroke = 6, label }) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(percent, 100) / 100) * circumference;
  const color = percent >= 80 ? 'var(--success)' : percent >= 40 ? 'var(--gold)' : 'var(--danger)';

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--border)" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none" stroke={color} strokeWidth={stroke}
          strokeDasharray={circumference} strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.6s ease' }}
        />
      </svg>
      <div style={{
        position: 'absolute', inset: 0,
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-hi)', lineHeight: 1 }}>{Math.round(percent)}%</span>
        {label && <span style={{ fontSize: 10, color: 'var(--text-lo)', marginTop: 2 }}>{label}</span>}
      </div>
    </div>
  );
}

/** Streak counter pill */
function StreakBadge({ count }) {
  if (!count) return null;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      padding: '4px 10px', borderRadius: 'var(--r-pill)',
      background: 'var(--gold-bg)', border: '1px solid var(--gold-border)',
      fontSize: 12, fontWeight: 700, color: 'var(--gold)',
    }}>
      <span style={{ fontSize: 14 }}>&#x1F525;</span> {count} day streak
    </span>
  );
}

/** Single task row with completion toggle and quality signals */
function TaskRow({ task, done, onToggle, studentId }) {
  const subjectMeta = task.section ? SUBJECTS[task.section] : null;

  return (
    <button
      type="button"
      onClick={onToggle}
      className="today-task-row"
      style={{
        display: 'flex', alignItems: 'center', gap: 14,
        width: '100%', textAlign: 'left', cursor: 'pointer',
        padding: '14px 16px', borderRadius: 'var(--r-md)',
        border: '1px solid var(--border)',
        background: done ? 'var(--success-bg)' : 'var(--bg-panel-hover)',
        opacity: done ? 0.7 : 1,
        transition: 'all 0.2s ease',
      }}
    >
      {/* Checkbox */}
      <div style={{
        width: 22, height: 22, borderRadius: 6, flexShrink: 0,
        border: done ? 'none' : '2px solid var(--border)',
        background: done ? 'var(--success)' : 'transparent',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        transition: 'all 0.2s ease',
      }}>
        {done && (
          <svg width="13" height="10" viewBox="0 0 13 10" fill="none">
            <path d="M1.5 5L5 8.5L11.5 1.5" stroke="#09160e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </div>

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        {subjectMeta && (
          <div style={{
            fontSize: 11, fontWeight: 700, letterSpacing: '0.03em',
            color: subjectMeta.color, marginBottom: 3,
          }}>
            {subjectMeta.label}
          </div>
        )}
        <div style={{
          fontSize: 14, fontWeight: 500,
          color: 'var(--text-hi)',
          textDecoration: done ? 'line-through' : 'none',
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}>
          {task.text || 'Study task'}
        </div>
        {task.note && (
          <div style={{ fontSize: 12, color: 'var(--text-lo)', marginTop: 2 }}>
            {task.note}
          </div>
        )}
      </div>

      {/* Duration badge */}
      <div style={{
        fontSize: 12, fontWeight: 600, color: 'var(--text-mid)',
        padding: '3px 8px', borderRadius: 'var(--r-sm)',
        background: 'var(--bg-surface)',
        whiteSpace: 'nowrap',
      }}>
        {task.minutes || task.mins || 0}m
      </div>
    </button>
  );
}

/** Coach card — prominent card for coach notes */
function CoachCard({ note, coachName = 'Coach' }) {
  if (!note) return null;
  return (
    <div style={{
      padding: '18px 20px', borderRadius: 'var(--r-lg)',
      background: 'linear-gradient(135deg, var(--gold-bg) 0%, var(--bg-panel) 100%)',
      border: '1px solid var(--gold-border)',
      marginBottom: 20,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
        <div style={{
          width: 34, height: 34, borderRadius: '50%',
          background: 'var(--gold)', color: '#09160e',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 14, fontWeight: 800,
        }}>
          {coachName[0]}
        </div>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--gold)' }}>Note from {coachName}</div>
          <div style={{ fontSize: 11, color: 'var(--text-lo)' }}>Your coach</div>
        </div>
      </div>
      <div style={{ fontSize: 14, color: 'var(--text-hi)', lineHeight: 1.6 }}>{note}</div>
    </div>
  );
}

export function StudentDashboardPage() {
  const {
    currentStudent,
    sessions,
    weeklyPlan,
    taskCompletion,
    toggleTask,
    practiceTests,
    mqlEntries,
    notes,
    saveNote,
  } = usePortal();

  const usageSummary = useMemo(
    () => currentStudent ? getStudentUsageSummary(currentStudent, sessions) : null,
    [currentStudent, sessions],
  );

  const nextSession = useMemo(
    () => currentStudent ? getNextScheduledSession(sessions, currentStudent.id) : null,
    [currentStudent, sessions],
  );

  if (!currentStudent) {
    return <DashboardSkeleton />;
  }

  // ── Today's data ────────────────────────────────────────
  const todayLabel = getTodayDayKey();
  const todayDay = weeklyPlan?.days?.find((day) => day.isToday) || weeklyPlan?.days?.[0];
  const todayTasks = todayDay?.tasks || [];
  const todayCompleted = todayTasks.filter((task) => taskCompletion[`${currentStudent.id}:${task.id}`]).length;
  const todayTotal = todayTasks.length;
  const todayPct = todayTotal > 0 ? Math.round((todayCompleted / todayTotal) * 100) : 0;
  const todayDone = todayTotal > 0 && todayCompleted === todayTotal;

  // ── Weekly data ─────────────────────────────────────────
  const allTasks = weeklyPlan?.days?.flatMap((day) => day.tasks || []) || [];
  const weekCompleted = allTasks.filter((task) => taskCompletion[`${currentStudent.id}:${task.id}`]).length;
  const weekTotal = allTasks.length;
  const weekPct = weekTotal > 0 ? Math.round((weekCompleted / weekTotal) * 100) : 0;

  // ── Streak (consecutive days with at least one completed task) ──
  const streak = useMemo(() => {
    if (!weeklyPlan?.days) return 0;
    const todayIndex = weeklyPlan.days.findIndex((day) => day.isToday);
    if (todayIndex < 0) return 0;
    let count = 0;
    for (let i = todayIndex; i >= 0; i--) {
      const dayTasks = weeklyPlan.days[i]?.tasks || [];
      if (dayTasks.length === 0) continue; // skip rest days
      const hasCompleted = dayTasks.some((task) => taskCompletion[`${currentStudent.id}:${task.id}`]);
      if (hasCompleted) count++;
      else break;
    }
    return count;
  }, [weeklyPlan, taskCompletion, currentStudent]);

  // ── MQL stats ───────────────────────────────────────────
  const mqlBySection = getMqlStatsBySection(mqlEntries, currentStudent.id);
  const totalMql = Object.values(mqlBySection).reduce((sum, count) => sum + count, 0);

  // ── Greeting & motivational message ─────────────────────
  const greeting = getGreeting();
  const motivationalMessage = todayDone
    ? "All tasks done today — great work!"
    : todayTotal > 0
      ? `${todayTotal - todayCompleted} task${todayTotal - todayCompleted === 1 ? '' : 's'} left today. You've got this.`
      : 'No tasks scheduled for today.';

  // ── Today's note ────────────────────────────────────────
  const todayNoteKey = todayDay ? `${currentStudent.id}:${todayDay.id}` : null;
  const todayNote = todayNoteKey ? (notes[todayNoteKey] || '') : '';

  return (
    <div className="animate-in" style={{ maxWidth: 820, margin: '0 auto' }}>
      <WelcomeModal studentName={currentStudent?.name} />

      {/* ── Hero: Greeting + Progress Ring ── */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        gap: 24, padding: '28px 0 20px', flexWrap: 'wrap',
      }}>
        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ fontSize: 13, color: 'var(--text-lo)', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: 4 }}>
            {todayLabel}
          </div>
          <h1 style={{
            fontSize: 28, fontWeight: 800, color: 'var(--text-hi)',
            fontFamily: "'Playfair Display', serif", margin: '0 0 8px',
          }}>
            {greeting}, {currentStudent.name?.split(' ')[0] || 'Student'}
          </h1>
          <p style={{ fontSize: 15, color: 'var(--text-mid)', margin: 0, lineHeight: 1.5 }}>
            {motivationalMessage}
          </p>
          <div style={{ marginTop: 10, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <StreakBadge count={streak} />
            {weekTotal > 0 && (
              <span style={{ fontSize: 12, color: 'var(--text-lo)' }}>
                Week: {weekCompleted}/{weekTotal} tasks ({weekPct}%)
              </span>
            )}
          </div>
        </div>
        {todayTotal > 0 && <ProgressRing percent={todayPct} label="today" />}
      </div>

      {/* ── Next Session Card ── */}
      {nextSession && (
        <div style={{
          padding: '20px 22px', borderRadius: 'var(--r-lg)',
          background: 'linear-gradient(135deg, rgba(74,222,128,0.08) 0%, var(--bg-panel) 100%)',
          border: '1px solid rgba(74,222,128,0.2)',
          marginBottom: 20,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          gap: 16, flexWrap: 'wrap',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{
              width: 46, height: 46, borderRadius: 12,
              background: 'rgba(74,222,128,0.12)', border: '1px solid rgba(74,222,128,0.25)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 22,
            }}>
              📹
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-lo)', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                Next Session
              </div>
              <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-hi)', marginTop: 2 }}>
                {new Date(nextSession.date + 'T00:00:00').toLocaleDateString('en-US', {
                  weekday: 'long', month: 'long', day: 'numeric',
                })}
              </div>
              {nextSession.startTime && (
                <div style={{ fontSize: 14, color: 'var(--text-mid)', fontWeight: 600, marginTop: 2 }}>
                  {nextSession.startTime}
                </div>
              )}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            {(() => {
              const sessionDate = new Date(nextSession.date + 'T00:00:00');
              const now = new Date();
              const daysUntil = Math.ceil((sessionDate - now) / (1000 * 60 * 60 * 24));
              const label = daysUntil === 0 ? 'Today' : daysUntil === 1 ? 'Tomorrow' : `In ${daysUntil} days`;
              return (
                <span style={{
                  padding: '5px 12px', borderRadius: 'var(--r-pill)',
                  background: daysUntil <= 1 ? 'var(--gold-bg)' : 'var(--bg-surface)',
                  border: `1px solid ${daysUntil <= 1 ? 'var(--gold-border)' : 'var(--border)'}`,
                  fontSize: 12, fontWeight: 700,
                  color: daysUntil <= 1 ? 'var(--gold)' : 'var(--text-mid)',
                }}>
                  {label}
                </span>
              );
            })()}
            {nextSession.zoomLink && (
              <a
                href={nextSession.zoomLink}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  padding: '8px 16px', borderRadius: 'var(--r-md)',
                  background: '#2D8CFF', color: '#fff',
                  fontSize: 13, fontWeight: 700, textDecoration: 'none',
                  transition: 'opacity 0.15s',
                }}
                onMouseEnter={(e) => e.currentTarget.style.opacity = '0.85'}
                onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
              >
                Join Zoom
              </a>
            )}
          </div>
        </div>
      )}

      {/* ── Coach Note ── */}
      <CoachCard note={currentStudent.coachNote} coachName="Coach" />

      {/* ── Next Installment Banner ── */}
      {(currentStudent.installmentAmount > 0 || currentStudent.nextInstallmentDate) && (
        <div style={{
          padding: '18px 20px', borderRadius: 'var(--r-lg)',
          background: 'var(--bg-panel)',
          border: '1px solid var(--border)',
          marginBottom: 20,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          gap: 16, flexWrap: 'wrap',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{
              width: 42, height: 42, borderRadius: 12,
              background: 'var(--gold-bg)', border: '1px solid var(--gold-border)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 20,
            }}>
              💳
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-lo)', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                Next Installment
              </div>
              <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-hi)', marginTop: 2 }}>
                {formatCurrency(currentStudent.installmentAmount || 0)}
              </div>
            </div>
          </div>
          {currentStudent.nextInstallmentDate && (
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 12, color: 'var(--text-lo)', fontWeight: 600 }}>Due</div>
              <div style={{
                fontSize: 15, fontWeight: 700, marginTop: 2,
                color: (() => {
                  const due = new Date(currentStudent.nextInstallmentDate + 'T00:00:00');
                  const now = new Date();
                  const daysUntil = Math.ceil((due - now) / (1000 * 60 * 60 * 24));
                  if (daysUntil < 0) return 'var(--danger)';
                  if (daysUntil <= 7) return 'var(--gold)';
                  return 'var(--text-hi)';
                })(),
              }}>
                {new Date(currentStudent.nextInstallmentDate + 'T00:00:00').toLocaleDateString('en-US', {
                  month: 'long', day: 'numeric', year: 'numeric',
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Today's Tasks (PRIMARY ACTION ZONE) ── */}
      <div style={{
        background: 'var(--bg-panel)',
        borderRadius: 'var(--r-lg)',
        border: '1px solid var(--border)',
        marginBottom: 20,
        overflow: 'hidden',
      }}>
        <div style={{
          padding: '16px 20px',
          borderBottom: '1px solid var(--border)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: 'var(--text-hi)' }}>
              Today's Plan
            </h2>
            <span style={{ fontSize: 12, color: 'var(--text-lo)' }}>
              {todayCompleted} of {todayTotal} complete
              {todayTotal > 0 && ` · ${todayTasks.reduce((sum, t) => sum + (t.minutes || t.mins || 0), 0)} min total`}
            </span>
          </div>
          <Link to="/student/weekly-plan" style={{
            fontSize: 12, fontWeight: 600, color: 'var(--gold)',
            textDecoration: 'none', padding: '6px 12px',
            borderRadius: 'var(--r-sm)', border: '1px solid var(--gold-border)',
          }}>
            Full Week
          </Link>
        </div>

        <div style={{ padding: '16px 20px', display: 'grid', gap: 8 }}>
          {todayTasks.length > 0 ? todayTasks.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              done={!!taskCompletion[`${currentStudent.id}:${task.id}`]}
              onToggle={() => toggleTask(task.id)}
              studentId={currentStudent.id}
            />
          )) : (
            <div style={{
              padding: 30, textAlign: 'center',
              color: 'var(--text-muted)', fontSize: 14,
            }}>
              {weekTotal > 0
                ? "No tasks scheduled for today. Enjoy your rest day!"
                : "No weekly plan yet. Ask your coach to publish one."}
            </div>
          )}
        </div>

        {/* Daily reflection / notes */}
        {todayDay && (
          <div style={{ padding: '0 20px 16px' }}>
            <textarea
              className="form-textarea"
              value={todayNote}
              onChange={(e) => saveNote(todayDay.id, e.target.value)}
              placeholder="How did today's study go? Any reflections for your coach..."
              style={{ minHeight: 60, fontSize: 13 }}
            />
          </div>
        )}
      </div>

      {/* ── Stats Row ── */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
        gap: 12, marginBottom: 20,
      }}>
        <div className="stat-card">
          <div className="stat-card-label">Week Progress</div>
          <div className="stat-card-value" style={{ color: 'var(--gold)' }}>{weekPct}%</div>
          <div className="stat-card-sub">{weekCompleted}/{weekTotal} tasks</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Practice Tests</div>
          <div className="stat-card-value">{(practiceTests || []).length}</div>
          <div className="stat-card-sub">
            {(practiceTests || []).length ? `Latest: PT ${practiceTests[practiceTests.length - 1].testNumber}` : 'None yet'}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">MQL Entries</div>
          <div className="stat-card-value" style={{ color: 'var(--success)' }}>{totalMql}</div>
          <div className="stat-card-sub">missed question logs</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Hours</div>
          <div className="stat-card-value" style={{ color: 'var(--gold)' }}>
            {formatHours(usageSummary?.hoursUsed || 0)}
          </div>
          <div className="stat-card-sub">
            {formatHours(usageSummary?.remainingHours || 0)} of {usageSummary?.totalPackageHours || 0} remaining
          </div>
        </div>
      </div>

      {/* ── Quick Actions ── */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: 10, marginBottom: 28,
      }}>
        <Link className="btn btn-gold" to="/student/practice-tests" style={{ textAlign: 'center' }}>
          Log Practice Test
        </Link>
        <Link className="btn btn-subtle" to="/student/mql" style={{ textAlign: 'center' }}>
          Log MQL Entry
        </Link>
        <Link className="btn btn-subtle" to="/student/weekly-plan" style={{ textAlign: 'center' }}>
          Weekly Plan
        </Link>
        <Link className="btn btn-subtle" to="/student/strategy-guide" style={{ textAlign: 'center' }}>
          Strategy Guides
        </Link>
      </div>
    </div>
  );
}
