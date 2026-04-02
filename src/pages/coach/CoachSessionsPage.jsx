import { useCallback, useMemo, useState } from 'react';
import { Video, Plus, Trash2, Clock } from 'lucide-react';
import { usePortalWithToast } from '../../hooks/usePortalWithToast';
import { Badge } from '../../components/common/Badge';
import { MetricCard } from '../../components/common/MetricCard';
import { PageShell } from '../../components/common/PageShell';
import { SectionCard } from '../../components/common/SectionCard';
import { EmptyState } from '../../components/EmptyState';
import { formatDate } from '../../utils/date';
import { formatHours } from '../../utils/formatters';
import { isSessionCountedForUsage, getStudentUsageSummary } from '../../utils/selectors';

const statusOptions = ['All', 'Completed', 'Scheduled'];
const SESSION_TYPES = ['Tutoring', 'Strategy', 'Review', 'Practice Test', 'Check-in', 'Other'];

function emptySessionForm() {
  return {
    date: new Date().toISOString().slice(0, 10),
    studentId: '',
    hours: '',
    topicSummary: '',
    sessionType: 'Tutoring',
    homework: '',
    note: '',
    status: 'Completed',
  };
}

export function CoachSessionsPage() {
  const { sessions, students, saveSession, deleteSession, loading } = usePortalWithToast();
  const [status, setStatus] = useState('All');
  const [showAddSession, setShowAddSession] = useState(false);
  const [sessionForm, setSessionForm] = useState(emptySessionForm());
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [filterStudentId, setFilterStudentId] = useState('');

  const filteredSessions = useMemo(() => {
    let list = sessions;
    if (status !== 'All') list = list.filter((s) => s.status === status);
    if (filterStudentId) list = list.filter((s) => s.studentId === filterStudentId);
    return list;
  }, [sessions, status, filterStudentId]);

  const deliveredHours = sessions.reduce((sum, session) => (
    sum + (isSessionCountedForUsage(session) ? (Number(session.hours) || 0) : 0)
  ), 0);
  const scheduledSessions = sessions.filter((session) => session.status === 'Scheduled').length;

  const handleAddSession = useCallback(async () => {
    const errors = {};
    if (!sessionForm.studentId) errors.studentId = 'Select a student';
    if (!sessionForm.date) errors.date = 'Date is required';
    if (!sessionForm.hours || Number(sessionForm.hours) <= 0) errors.hours = 'Enter hours';
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    try {
      await saveSession({
        ...sessionForm,
        hours: Number(sessionForm.hours) || 0,
      });
      setSessionForm(emptySessionForm());
      setShowAddSession(false);
      setFormErrors({});
    } finally {
      setSaving(false);
    }
  }, [sessionForm, saveSession]);

  const handleDeleteSession = useCallback(async (sessionId, studentName, hours) => {
    if (!window.confirm(`Delete ${formatHours(hours)} session for ${studentName}? Hours will be restored to their package.`)) return;
    if (deleteSession) {
      await deleteSession(sessionId);
    }
  }, [deleteSession]);

  if (loading) {
    return (
      <PageShell icon={Video} title="Sessions" subtitle="Log coaching sessions and track hours">
        <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-lo)' }}>Loading...</div>
      </PageShell>
    );
  }

  return (
    <PageShell
      icon={Video}
      title="Sessions"
      subtitle="Log coaching sessions — hours auto-deduct from the student's package"
    >

      <div className="metric-grid metric-grid--three">
        <MetricCard helper="Completed + scheduled" label="Total sessions" value={sessions.length} />
        <MetricCard helper="From completed sessions" label="Hours delivered" value={formatHours(deliveredHours)} />
        <MetricCard helper="Upcoming sessions" label="Scheduled" value={scheduledSessions} />
      </div>

      {/* Controls Row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
        <div className="segmented-control" style={{ marginBottom: 0 }}>
          {statusOptions.map((option) => (
            <button
              className={['segmented-control__item', option === status ? 'segmented-control__item--active' : ''].filter(Boolean).join(' ')}
              key={option}
              onClick={() => setStatus(option)}
              type="button"
            >
              {option}
            </button>
          ))}
        </div>

        <select
          className="form-select"
          value={filterStudentId}
          onChange={(e) => setFilterStudentId(e.target.value)}
          style={{ maxWidth: 180 }}
        >
          <option value="">All Students</option>
          {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>

        <button
          className="btn btn-gold btn--sm"
          onClick={() => setShowAddSession(!showAddSession)}
          style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 5 }}
        >
          <Plus size={14} /> Log Session
        </button>
      </div>

      {/* Add Session Form */}
      {showAddSession && (
        <div className="panel animate-in mb-md" style={{ borderColor: 'var(--gold-border)' }}>
          <div className="panel-header">
            <span className="panel-title">Log a Session</span>
          </div>
          <div style={{ display: 'grid', gap: 12 }}>
            <div className="form-row">
              <div>
                <label className="form-label">Student *</label>
                <select
                  className={`form-select ${formErrors.studentId ? 'form-input--error' : ''}`}
                  value={sessionForm.studentId}
                  onChange={(e) => { setSessionForm((f) => ({ ...f, studentId: e.target.value })); setFormErrors((e2) => ({ ...e2, studentId: undefined })); }}
                >
                  <option value="">Select student</option>
                  {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                {formErrors.studentId && <div className="form-helper form-helper--error">{formErrors.studentId}</div>}
              </div>
              <div>
                <label className="form-label">Date *</label>
                <input
                  className={`form-input ${formErrors.date ? 'form-input--error' : ''}`}
                  type="date"
                  value={sessionForm.date}
                  onChange={(e) => { setSessionForm((f) => ({ ...f, date: e.target.value })); setFormErrors((e2) => ({ ...e2, date: undefined })); }}
                />
                {formErrors.date && <div className="form-helper form-helper--error">{formErrors.date}</div>}
              </div>
              <div>
                <label className="form-label">Hours *</label>
                <input
                  className={`form-input tabular-nums ${formErrors.hours ? 'form-input--error' : ''}`}
                  type="number"
                  min="0.25"
                  step="0.25"
                  placeholder="2.0"
                  value={sessionForm.hours}
                  onChange={(e) => { setSessionForm((f) => ({ ...f, hours: e.target.value })); setFormErrors((e2) => ({ ...e2, hours: undefined })); }}
                />
                {formErrors.hours && <div className="form-helper form-helper--error">{formErrors.hours}</div>}
              </div>
              <div>
                <label className="form-label">Type</label>
                <select
                  className="form-select"
                  value={sessionForm.sessionType}
                  onChange={(e) => setSessionForm((f) => ({ ...f, sessionType: e.target.value }))}
                >
                  {SESSION_TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={sessionForm.status}
                  onChange={(e) => setSessionForm((f) => ({ ...f, status: e.target.value }))}
                >
                  <option value="Completed">Completed</option>
                  <option value="Scheduled">Scheduled</option>
                </select>
              </div>
            </div>
            <div>
              <label className="form-label">Topics Covered</label>
              <input
                className="form-input"
                value={sessionForm.topicSummary}
                onChange={(e) => setSessionForm((f) => ({ ...f, topicSummary: e.target.value }))}
                placeholder="e.g. Bio + GChem review"
              />
            </div>
            <div className="form-row">
              <div>
                <label className="form-label">Homework Assigned</label>
                <input
                  className="form-input"
                  value={sessionForm.homework}
                  onChange={(e) => setSessionForm((f) => ({ ...f, homework: e.target.value }))}
                  placeholder="e.g. Practice set 1"
                />
              </div>
              <div>
                <label className="form-label">Note</label>
                <input
                  className="form-input"
                  value={sessionForm.note}
                  onChange={(e) => setSessionForm((f) => ({ ...f, note: e.target.value }))}
                  placeholder="Optional note"
                />
              </div>
            </div>

            {/* Student hours preview */}
            {sessionForm.studentId && (() => {
              const student = students.find((s) => s.id === sessionForm.studentId);
              if (!student) return null;
              const usage = getStudentUsageSummary(student, sessions);
              const afterHours = Math.max(0, usage.remainingHours - (Number(sessionForm.hours) || 0));
              return (
                <div style={{ padding: '8px 12px', background: 'var(--bg-inset)', borderRadius: 8, fontSize: 13, color: 'var(--text-mid)' }}>
                  <Clock size={13} style={{ verticalAlign: -2, marginRight: 4 }} />
                  <strong>{student.name}</strong>: {formatHours(usage.remainingHours)} hrs remaining of {usage.totalPackageHours} total
                  {Number(sessionForm.hours) > 0 && (
                    <span style={{ color: afterHours <= 2 && usage.totalPackageHours > 0 ? 'var(--danger)' : 'var(--success)', marginLeft: 8 }}>
                      → {formatHours(afterHours)} hrs after this session
                    </span>
                  )}
                </div>
              );
            })()}

            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-gold" onClick={handleAddSession} disabled={saving}>
                {saving ? 'Saving...' : 'Save Session'}
              </button>
              <button className="btn btn-subtle" onClick={() => { setShowAddSession(false); setFormErrors({}); }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Session Log Table */}
      <SectionCard title="Session log">
        {filteredSessions.length === 0 ? (
          <EmptyState
            icon={Video}
            title="No sessions found"
            subtitle="Log your first coaching session above."
          />
        ) : (
          <div className="table-shell">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Student</th>
                  <th>Topics</th>
                  <th>Type</th>
                  <th>Coach</th>
                  <th style={{ textAlign: 'right' }}>Hours</th>
                  <th>Status</th>
                  <th style={{ width: 44 }} />
                </tr>
              </thead>
              <tbody>
                {filteredSessions.map((s) => (
                  <tr key={s.id || s._id}>
                    <td style={{ whiteSpace: 'nowrap' }}>{formatDate(s.date)}</td>
                    <td>{s.studentName}</td>
                    <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {s.topicSummary || '\u2014'}
                    </td>
                    <td style={{ color: 'var(--text-mid)', fontSize: 12 }}>{s.sessionType || 'Tutoring'}</td>
                    <td>{s.coach}</td>
                    <td style={{ textAlign: 'right', fontWeight: 600 }} className="tabular-nums">
                      {formatHours(s.hours)}
                    </td>
                    <td>
                      <Badge tone={s.status === 'Completed' ? 'success' : 'warning'}>{s.status}</Badge>
                    </td>
                    <td>
                      {deleteSession && (
                        <button
                          className="btn btn-subtle btn--table-action"
                          onClick={() => handleDeleteSession(s.id || s._id, s.studentName, s.hours)}
                          style={{ color: 'var(--danger)' }}
                          title="Delete session"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      {/* Per-student hours overview */}
      <div className="mt-lg">
        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-hi)', marginBottom: 12 }}>Student Hours Overview</div>
        <div className="stagger" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 10 }}>
          {students.map((s) => {
            const usage = getStudentUsageSummary(s, sessions);
            const pct = usage.totalPackageHours > 0 ? (usage.hoursUsed / usage.totalPackageHours) * 100 : 0;
            return (
              <div
                key={s.id}
                className={`student-overview-card${filterStudentId === s.id ? ' student-overview-card--active' : ''}`}
                onClick={() => setFilterStudentId((prev) => prev === s.id ? '' : s.id)}
              >
                <div className="student-overview-card__name">{s.name}</div>
                <div className="student-overview-card__row">
                  <span style={{ color: 'var(--text-lo)' }}>Used</span>
                  <span style={{ fontWeight: 600 }}>{formatHours(usage.hoursUsed)}</span>
                </div>
                <div className="student-overview-card__row">
                  <span style={{ color: 'var(--text-lo)' }}>Remaining</span>
                  <span style={{ fontWeight: 600, color: usage.remainingHours <= 5 && usage.totalPackageHours > 0 ? 'var(--danger)' : 'var(--text-hi)' }}>
                    {formatHours(usage.remainingHours)}
                  </span>
                </div>
                <div className="progress-bar mt-sm">
                  <div
                    className={`progress-bar__fill${usage.remainingHours <= 5 && usage.totalPackageHours > 0 ? ' progress-bar__fill--warning' : ' progress-bar__fill--success'}`}
                    style={{ width: `${Math.min(100, pct)}%` }}
                  />
                </div>
                {usage.totalPackageHours > 0 && (
                  <div style={{ fontSize: 11, color: 'var(--text-lo)', marginTop: 6 }}>
                    {formatHours(usage.hoursUsed)} / {formatHours(usage.totalPackageHours)} package hours
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </PageShell>
  );
}
