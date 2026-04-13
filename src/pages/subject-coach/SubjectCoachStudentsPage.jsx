import { Users } from 'lucide-react';
import { PageShell } from '../../components/common/PageShell';
import { EmptyState } from '../../components/EmptyState';
import { Badge } from '../../components/common/Badge';
import { formatHours } from '../../utils/formatters';
import { useSubjectCoachScope } from '../../hooks/useSubjectCoachScope';

export function SubjectCoachStudentsPage() {
  const {
    coachName,
    isMasterView,
    loading,
    activeStudents,
    studentStats,
  } = useSubjectCoachScope();

  if (loading) {
    return (
      <PageShell icon={Users} title="My Students" subtitle="PAT & QR students">
        <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-lo)' }}>Loading...</div>
      </PageShell>
    );
  }

  return (
    <PageShell
      icon={Users}
      title={isMasterView ? 'Subject Coaching Students' : 'My Students'}
      subtitle={
        isMasterView
          ? 'PAT & QR students across all subject coaches'
          : `PAT & QR students assigned to ${coachName}`
      }
    >
      {activeStudents.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No students assigned"
          subtitle={
            isMasterView
              ? 'Assign a subject coach to students to populate this view.'
              : `Students assigned to ${coachName} will appear here.`
          }
        />
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {activeStudents.map((student) => {
            const stat = studentStats[student.id] || {};
            const lastDate = stat.lastSession
              ? stat.lastSession.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
              : 'No sessions';

            return (
              <div key={student.id} className="panel" style={{ padding: '16px 20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-hi)', marginBottom: 4 }}>
                      {student.name}
                    </div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      <Badge tone={student.status === 'Active' || student.status === 'In progress' ? 'success' : 'muted'}>
                        {student.status || 'Unknown'}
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
