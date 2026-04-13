import { useCallback, useMemo, useState } from 'react';
import { Video, Plus } from 'lucide-react';
import { usePortalWithToast } from '../../hooks/usePortalWithToast';
import { MetricCard } from '../../components/common/MetricCard';
import { PageShell } from '../../components/common/PageShell';
import { EmptyState } from '../../components/EmptyState';
import { formatDate } from '../../utils/date';
import { formatHours } from '../../utils/formatters';
import { isSessionCountedForUsage } from '../../utils/selectors';
import { useSubjectCoachScope } from '../../hooks/useSubjectCoachScope';

const STATUS_OPTIONS = ['All', 'Completed', 'Scheduled'];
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

export function SubjectCoachSessionLogPage() {
  const { saveSession, deleteSession } = usePortalWithToast();
  const {
    coachName,
    isMasterView,
    loading,
    activeStudents,
    activeSessions,
  } = useSubjectCoachScope();

  const [status, setStatus] = useState('All');
  const [showAddSession, setShowAddSession] = useState(false);
  const [sessionForm, setSessionForm] = useState(emptySessionForm());
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [filterStudentId, setFilterStudentId] = useState('');

  const filteredSessions = useMemo(() => {
    let list = activeSessions;
    if (status !== 'All') list = list.filter((session) => session.status === status);
    if (filterStudentId) list = list.filter((session) => session.studentId === filterStudentId);
    return [...list].sort((left, right) => new Date(right.date || 0) - new Date(left.date || 0));
  }, [activeSessions, status, filterStudentId]);

  const deliveredHours = useMemo(() => (
    activeSessions.reduce(
      (sum, session) => sum + (isSessionCountedForUsage(session) ? (Number(session.hours) || 0) : 0),
      0,
    )
  ), [activeSessions]);

  const scheduledSessions = useMemo(() => (
    activeSessions.filter((session) => session.status === 'Scheduled').length
  ), [activeSessions]);

  const handleAddSession = useCallback(async () => {
    const errors = {};
    if (!sessionForm.studentId) errors.studentId = 'Select a student';
    if (!sessionForm.date) errors.date = 'Date is required';
    if (!sessionForm.hours || Number(sessionForm.hours) <= 0) errors.hours = 'Enter hours';
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    try {
      const student = activeStudents.find((entry) => entry.id === sessionForm.studentId);
      await saveSession({
        ...sessionForm,
        hours: Number(sessionForm.hours) || 0,
        studentName: student?.name || '',
        coach: coachName,
      });
      setSessionForm(emptySessionForm());
      setShowAddSession(false);
      setFormErrors({});
    } finally {
      setSaving(false);
    }
  }, [coachName, sessionForm, saveSession, activeStudents]);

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
      subtitle={
        isMasterView
          ? 'Review PAT & QR tutoring sessions across subject coaches'
          : `Log PAT & QR tutoring sessions for ${coachName}'s students`
      }
    >
      <div className="metric-grid metric-grid--three">
        <MetricCard helper="Completed + scheduled" label="Total sessions" value={activeSessions.length} />
        <MetricCard helper="From completed sessions" label="Hours delivered" value={formatHours(deliveredHours)} />
        <MetricCard helper="Upcoming sessions" label="Scheduled" value={scheduledSessions} />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
        <div className="segmented-control" style={{ marginBottom: 0 }}>
          {STATUS_OPTIONS.map((option) => (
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
          onChange={(event) => setFilterStudentId(event.target.value)}
          style={{ maxWidth: 180 }}
        >
          <option value="">All Students</option>
          {activeStudents.map((student) => <option key={student.id} value={student.id}>{student.name}</option>)}
        </select>

        <button
          className="btn btn-gold btn--sm"
          onClick={() => setShowAddSession(!showAddSession)}
          style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 5 }}
        >
          <Plus size={14} /> Log Session
        </button>
      </div>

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
                  onChange={(event) => {
                    setSessionForm((form) => ({ ...form, studentId: event.target.value }));
                    setFormErrors((errors) => ({ ...errors, studentId: undefined }));
                  }}
                >
                  <option value="">Select student</option>
                  {activeStudents.map((student) => <option key={student.id} value={student.id}>{student.name}</option>)}
                </select>
                {formErrors.studentId && <div className="form-helper form-helper--error">{formErrors.studentId}</div>}
              </div>
              <div>
                <label className="form-label">Date *</label>
                <input
                  className={`form-input ${formErrors.date ? 'form-input--error' : ''}`}
                  type="date"
                  value={sessionForm.date}
                  onChange={(event) => {
                    setSessionForm((form) => ({ ...form, date: event.target.value }));
                    setFormErrors((errors) => ({ ...errors, date: undefined }));
                  }}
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
                  onChange={(event) => {
                    setSessionForm((form) => ({ ...form, hours: event.target.value }));
                    setFormErrors((errors) => ({ ...errors, hours: undefined }));
                  }}
                />
                {formErrors.hours && <div className="form-helper form-helper--error">{formErrors.hours}</div>}
              </div>
              <div>
                <label className="form-label">Type</label>
                <select
                  className="form-select"
                  value={sessionForm.sessionType}
                  onChange={(event) => setSessionForm((form) => ({ ...form, sessionType: event.target.value }))}
                >
                  {SESSION_TYPES.map((type) => <option key={type}>{type}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={sessionForm.status}
                  onChange={(event) => setSessionForm((form) => ({ ...form, status: event.target.value }))}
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
                onChange={(event) => setSessionForm((form) => ({ ...form, topicSummary: event.target.value }))}
                placeholder="e.g. PAT keyhole + QR probability"
              />
            </div>
            <div className="form-row">
              <div>
                <label className="form-label">Homework Assigned</label>
                <input
                  className="form-input"
                  value={sessionForm.homework}
                  onChange={(event) => setSessionForm((form) => ({ ...form, homework: event.target.value }))}
                  placeholder="e.g. PAT practice set 3"
                />
              </div>
              <div>
                <label className="form-label">Session Notes</label>
                <input
                  className="form-input"
                  value={sessionForm.note}
                  onChange={(event) => setSessionForm((form) => ({ ...form, note: event.target.value }))}
                  placeholder="Any wins, concerns, or follow-up"
                />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button className="btn btn-subtle" onClick={() => setShowAddSession(false)} type="button">Cancel</button>
              <button className="btn btn-gold" disabled={saving} onClick={handleAddSession} type="button">
                {saving ? 'Saving...' : 'Save Session'}
              </button>
            </div>
          </div>
        </div>
      )}

      {filteredSessions.length === 0 ? (
        <EmptyState
          icon={Video}
          title="No sessions yet"
          subtitle="Log your first PAT & QR tutoring session to start tracking hours."
        />
      ) : (
        <div className="table-shell">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Student</th>
                <th>Coach</th>
                <th>Type</th>
                <th style={{ textAlign: 'right' }}>Hours</th>
                <th>Status</th>
                <th>Topics</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filteredSessions.map((session) => (
                <tr key={session.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>{formatDate(session.date)}</td>
                  <td style={{ fontWeight: 600 }}>{session.studentName || session.studentId}</td>
                  <td>{session.coach || coachName}</td>
                  <td>{session.sessionType || 'Tutoring'}</td>
                  <td style={{ textAlign: 'right' }} className="tabular-nums">{formatHours(session.hours)}</td>
                  <td>{session.status || 'Completed'}</td>
                  <td style={{ color: 'var(--text-lo)' }}>{session.topicSummary || '—'}</td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      className="btn btn-subtle btn--sm"
                      onClick={() => handleDeleteSession(session.id, session.studentName || session.studentId, session.hours)}
                      type="button"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </PageShell>
  );
}
