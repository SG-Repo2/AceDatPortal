import { useCallback, useMemo, useState } from 'react';
import { Video, Plus, Trash2, Clock } from 'lucide-react';
import { usePortalWithToast } from '../../hooks/usePortalWithToast';
import { usePortal } from '../../app/providers/PortalProvider';
import { Badge } from '../../components/common/Badge';
import { MetricCard } from '../../components/common/MetricCard';
import { PageShell } from '../../components/common/PageShell';
import { SectionCard } from '../../components/common/SectionCard';
import { EmptyState } from '../../components/EmptyState';
import { formatDate } from '../../utils/date';
import { formatHours } from '../../utils/formatters';
import { isSessionCountedForUsage } from '../../utils/selectors';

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

export function SarahSessionLogPage() {
  const { sessions, students, saveSession, deleteSession, loading } = usePortalWithToast();
  const { sarahStudentIds } = usePortal();

  const [status, setStatus] = useState('All');
  const [showAddSession, setShowAddSession] = useState(false);
  const [sessionForm, setSessionForm] = useState(emptySessionForm());
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [filterStudentId, setFilterStudentId] = useState('');

  // Only Sarah's students
  const myStudents = useMemo(
    () => students.filter((s) => sarahStudentIds.includes(s.id)),
    [students, sarahStudentIds],
  );
  const myStudentIds = useMemo(() => new Set(myStudents.map((s) => s.id)), [myStudents]);

  // Sessions for Sarah's students (or where coach = Sarah)
  const mySessions = useMemo(
    () => sessions.filter((s) => myStudentIds.has(s.studentId) || s.coach === 'Sarah'),
    [sessions, myStudentIds],
  );

  const filteredSessions = useMemo(() => {
    let list = mySessions;
    if (status !== 'All') list = list.filter((s) => s.status === status);
    if (filterStudentId) list = list.filter((s) => s.studentId === filterStudentId);
    return [...list].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  }, [mySessions, status, filterStudentId]);

  const deliveredHours = mySessions.reduce(
    (sum, s) => sum + (isSessionCountedForUsage(s) ? (Number(s.hours) || 0) : 0),
    0,
  );
  const scheduledSessions = mySessions.filter((s) => s.status === 'Scheduled').length;

  const handleAddSession = useCallback(async () => {
    const errors = {};
    if (!sessionForm.studentId) errors.studentId = 'Select a student';
    if (!sessionForm.date) errors.date = 'Date is required';
    if (!sessionForm.hours || Number(sessionForm.hours) <= 0) errors.hours = 'Enter hours';
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    try {
      const student = myStudents.find((s) => s.id === sessionForm.studentId);
      await saveSession({
        ...sessionForm,
        hours: Number(sessionForm.hours) || 0,
        studentName: student?.name || '',
        coach: 'Sarah',
      });
      setSessionForm(emptySessionForm());
      setShowAddSession(false);
      setFormErrors({});
    } finally {
      setSaving(false);
    }
  }, [sessionForm, saveSession, myStudents]);

  const handleDeleteSession = useCallback(async (sessionId, studentName, hours) => {
    if (!window.confirm(`Delete ${formatHours(hours)} session for ${studentName}?`)) return;
    if (deleteSession) await deleteSession(sessionId);
  }, [deleteSession]);

  if (loading) {
    return (
      <PageShell icon={Video} title="Session Log" subtitle="Log PAT & QR tutoring sessions">
        <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-lo)' }}>Loading...</div>
      </PageShell>
    );
  }

  return (
    <PageShell
      icon={Video}
      title="Session Log"
      subtitle="Log PAT & QR tutoring sessions — visible to Thomas for tracking"
    >
      <div className="metric-grid metric-grid--three">
        <MetricCard helper="Completed + scheduled" label="Total sessions" value={mySessions.length} />
        <MetricCard helper="From completed sessions" label="Hours delivered" value={formatHours(deliveredHours)} />
        <MetricCard helper="Upcoming sessions" label="Scheduled" value={scheduledSessions} />
      </div>

      {/* Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
        <div className="segmented-control" style={{ marginBottom: 0 }}>
          {statusOptions.map((opt) => (
            <button
              className={['segmented-control__item', opt === status ? 'segmented-control__item--active' : ''].filter(Boolean).join(' ')}
              key={opt}
              onClick={() => setStatus(opt)}
              type="button"
            >
              {opt}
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
          {myStudents.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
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
                  {myStudents.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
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
                  placeholder="1.5"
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
                placeholder="e.g. PAT keyhole + QR probability"
              />
            </div>
            <div className="form-row">
              <div>
                <label className="form-label">Homework Assigned</label>
                <input
                  className="form-input"
                  value={sessionForm.homework}
                  onChange={(e) => setSessionForm((f) => ({ ...f, homework: e.target.value }))}
                  placeholder="e.g. PAT practice set 3"
                />
              </div>
              <div>
                <label className="form-label">Session Notes</label>
                <input
                  className="form-input"
                  value={sessionForm.note}
                  onChange={(e) => setSessionForm((f) => ({ ...f, note: e.target.value }))}
                  placeholder="Optional note for Thomas"
                />
              </div>
            </div>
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
            subtitle="Log your first tutoring session above."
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
                  <th style={{ textAlign: 'right' }}>Hours</th>
                  <th>Status</th>
                  <th>Note</th>
                  <th style={{ width: 44 }} />
                </tr>
              </thead>
              <tbody>
                {filteredSessions.map((s) => (
                  <tr key={s.id || s._id}>
                    <td style={{ whiteSpace: 'nowrap' }}>{formatDate(s.date)}</td>
                    <td>{s.studentName}</td>
                    <td style={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {s.topicSummary || '\u2014'}
                    </td>
                    <td style={{ color: 'var(--text-mid)', fontSize: 12 }}>{s.sessionType || 'Tutoring'}</td>
                    <td style={{ textAlign: 'right', fontWeight: 600 }} className="tabular-nums">
                      {formatHours(s.hours)}
                    </td>
                    <td>
                      <Badge tone={s.status === 'Completed' ? 'success' : 'warning'}>{s.status}</Badge>
                    </td>
                    <td style={{ color: 'var(--text-lo)', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {s.note || '\u2014'}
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
        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-hi)', marginBottom: 12 }}>Hours by Student</div>
        <div className="stagger" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 10 }}>
          {myStudents.map((s) => {
            const studentSessions = mySessions.filter((sess) => sess.studentId === s.id);
            const hoursUsed = studentSessions.reduce((sum, sess) => sum + (isSessionCountedForUsage(sess) ? (Number(sess.hours) || 0) : 0), 0);
            const scheduled = studentSessions.filter((sess) => sess.status === 'Scheduled').length;
            return (
              <div
                key={s.id}
                className={`student-overview-card${filterStudentId === s.id ? ' student-overview-card--active' : ''}`}
                onClick={() => setFilterStudentId((prev) => prev === s.id ? '' : s.id)}
              >
                <div className="student-overview-card__name">{s.name}</div>
                <div className="student-overview-card__row">
                  <span style={{ color: 'var(--text-lo)' }}>Hours</span>
                  <span style={{ fontWeight: 600, color: 'var(--gold)' }}>{formatHours(hoursUsed)}</span>
                </div>
                <div className="student-overview-card__row">
                  <span style={{ color: 'var(--text-lo)' }}>Sessions</span>
                  <span style={{ fontWeight: 600 }}>{studentSessions.length}</span>
                </div>
                {scheduled > 0 && (
                  <div style={{ fontSize: 11, color: 'var(--text-lo)', marginTop: 6 }}>
                    {scheduled} upcoming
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
