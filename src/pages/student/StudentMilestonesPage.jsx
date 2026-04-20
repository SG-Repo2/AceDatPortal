import { useState, useMemo } from 'react';
import { usePortal } from '../../app/providers/PortalProvider';
import { CheckCircle2, Circle } from 'lucide-react';
import '../../styles/farwa.css';

export function StudentMilestonesPage() {
  const { session, milestones, updateMilestone } = usePortal();
  const [expandedGroups, setExpandedGroups] = useState({ overdue: true, in_progress: true, completed: false });

  if (!session?.studentId) {
    return (
      <div className="fw-page">
        <p style={{ color: 'var(--fw-muted)' }}>Please log in to view your milestones.</p>
      </div>
    );
  }

  // Filter milestones for this student
  const studentMilestones = (milestones || []).filter(m => m.studentId === session.studentId);

  // Categorize milestones
  const today = new Date().toISOString().split('T')[0];
  const categorized = useMemo(() => {
    const overdue = [];
    const inProgress = [];
    const completed = [];

    studentMilestones.forEach(m => {
      if (m.completed) {
        completed.push(m);
      } else if (m.targetDate && m.targetDate < today) {
        overdue.push(m);
      } else {
        inProgress.push(m);
      }
    });

    return {
      overdue: overdue.sort((a, b) => new Date(a.targetDate) - new Date(b.targetDate)),
      inProgress: inProgress.sort((a, b) => new Date(a.targetDate) - new Date(b.targetDate)),
      completed: completed.sort((a, b) => new Date(b.completedDate || 0) - new Date(a.completedDate || 0)),
    };
  }, [studentMilestones, today]);

  const stats = useMemo(() => {
    const total = studentMilestones.length;
    const done = categorized.completed.length;
    const inProg = categorized.inProgress.length;
    const pct = total === 0 ? 0 : Math.round((done / total) * 100);
    return { total, done, inProg, pct };
  }, [studentMilestones, categorized]);

  async function handleToggleMilestone(milestone) {
    try {
      await updateMilestone(milestone.id, {
        completed: !milestone.completed,
        completedDate: !milestone.completed ? new Date().toISOString() : null,
      });
    } catch (error) {
      console.error('Failed to update milestone:', error);
    }
  }

  function formatDate(dateStr) {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  function toggleGroup(groupKey) {
    setExpandedGroups(prev => ({ ...prev, [groupKey]: !prev[groupKey] }));
  }

  return (
    <div className="fw-page">
      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <div className="fw-label">Application Journey</div>
        <h1 className="fw-title">Your Milestones</h1>
        <p className="fw-subtitle">Track your progress through the application cycle. Check off each milestone as you complete it.</p>
      </div>

      {/* Stats Row */}
      <div className="fw-stat-row">
        <div className="fw-stat-card">
          <div className="fw-stat-label">Total Milestones</div>
          <div className="fw-stat-value">{stats.total}</div>
        </div>
        <div className="fw-stat-card">
          <div className="fw-stat-label">Completed</div>
          <div className="fw-stat-value">{stats.done}</div>
        </div>
        <div className="fw-stat-card">
          <div className="fw-stat-label">In Progress</div>
          <div className="fw-stat-value">{stats.inProg}</div>
        </div>
        <div className="fw-stat-card">
          <div className="fw-stat-label">Completion</div>
          <div className="fw-stat-value" style={{ color: 'var(--fw-green)' }}>{stats.pct}%</div>
        </div>
      </div>

      {/* Progress Bar */}
      <div style={{
        background: '#fff',
        border: '1px solid var(--fw-bd)',
        borderRadius: '8px',
        padding: '1rem',
        marginBottom: '2rem',
      }}>
        <div style={{ marginBottom: '0.5rem', fontSize: '0.82rem', color: 'var(--fw-muted)' }}>
          Overall Progress
        </div>
        <div style={{
          width: '100%',
          height: '8px',
          background: 'var(--fw-cd)',
          borderRadius: '10px',
          overflow: 'hidden',
        }}>
          <div style={{
            height: '100%',
            width: `${stats.pct}%`,
            background: 'var(--fw-green)',
            transition: 'width 0.3s ease',
          }} />
        </div>
      </div>

      {/* Overdue Section */}
      {categorized.overdue.length > 0 && (
        <MilestoneGroup
          title="Overdue"
          milestones={categorized.overdue}
          isExpanded={expandedGroups.overdue}
          onToggleExpand={() => toggleGroup('overdue')}
          onToggleMilestone={handleToggleMilestone}
          formatDate={formatDate}
          badgeColor="var(--fw-red)"
          badgeBackground="var(--fw-redl)"
        />
      )}

      {/* In Progress Section */}
      {categorized.inProgress.length > 0 && (
        <MilestoneGroup
          title="In Progress"
          milestones={categorized.inProgress}
          isExpanded={expandedGroups.in_progress}
          onToggleExpand={() => toggleGroup('in_progress')}
          onToggleMilestone={handleToggleMilestone}
          formatDate={formatDate}
          badgeColor="var(--fw-em)"
          badgeBackground="var(--fw-eml)"
        />
      )}

      {/* Completed Section */}
      {categorized.completed.length > 0 && (
        <MilestoneGroup
          title="Completed"
          milestones={categorized.completed}
          isExpanded={expandedGroups.completed}
          onToggleExpand={() => toggleGroup('completed')}
          onToggleMilestone={handleToggleMilestone}
          formatDate={formatDate}
          badgeColor="var(--fw-hint)"
          badgeBackground="var(--fw-cd)"
          isDone
        />
      )}

      {studentMilestones.length === 0 && (
        <div style={{
          background: '#fff',
          border: '1px solid var(--fw-bd)',
          borderRadius: '8px',
          padding: '2rem',
          textAlign: 'center',
          color: 'var(--fw-muted)',
        }}>
          <p>No milestones yet. Your coach will add milestones as you progress through the application cycle.</p>
        </div>
      )}
    </div>
  );
}

function MilestoneGroup({
  title,
  milestones,
  isExpanded,
  onToggleExpand,
  onToggleMilestone,
  formatDate,
  badgeColor,
  badgeBackground,
  isDone = false,
}) {
  return (
    <div style={{ marginBottom: '1.5rem' }}>
      <button
        onClick={onToggleExpand}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          padding: '0.85rem 1rem',
          background: '#fff',
          border: '1px solid var(--fw-bd)',
          borderRadius: '8px',
          cursor: 'pointer',
          transition: 'all 0.15s',
          fontWeight: 500,
          fontSize: '0.9rem',
          color: 'var(--fw-ink)',
        }}
        onMouseEnter={e => e.target.style.background = 'var(--fw-cd)'}
        onMouseLeave={e => e.target.style.background = '#fff'}
      >
        <span style={{ flex: 1, textAlign: 'left' }}>{title}</span>
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '20px',
          height: '20px',
          background: badgeBackground,
          color: badgeColor,
          borderRadius: '50%',
          fontSize: '0.75rem',
          fontWeight: 600,
        }}>
          {milestones.length}
        </span>
        <span style={{ fontSize: '1.2rem', color: 'var(--fw-muted)' }}>
          {isExpanded ? '▼' : '▶'}
        </span>
      </button>

      {isExpanded && (
        <div style={{ marginTop: '0.5rem' }}>
          {milestones.map(milestone => (
            <div key={milestone.id} className="fw-card" style={{ marginBottom: '0.75rem' }}>
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                <button
                  onClick={() => onToggleMilestone(milestone)}
                  style={{
                    flexShrink: 0,
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '0.2rem',
                    display: 'flex',
                    alignItems: 'center',
                    marginTop: '0.1rem',
                  }}
                >
                  {milestone.completed ? (
                    <CheckCircle2 size={20} color="var(--fw-green)" />
                  ) : (
                    <Circle size={20} color="var(--fw-hint)" />
                  )}
                </button>
                <div style={{ flex: 1 }}>
                  <h3 style={{
                    margin: '0 0 0.3rem',
                    fontSize: '0.95rem',
                    fontWeight: 600,
                    color: 'var(--fw-ink)',
                    textDecoration: milestone.completed ? 'line-through' : 'none',
                    opacity: milestone.completed ? 0.6 : 1,
                  }}>
                    {milestone.title}
                  </h3>
                  {milestone.description && (
                    <p style={{
                      margin: '0.3rem 0 0.5rem',
                      fontSize: '0.82rem',
                      color: 'var(--fw-muted)',
                      lineHeight: 1.5,
                    }}>
                      {milestone.description}
                    </p>
                  )}
                  <div style={{ display: 'flex', gap: '1rem', fontSize: '0.75rem', color: 'var(--fw-hint)' }}>
                    {milestone.targetDate && (
                      <span>Target: <strong style={{ color: 'var(--fw-muted)' }}>{formatDate(milestone.targetDate)}</strong></span>
                    )}
                    {milestone.completedDate && (
                      <span>Completed: <strong style={{ color: 'var(--fw-muted)' }}>{formatDate(milestone.completedDate)}</strong></span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
