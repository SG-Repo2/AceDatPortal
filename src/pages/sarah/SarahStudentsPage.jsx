import { useMemo } from 'react';
import { Users } from 'lucide-react';
import { usePortalWithToast } from '../../hooks/usePortalWithToast';
import { usePortal } from '../../app/providers/PortalProvider';
import { PageShell } from '../../components/common/PageShell';
import { EmptyState } from '../../components/EmptyState';
import { Badge } from '../../components/common/Badge';
import { formatHours } from '../../utils/formatters';
import { isSessionCountedForUsage } from '../../utils/selectors';

export function SarahStudentsPage() {
  const { students, sessions, mqlEntries, loading } = usePortalWithToast();
  const { sarahStudentIds } = usePortal();

  const myStudents = useMemo(
    () => students.filter((s) => sarahStudentIds.includes(s.id)),
    [students, sarahStudentIds],
  );
  const myStudentIds = useMemo(() => new Set(myStudents.map((s) => s.id)), [myStudents]);

  const mySessions = useMemo(
    () => sessions.filter((s) => myStudentIds.has(s.studentId) || s.coach === 'Sarah'),
    [sessions, myStudentIds],
  );

  const myMQL = useMemo(
    () => mqlEntries.filter((e) => myStudentIds.has(e.studentId) && (e.section === 'PAT' || e.section === 'QR')),
    [mqlEntries, myStudentIds],
  );

  // Per-student stats
  const studentStats = useMemo(() => {
    const map = {};
    myStudents.forEach((s) => {
      map[s.id] = { sessions: 0, hours: 0, mqlPAT: 0, mqlQR: 0, lastSession: null };
    });
    mySessions.forEach((s) => {
      if (!map[s.studentId]) return;
      map[s.studentId].sessions++;
      if (isSessionCountedForUsage(s)) map[s.studentId].hours += Number(s.hours) || 0;
      const d = new Date(s.date || 0);
      if (!map[s.studentId].lastSession || d > map[s.studentId].lastSession) {
        map[s.studentId].lastSession = d;
      }
    });
    myMQL.forEach((e) => {
      if (!map[e.studentId]) return;
      if (e.section === 'PAT') map[e.studentId].mqlPAT++;
      if (e.section === 'QR') map[e.studentId].mqlQR++;
    });
    return map;
  }, [myStudents, mySessions, myMQL]);

  if (loading) {
    return (
      <PageShell icon={Users} title="My Students" subtitle="PAT & QR students assigned to Sarah">
        <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-lo)' }}>Loading...</div>
      </PageShell>
    );
  }

  return (
    <PageShell
      icon={Users}
      title="My Students"
      subtitle="PAT & QR students assigned to Sarah — shared with Thomas"
    >
      {myStudents.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No students assigned"
          subtitle="Students with Coach = 'Sarah' in Airtable will appear here."
        />
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {myStudents.map((s) => {
            const stat = studentStats[s.id] || {};
            const lastDate = stat.lastSession
              ? stat.lastSession.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
              : 'No sessions';
            return (
              <div
                key={s.id}
                className="panel"
                style={{ padding: '16px 20px' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-hi)', marginBottom: 4 }}>
                      {s.name}
                    </div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      <Badge tone={s.status === 'Active' || s.status === 'In progress' ? 'success' : 'muted'}>
                        {s.status || 'Unknown'}
                      </Badge>
                      <span style={{ fontSize: 12, color: 'var(--text-lo)' }}>
                        Last session: {lastDate}
                      </span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 20, textAlign: 'center' }}>
                    <div>
                      <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--gold)' }}>{formatHours(stat.hours)}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-lo)' }}>Hours</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-hi)' }}>{stat.sessions}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-lo)' }}>Sessions</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 18, fontWeight: 800, color: '#3498db' }}>{stat.mqlPAT}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-lo)' }}>PAT MQL</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 18, fontWeight: 800, color: '#9b59b6' }}>{stat.mqlQR}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-lo)' }}>QR MQL</div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </PageShell>
  );
}
