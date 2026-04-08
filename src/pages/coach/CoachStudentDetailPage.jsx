import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { User, CheckCircle2 } from 'lucide-react';
import { usePortalWithToast } from '../../hooks/usePortalWithToast';
import { useToast } from '../../components/Toast';
import { PageShell } from '../../components/common/PageShell';
import { PracticeTestTrendChart } from '../../components/charts/PracticeTestTrendChart';
import { DAT_SECTIONS, MQL_ERROR_TYPES, WEEKDAY_META } from '../../data/manualWorkflow';
import { STUDENT_PROGRAM_OPTIONS, normalizeStudentProgram } from '../../data/packageOptions';
import { formatCurrency, formatHours } from '../../utils/formatters';
import { getStartOfWeek, toISODate } from '../../utils/date';
import { getStudentUsageSummary, getStudentPaymentSummary } from '../../utils/selectors';
import { KeyRound, Pencil, Check, Plus, Trash2, Clock, DollarSign } from 'lucide-react';

function buildMqlSummary(entries) {
  return DAT_SECTIONS.map((section) => {
    const sectionEntries = entries.filter((entry) => entry.section === section);
    const errorCounts = MQL_ERROR_TYPES.reduce((collection, errorType) => {
      collection[errorType] = sectionEntries.filter((entry) => entry.errorType === errorType).length;
      return collection;
    }, {});
    return {
      section,
      total: sectionEntries.length,
      errorCounts,
    };
  }).filter((summary) => summary.total > 0);
}

function createPlanTask(dayKey, index) {
  return {
    id: `${dayKey.toLowerCase()}-${Date.now()}-${index}`,
    section: 'Bio',
    text: '',
    minutes: 45,
    mins: 45,
    note: '',
  };
}

export function CoachStudentDetailPage() {
  const { studentId } = useParams();
  const { showToast } = useToast();
  const {
    students,
    sessions,
    studentPayments: allPayments,
    getWeeklyPlan,
    getStudentPracticeTests,
    getStudentMqlEntries,
    getStudentPayments,
    resetStudentPassword,
    updateStudent,
    createWeeklyPlanDraft,
    saveWeeklyPlan,
    taskCompletion,
  } = usePortalWithToast();

  const [resetting, setResetting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editData, setEditData] = useState({});
  const [planWeekStart, setPlanWeekStart] = useState(toISODate(getStartOfWeek()));
  const [planDraft, setPlanDraft] = useState(null);
  const [editingPlan, setEditingPlan] = useState(false);
  const [planStatusMessage, setPlanStatusMessage] = useState('');

  const student = students.find((entry) => entry.id === studentId) || null;
  const weeklyPlan = student ? getWeeklyPlan(student.id, planWeekStart) : null;
  const practiceTests = student ? getStudentPracticeTests(student.id) : [];
  const mqlEntries = student ? getStudentMqlEntries(student.id) : [];
  const payments = student ? getStudentPayments(student.id) : [];

  // Derived summaries — computed from session/payment logs
  const usageSummary = useMemo(
    () => student ? getStudentUsageSummary(student, sessions) : null,
    [student, sessions],
  );
  const paymentSummary = useMemo(
    () => student ? getStudentPaymentSummary(student, allPayments) : null,
    [student, allPayments],
  );

  const mqlSummary = useMemo(() => buildMqlSummary(mqlEntries), [mqlEntries]);
  const totalPlanTasks = weeklyPlan?.days?.reduce((sum, day) => sum + day.tasks.length, 0) || 0;

  function getDayCompletion(day) {
    if (!student || !day?.tasks?.length) return { done: 0, total: 0, pct: 0 };
    const done = day.tasks.filter((t) => taskCompletion[`${student.id}:${t.id}`]).length;
    return { done, total: day.tasks.length, pct: Math.round((done / day.tasks.length) * 100) };
  }

  const planCompletion = useMemo(() => {
    if (!weeklyPlan || !student) return { done: 0, total: 0, pct: 0 };
    const allTasks = weeklyPlan.days.flatMap((d) => d.tasks || []);
    const done = allTasks.filter((t) => taskCompletion[`${student.id}:${t.id}`]).length;
    return { done, total: allTasks.length, pct: allTasks.length > 0 ? Math.round((done / allTasks.length) * 100) : 0 };
  }, [weeklyPlan, student, taskCompletion]);

  useEffect(() => {
    if (!student?.id) {
      setPlanDraft(null);
      return;
    }
    const nextPlan = getWeeklyPlan(student.id, planWeekStart) || createWeeklyPlanDraft(student.id, planWeekStart);
    setPlanDraft(nextPlan);
  }, [createWeeklyPlanDraft, getWeeklyPlan, planWeekStart, student?.id]);

  useEffect(() => {
    if (!weeklyPlan?.weekStart) return;
    setPlanWeekStart((current) => (current === weeklyPlan.weekStart ? current : weeklyPlan.weekStart));
  }, [weeklyPlan?.weekStart]);

  const handleResetPassword = async () => {
    if (!confirm(`Reset this student's password? A new temporary password will be generated.`)) return;
    setResetting(true);
    const result = await resetStudentPassword(student.email);
    setResetting(false);
    if (result?.success) {
      // Show the temporary password so the coach can share it with the student
      const tempPw = result.tempPassword || '(check Airtable)';
      showToast(`Password reset! Temporary password: ${tempPw} — share this with the student securely.`, 'success');
    } else {
      showToast(result?.error || 'Failed to reset password', 'error');
    }
  };

  const handleSaveEdit = async () => {
    await updateStudent(student.id, editData);
    setEditing(false);
    showToast('Student info updated!', 'success');
  };

  function updatePlanDay(dayId, updater) {
    setPlanDraft((currentPlan) => {
      if (!currentPlan) return currentPlan;
      return {
        ...currentPlan,
        days: currentPlan.days.map((day) => (
          day.id === dayId ? updater(day) : day
        )),
      };
    });
  }

  function addTask(dayId) {
    updatePlanDay(dayId, (day) => ({
      ...day,
      tasks: [...day.tasks, createPlanTask(dayId, day.tasks.length)],
    }));
  }

  function updateTask(dayId, taskId, field, value) {
    updatePlanDay(dayId, (day) => ({
      ...day,
      tasks: day.tasks.map((task) => (
        task.id === taskId
          ? {
            ...task,
            [field]: field === 'minutes' ? Number(value) || 0 : value,
            mins: field === 'minutes' ? Number(value) || 0 : task.mins,
          }
          : task
      )),
    }));
  }

  function removeTask(dayId, taskId) {
    updatePlanDay(dayId, (day) => ({
      ...day,
      tasks: day.tasks.filter((task) => task.id !== taskId),
    }));
  }

  async function handleSavePlan(nextStatus) {
    if (!student || !planDraft) return;

    const savedPlan = await saveWeeklyPlan(student.id, {
      ...planDraft,
      status: nextStatus,
      publishedAt: nextStatus === 'published' ? (planDraft.publishedAt || new Date().toISOString()) : planDraft.publishedAt,
    });

    if (savedPlan) {
      setPlanDraft(savedPlan);
      setEditingPlan(false);
      setPlanStatusMessage(nextStatus === 'published' ? 'Plan published to student.' : 'Plan saved as draft.');
      window.setTimeout(() => setPlanStatusMessage(''), 2500);
    }
  }

  if (!student) {
    return (
      <div style={{ padding: 28, color: 'var(--text-muted)' }}>
        Student not found.
      </div>
    );
  }

  return (
    <PageShell
      icon={User}
      title={student.name}
      subtitle={`${student.program || 'DAT Complete'} • ${student.status}`}
      actions={
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link className="btn btn-gold" to="/coach/payments">
            Open Payments
          </Link>
          <button className="btn btn-subtle" onClick={handleResetPassword} disabled={resetting}>
            <KeyRound size={14} />
            {resetting ? 'Resetting...' : 'Reset Password'}
          </button>
          {!editing ? (
            <button
              className="btn btn-subtle"
              onClick={() => {
                setEditing(true);
                setEditData({
                  name: student.name,
                  email: student.email,
                  phone: student.phone,
                  coach: student.coach || 'Thomas',
                  testDate: student.testDate,
                  program: normalizeStudentProgram(student.program),
                  phase: student.phase,
                  status: student.status,
                  packagePrice: student.packagePrice || '',
                  totalPackageHours: student.totalPackageHours || '',
                  weeklyCommitmentHours: student.weeklyCommitmentHours || 15,
                  nextPaymentDate: student.nextPaymentDate || '',
                  installmentCount: student.installmentCount || '',
                  installmentAmount: student.installmentAmount || '',
                  nextInstallmentDate: student.nextInstallmentDate || '',
                  coachNote: student.coachNote || '',
                });
              }}
            >
              <Pencil size={14} /> Edit Info
            </button>
          ) : (
            <button className="btn btn-gold" onClick={handleSaveEdit}>
              <Check size={14} /> Save Changes
            </button>
          )}
        </div>
      }
    >

      {editing && (
        <div className="panel" style={{ marginBottom: 18 }}>
          <div className="panel-header">
            <span className="panel-title">Edit Student Info</span>
            <button className="btn btn-subtle" onClick={() => setEditing(false)}>Cancel</button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {[
              { label: 'Full Name', key: 'name' },
              { label: 'Email', key: 'email' },
              { label: 'Phone', key: 'phone' },
              { label: 'Test Date', key: 'testDate', type: 'date', clearable: true },
              { label: 'Package Total ($)', key: 'packagePrice', type: 'number' },
              { label: 'Package Hours', key: 'totalPackageHours', type: 'number' },
              { label: 'Weekly Study Hours', key: 'weeklyCommitmentHours', type: 'number' },
              { label: 'Next Payment Due', key: 'nextPaymentDate', type: 'date', clearable: true },
              { label: '# of Installments', key: 'installmentCount', type: 'number', clearable: true },
              { label: 'Installment Amount ($)', key: 'installmentAmount', type: 'number', clearable: true },
              { label: 'Next Installment Due', key: 'nextInstallmentDate', type: 'date', clearable: true },
              { label: 'Phase', key: 'phase' },
              { label: 'Status', key: 'status' },
            ].map(field => (
              <div key={field.key}>
                <label className="form-label">{field.label}</label>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <input className="form-input" style={{ flex: 1 }} type={field.type || 'text'} value={editData[field.key] || ''} onChange={e => setEditData(prev => ({ ...prev, [field.key]: e.target.value }))} />
                  {field.clearable && editData[field.key] && (
                    <button
                      type="button"
                      onClick={() => setEditData(prev => ({ ...prev, [field.key]: '' }))}
                      title={`Clear ${field.label}`}
                      style={{
                        width: 32, height: 32, borderRadius: 8, flexShrink: 0,
                        border: '1px solid rgba(239,68,68,0.25)',
                        background: 'rgba(239,68,68,0.1)',
                        color: '#ef4444', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 16, lineHeight: 1,
                      }}
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>
            ))}
            <div>
              <label className="form-label">Package</label>
              <select
                className="form-select"
                value={editData.program || 'DAT Complete'}
                onChange={e => setEditData(prev => ({ ...prev, program: e.target.value }))}
              >
                {STUDENT_PROGRAM_OPTIONS.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="form-label">Assigned Coach</label>
              <select
                className="form-select"
                value={editData.coach || 'Thomas'}
                onChange={e => setEditData(prev => ({ ...prev, coach: e.target.value }))}
              >
                <option value="Thomas">Thomas</option>
                <option value="Farwa">Farwa</option>
              </select>
              <div style={{ fontSize: 11, color: 'var(--text-lo)', marginTop: 4 }}>
                Students assigned to Farwa appear in her portal
              </div>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Coach Note</label>
              <textarea className="form-textarea" rows={3} value={editData.coachNote || ''} onChange={e => setEditData(prev => ({ ...prev, coachNote: e.target.value }))} placeholder="Add a note visible to the student..." />
            </div>
          </div>
        </div>
      )}

      {/* Package & Hours Overview */}
      <div className="panel" style={{ marginBottom: 18 }}>
        <div className="panel-header">
          <span className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Clock size={15} /> Package & Hours
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
          <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--bg-panel-hover)', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: 12, color: 'var(--text-lo)' }}>Package Hours</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-hi)', marginTop: 4 }}>
              {usageSummary?.totalPackageHours || 0}
            </div>
          </div>
          <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--bg-panel-hover)', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: 12, color: 'var(--text-lo)' }}>Hours Used</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-hi)', marginTop: 4 }}>
              {formatHours(usageSummary?.hoursUsed || 0)}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-lo)', marginTop: 2 }}>
              {usageSummary?.sessionCount || 0} sessions
            </div>
          </div>
          <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--bg-panel-hover)', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: 12, color: 'var(--text-lo)' }}>Hours Remaining</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: (usageSummary?.remainingHours || 0) <= 5 && (usageSummary?.totalPackageHours || 0) > 0 ? 'var(--danger)' : 'var(--success)', marginTop: 4 }}>
              {formatHours(usageSummary?.remainingHours || 0)}
            </div>
          </div>
          <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--bg-panel-hover)', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: 12, color: 'var(--text-lo)' }}>Package Total</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-hi)', marginTop: 4 }}>
              {formatCurrency(paymentSummary?.packagePrice || 0)}
            </div>
          </div>
          <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--bg-panel-hover)', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: 12, color: 'var(--text-lo)' }}>Amount Paid</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--success)', marginTop: 4 }}>
              {formatCurrency(paymentSummary?.amountPaid || 0)}
            </div>
          </div>
          <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--bg-panel-hover)', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: 12, color: 'var(--text-lo)' }}>Balance Due</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: (paymentSummary?.outstanding || 0) > 0 ? 'var(--danger)' : 'var(--success)', marginTop: 4 }}>
              {formatCurrency(paymentSummary?.outstanding || 0)}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-lo)', marginTop: 2 }}>
              next: {student.nextPaymentDate || 'not set'}
            </div>
          </div>
        </div>
        {(usageSummary?.totalPackageHours || 0) > 0 && (
          <div style={{ marginTop: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-lo)', marginBottom: 4 }}>
              <span>{formatHours(usageSummary.hoursUsed)} used</span>
              <span>{formatHours(usageSummary.remainingHours)} left</span>
            </div>
            <div className="progress-bar">
              <div
                className={`progress-bar__fill${usageSummary.remainingHours <= 5 ? ' progress-bar__fill--warning' : ' progress-bar__fill--success'}`}
                style={{ width: `${Math.min(100, (usageSummary.hoursUsed / usageSummary.totalPackageHours) * 100)}%` }}
              />
            </div>
          </div>
        )}
      </div>

      <div className="stat-grid stat-grid-4" style={{ marginBottom: 18 }}>
        <div className="stat-card">
          <div className="stat-card-label">Weekly Plan</div>
          <div className="stat-card-value" style={{ color: 'var(--gold)' }}>{weeklyPlan?.status || 'none'}</div>
          <div className="stat-card-sub">{planCompletion.done}/{planCompletion.total} tasks done ({planCompletion.pct}%)</div>
          {planCompletion.total > 0 && (
            <div style={{ marginTop: 6, height: 5, borderRadius: 999, background: 'var(--border)', overflow: 'hidden' }}>
              <div style={{ height: '100%', borderRadius: 999, width: `${planCompletion.pct}%`, background: planCompletion.pct === 100 ? 'var(--success)' : 'var(--gold)', transition: 'width 0.3s' }} />
            </div>
          )}
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Practice Tests</div>
          <div className="stat-card-value" style={{ color: 'var(--text-hi)' }}>{practiceTests.length}</div>
          <div className="stat-card-sub">manual test records</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">MQL Entries</div>
          <div className="stat-card-value" style={{ color: 'var(--success)' }}>{mqlEntries.length}</div>
          <div className="stat-card-sub">manual missed question log entries</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Sessions Delivered</div>
          <div className="stat-card-value" style={{ color: 'var(--text-hi)' }}>
            {usageSummary?.sessionCount || 0}
          </div>
          <div className="stat-card-sub">{formatHours(usageSummary?.hoursUsed || 0)} total hours</div>
        </div>
      </div>

      <div className="resp-grid-2col" style={{ marginBottom: 18 }}>
        <div className="panel">
          <div className="panel-header">
            <span className="panel-title">Current Weekly Plan</span>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                className="form-input"
                type="date"
                value={planWeekStart}
                onChange={(event) => {
                  setPlanWeekStart(event.target.value);
                  setEditingPlan(false);
                }}
                style={{ width: 160 }}
              />
              {!editingPlan ? (
                <button className="btn btn-subtle" onClick={() => setEditingPlan(true)}>
                  {weeklyPlan ? 'Edit Plan' : 'Create Plan'}
                </button>
              ) : (
                <>
                  <button className="btn btn-subtle" onClick={() => { setEditingPlan(false); setPlanDraft(weeklyPlan || createWeeklyPlanDraft(student.id, planWeekStart)); }}>
                    Cancel
                  </button>
                  <button className="btn btn-subtle" onClick={() => handleSavePlan('draft')}>
                    Save Draft
                  </button>
                  <button className="btn btn-gold" onClick={() => handleSavePlan('published')}>
                    Publish
                  </button>
                </>
              )}
            </div>
          </div>
          {planStatusMessage && (
            <div style={{
              marginBottom: 12,
              padding: '8px 12px',
              borderRadius: 999,
              background: 'var(--gold-bg)',
              border: '1px solid var(--gold-border)',
              color: 'var(--gold)',
              fontSize: 12,
              fontWeight: 700,
              display: 'inline-flex',
            }}
            >
              {planStatusMessage}
            </div>
          )}
          {planDraft ? (
            <div style={{ display: 'grid', gap: 12 }}>
              {WEEKDAY_META.map((dayMeta) => {
                const day = planDraft.days.find((entry) => entry.id === dayMeta.key);
                const taskCount = day?.tasks?.length || 0;
                return (
                  <div key={dayMeta.key} style={{
                    padding: '12px 14px',
                    borderRadius: 12,
                    border: '1px solid var(--border)',
                    background: 'var(--bg-panel-hover)',
                  }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
                      <div style={{ fontSize: 14, fontWeight: 700, color: dayMeta.color }}>{dayMeta.label}</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {(() => { const c = getDayCompletion(day); return c.total > 0 ? (
                          <div style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: c.pct === 100 ? 'rgba(34,197,94,0.15)' : c.pct > 0 ? 'rgba(234,179,8,0.15)' : 'var(--bg-panel)', color: c.pct === 100 ? 'var(--success)' : c.pct > 0 ? 'var(--gold)' : 'var(--text-lo)', display: 'flex', alignItems: 'center', gap: 4 }}>
                            {c.pct === 100 && <CheckCircle2 size={12} />} {c.done}/{c.total} done
                          </div>
                        ) : (
                          <div style={{ fontSize: 12, color: 'var(--text-lo)' }}>{taskCount} tasks</div>
                        ); })()}
                        {editingPlan && (
                          <button className="btn btn-subtle btn--sm" onClick={() => addTask(dayMeta.key)}>
                            <Plus size={14} /> Add Task
                          </button>
                        )}
                      </div>
                    </div>
                    {editingPlan ? (
                      <div style={{ marginTop: 12, display: 'grid', gap: 10 }}>
                        {day.tasks.map((task) => (
                          <div
                            key={task.id}
                            style={{
                              padding: 12,
                              borderRadius: 12,
                              border: '1px solid var(--border)',
                              background: 'rgba(255,255,255,0.02)',
                              display: 'grid',
                              gridTemplateColumns: 'minmax(120px, 140px) minmax(0, 1fr) minmax(110px, 120px) 40px',
                              gap: 10,
                              alignItems: 'start',
                            }}
                          >
                            <select
                              className="form-select"
                              value={task.section || 'Bio'}
                              onChange={(event) => updateTask(dayMeta.key, task.id, 'section', event.target.value)}
                            >
                              {DAT_SECTIONS.map((section) => (
                                <option key={section} value={section}>{section}</option>
                              ))}
                            </select>
                            <textarea
                              className="form-textarea"
                              rows={2}
                              placeholder="Enter the work for this day..."
                              value={task.text || ''}
                              onChange={(event) => updateTask(dayMeta.key, task.id, 'text', event.target.value)}
                            />
                            <input
                              className="form-input"
                              type="number"
                              min="0"
                              step="5"
                              value={task.minutes ?? task.mins ?? 0}
                              onChange={(event) => updateTask(dayMeta.key, task.id, 'minutes', event.target.value)}
                            />
                            <button
                              type="button"
                              onClick={() => removeTask(dayMeta.key, task.id)}
                              style={{
                                width: 38,
                                height: 38,
                                borderRadius: 10,
                                border: '1px solid rgba(239,68,68,0.25)',
                                background: 'rgba(239,68,68,0.1)',
                                color: '#ef4444',
                                cursor: 'pointer',
                              }}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        ))}
                        {taskCount === 0 && (
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            No tasks set yet for {dayMeta.label}.
                          </div>
                        )}
                      </div>
                    ) : taskCount > 0 ? (
                      <div style={{ marginTop: 8, display: 'grid', gap: 6 }}>
                        {day.tasks.slice(0, 3).map((task) => {
                          const isDone = !!taskCompletion[`${student.id}:${task.id}`];
                          return (
                            <div key={task.id} style={{ fontSize: 12, color: isDone ? 'var(--success)' : 'var(--text-mid)', display: 'flex', alignItems: 'center', gap: 4 }}>
                              {isDone && <CheckCircle2 size={12} />}
                              <span style={{ textDecoration: isDone ? 'line-through' : 'none', opacity: isDone ? 0.7 : 1 }}>
                                {task.section ? `${task.section}: ` : ''}{task.text}
                              </span>
                            </div>
                          );
                        })}
                        {taskCount > 3 && (
                          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                            +{taskCount - 3} more
                          </div>
                        )}
                      </div>
                    ) : (
                      <div style={{ marginTop: 8, fontSize: 12, color: 'var(--text-muted)' }}>
                        No tasks set.
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>
              No weekly plan has been created for this student yet.
            </div>
          )}
        </div>

        <div className="panel">
          <div className="panel-header">
            <span className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <DollarSign size={15} /> Payment Snapshot
            </span>
          </div>
          <div style={{ display: 'grid', gap: 10 }}>
            <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--bg-panel-hover)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 12, color: 'var(--text-lo)' }}>Package Total</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-hi)', marginTop: 6 }}>
                {formatCurrency(paymentSummary?.packagePrice || 0)}
              </div>
            </div>
            <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--bg-panel-hover)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 12, color: 'var(--text-lo)' }}>Amount Paid</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--success)', marginTop: 6 }}>
                {formatCurrency(paymentSummary?.amountPaid || 0)}
              </div>
            </div>
            <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--bg-panel-hover)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 12, color: 'var(--text-lo)' }}>Remaining Balance</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: (paymentSummary?.outstanding || 0) > 0 ? 'var(--danger)' : 'var(--success)', marginTop: 6 }}>
                {formatCurrency(paymentSummary?.outstanding || 0)}
              </div>
            </div>
            <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--bg-panel-hover)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 12, color: 'var(--text-lo)' }}>Next Payment Date</div>
              <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-hi)', marginTop: 6 }}>
                {student.nextPaymentDate || 'Not scheduled'}
              </div>
            </div>
            <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--bg-panel-hover)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 12, color: 'var(--text-lo)' }}>Hours Remaining</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: (usageSummary?.remainingHours || 0) <= 5 && (usageSummary?.totalPackageHours || 0) > 0 ? 'var(--danger)' : 'var(--text-hi)', marginTop: 6 }}>
                {formatHours(usageSummary?.remainingHours || 0)} / {usageSummary?.totalPackageHours || 0}
              </div>
            </div>
            {(student.installmentAmount > 0 || student.nextInstallmentDate) && (
              <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--gold-bg)', border: '1px solid var(--gold-border)' }}>
                <div style={{ fontSize: 12, color: 'var(--gold)', fontWeight: 600 }}>Next Installment</div>
                <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-hi)', marginTop: 6 }}>
                  {formatCurrency(student.installmentAmount || 0)}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-lo)', marginTop: 2 }}>
                  due: {student.nextInstallmentDate || 'not set'}
                  {student.installmentCount > 0 && ` · ${student.installmentCount} installments`}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="panel" style={{ marginBottom: 18 }}>
        <div className="panel-header">
          <span className="panel-title">Practice Test Trends</span>
        </div>
        <PracticeTestTrendChart tests={practiceTests} />
        {practiceTests.length > 0 && (
          <div style={{ marginTop: 16 }} className="table-shell">
            <table className="data-table">
              <thead>
                <tr>
                  <th>PT</th>
                  <th>Date</th>
                  {DAT_SECTIONS.map((section) => <th key={section}>{section}</th>)}
                </tr>
              </thead>
              <tbody>
                {practiceTests.map((test) => (
                  <tr key={test.id}>
                    <td>{test.testNumber}</td>
                    <td>{test.takenOn}</td>
                    {DAT_SECTIONS.map((section) => <td key={section}>{test.sections[section] ?? '-'}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 18 }}>
        <div className="panel">
          <div className="panel-header">
            <span className="panel-title">MQL Patterns</span>
          </div>
          {mqlSummary.length > 0 ? (
            <div style={{ display: 'grid', gap: 10 }}>
              {mqlSummary.map((summary) => (
                <div key={summary.section} style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--bg-panel-hover)', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-hi)', marginBottom: 8 }}>
                    {summary.section} ({summary.total})
                  </div>
                  <div style={{ display: 'grid', gap: 6, fontSize: 12, color: 'var(--text-lo)' }}>
                    {MQL_ERROR_TYPES.map((errorType) => (
                      <div key={errorType} style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                        <span>{errorType}</span>
                        <strong style={{ color: 'var(--text-hi)' }}>{summary.errorCounts[errorType]}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>
              No MQL patterns yet.
            </div>
          )}
        </div>

        <div className="panel">
          <div className="panel-header">
            <span className="panel-title">Recent MQL Entries</span>
          </div>
          {mqlEntries.length > 0 ? (
            <div style={{ display: 'grid', gap: 10 }}>
              {mqlEntries.slice(0, 8).map((entry) => (
                <div key={entry.id} style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--bg-panel-hover)', border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                    <span className="tag tag-muted">{entry.section}</span>
                    <span className="tag tag-gold">{entry.errorType}</span>
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-hi)', marginBottom: 6 }}>
                    {entry.questionReference || 'Question reference not set'}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-lo)' }}>
                    Action: {entry.actionItem || 'Not set'}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>
              No MQL entries yet.
            </div>
          )}
        </div>
      </div>

      <div className="panel" style={{ marginTop: 18 }}>
        <div className="panel-header">
          <span className="panel-title">Student Payment Entries</span>
        </div>
        {payments.length > 0 ? (
          <div className="table-shell">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Kind</th>
                  <th>Method</th>
                  <th>Amount</th>
                  <th>Note</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr key={payment.id}>
                    <td>{payment.date}</td>
                    <td>{payment.kind}</td>
                    <td>{payment.method}</td>
                    <td>{formatCurrency(payment.amount)}</td>
                    <td>{payment.note || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            No payment entries logged yet.
          </div>
        )}
      </div>
    </PageShell>
  );
}
