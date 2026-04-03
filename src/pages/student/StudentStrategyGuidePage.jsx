import { useState } from 'react';
import { BookOpen, ChevronDown, AlertTriangle, Zap, Target, Brain, Star } from 'lucide-react';
import { PageShell } from '../../components/common/PageShell';
import { SECTION_STRATEGIES, getSectionStatus } from '../../data/sectionStrategy';
import { SUBJECTS } from '../../features/schedules/utils';
import { usePortal } from '../../app/providers/PortalProvider';

const SECTION_KEYS = ['Bio', 'GChem', 'OChem', 'PAT', 'RC', 'QR'];

/* ─── Status Badge ─── */
function StatusBadge({ statusLabel }) {
  const colorMap = {
    'Building Foundation': { bg: 'var(--danger-bg)', border: 'var(--danger-border)', text: 'var(--danger)' },
    Developing: { bg: 'var(--warning-bg)', border: 'var(--warning-border)', text: 'var(--warning)' },
    Solid: { bg: 'var(--success-bg)', border: 'var(--success-border)', text: 'var(--success)' },
    Strong: { bg: 'var(--info-bg)', border: 'var(--info-border)', text: 'var(--info)' },
    Elite: { bg: 'var(--gold-bg)', border: 'var(--gold-border)', text: 'var(--gold)' },
  };
  const c = colorMap[statusLabel] || colorMap['Building Foundation'];
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', padding: '4px 12px',
      borderRadius: 'var(--r-pill)', fontSize: 11, fontWeight: 700,
      background: c.bg, border: `1px solid ${c.border}`, color: c.text,
      letterSpacing: '0.02em', textTransform: 'uppercase',
    }}>
      {statusLabel || 'No Data'}
    </span>
  );
}

/* ─── Protocol Step ─── */
function ProtocolStep({ index, item, color }) {
  const stepText = typeof item === 'string' ? item : item.step;
  const detailText = typeof item === 'object' ? item.detail : null;

  return (
    <div style={{
      display: 'flex', gap: 14, alignItems: 'flex-start',
      padding: '14px 0',
      borderBottom: '1px solid var(--border)',
    }}>
      <div style={{
        width: 30, height: 30, borderRadius: 10, flexShrink: 0,
        background: `${color}12`, border: `1px solid ${color}30`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 13, fontWeight: 800, color: color,
      }}>
        {index + 1}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontSize: 14, fontWeight: 700, color: 'var(--text-hi)',
          lineHeight: 1.4, marginBottom: detailText ? 6 : 0,
        }}>
          {stepText}
        </div>
        {detailText && (
          <div style={{
            fontSize: 13, color: 'var(--text-mid)', lineHeight: 1.7,
          }}>
            {detailText}
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Study Mode Card ─── */
function StudyModeCard({ mode, color }) {
  const name = typeof mode === 'string' ? mode : (mode.name || mode.mode);
  const desc = typeof mode === 'object' ? (mode.description || mode.detail) : null;
  const icons = { 'Learn Mode': Brain, 'Quiz Mode': Target, 'Review Mode': Zap };
  const Icon = icons[name] || Brain;

  return (
    <div style={{
      padding: '14px 16px', borderRadius: 'var(--r-md)',
      background: 'var(--bg-surface)',
      border: '1px solid var(--border)',
      transition: 'all 0.2s ease',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: desc ? 8 : 0 }}>
        <div style={{
          width: 26, height: 26, borderRadius: 8,
          background: `${color}15`, border: `1px solid ${color}25`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Icon size={13} color={color} />
        </div>
        <span style={{ fontSize: 13, fontWeight: 700, color: color }}>
          {name}
        </span>
      </div>
      {desc && (
        <div style={{ fontSize: 13, color: 'var(--text-mid)', lineHeight: 1.6, paddingLeft: 34 }}>
          {desc}
        </div>
      )}
    </div>
  );
}

/* ─── Decision Tree (OChem) ─── */
function DecisionTree({ tree, color }) {
  if (!tree) return null;
  const steps = tree.steps || [];

  return (
    <div style={{
      marginBottom: 24, padding: '18px 20px', borderRadius: 'var(--r-lg)',
      background: 'linear-gradient(135deg, var(--bg-surface) 0%, transparent 100%)',
      border: '1px solid var(--border)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
        <div style={{
          width: 28, height: 28, borderRadius: 8,
          background: `${color}15`, border: `1px solid ${color}30`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Target size={14} color={color} />
        </div>
        <h4 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: color }}>
          {tree.title || 'Decision Tree Framework'}
        </h4>
      </div>
      {tree.description && (
        <p style={{
          fontSize: 13, color: 'var(--text-mid)', margin: '0 0 16px',
          lineHeight: 1.6, paddingLeft: 38,
        }}>
          {tree.description}
        </p>
      )}
      <div style={{ display: 'grid', gap: 8 }}>
        {steps.map((step, i) => (
          <div key={i} style={{
            display: 'flex', gap: 12, alignItems: 'flex-start',
            padding: '12px 14px', borderRadius: 'var(--r-md)',
            background: i === 0 ? `${color}08` : 'var(--bg-panel)',
            border: `1px solid ${i === 0 ? `${color}25` : 'var(--border)'}`,
          }}>
            <div style={{
              width: 28, height: 28, borderRadius: 8, flexShrink: 0,
              background: `${color}12`, border: `1px solid ${color}25`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 12, fontWeight: 800, color: color,
            }}>
              {i + 1}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-hi)', marginBottom: 6 }}>
                {step.label || step.question}
              </div>
              {step.options && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {step.options.map((opt, j) => (
                    <span key={j} style={{
                      padding: '3px 10px', borderRadius: 'var(--r-pill)',
                      background: 'var(--bg-panel)', fontSize: 11, fontWeight: 500,
                      color: 'var(--text-lo)', border: '1px solid var(--border)',
                    }}>
                      {opt}
                    </span>
                  ))}
                </div>
              )}
              {step.action && (
                <div style={{ fontSize: 12, color: 'var(--text-mid)', marginTop: 4 }}>{step.action}</div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Section Card ─── */
function SectionCard({ sectionKey, strategy, avgScore, expanded, onToggle }) {
  const meta = SUBJECTS[sectionKey];
  if (!meta || !strategy) return null;

  const statusLabel = getSectionStatus(sectionKey, avgScore);
  const approach = strategy.approach;
  const color = meta.color;

  // Normalize watchFor to array
  const watchForItems = Array.isArray(approach.watchFor)
    ? approach.watchFor
    : approach.watchFor ? [approach.watchFor] : [];

  // Normalize studyModes to array
  const studyModeItems = Array.isArray(approach.studyModes)
    ? approach.studyModes
    : approach.studyModes && typeof approach.studyModes === 'object'
      ? Object.entries(approach.studyModes).map(([key, val]) => ({
          name: key.charAt(0).toUpperCase() + key.slice(1) + ' Mode',
          description: val,
        }))
      : [];

  return (
    <div
      className="strategy-card"
      style={{
        borderRadius: 'var(--r-lg)', overflow: 'hidden',
        border: expanded ? `1px solid ${color}40` : '1px solid var(--border)',
        background: 'var(--bg-panel)',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        boxShadow: expanded ? `0 8px 32px ${color}10, 0 0 0 1px ${color}15` : 'none',
      }}
    >
      {/* Header */}
      <button
        type="button"
        onClick={onToggle}
        style={{
          width: '100%', textAlign: 'left', cursor: 'pointer',
          padding: '20px 22px', border: 'none',
          background: expanded
            ? `linear-gradient(135deg, ${color}10 0%, transparent 60%)`
            : 'transparent',
          display: 'flex', alignItems: 'center', gap: 16,
          transition: 'all 0.3s ease',
        }}
      >
        <div style={{
          width: 44, height: 44, borderRadius: 14, flexShrink: 0,
          background: `${color}12`, border: `1.5px solid ${color}30`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 20, transition: 'all 0.3s ease',
          boxShadow: expanded ? `0 4px 12px ${color}20` : 'none',
        }}>
          {strategy.icon}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-hi)', letterSpacing: '-0.01em' }}>
            {meta.label}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-lo)', marginTop: 3, lineHeight: 1.4 }}>
            {strategy.tagline}
          </div>
        </div>
        <StatusBadge statusLabel={statusLabel} />
        <ChevronDown
          size={18}
          color="var(--text-lo)"
          style={{
            transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.3s ease',
            flexShrink: 0,
          }}
        />
      </button>

      {/* Expanded Content */}
      {expanded && (
        <div style={{
          padding: '0 22px 24px',
          animation: 'fadeSlideIn 0.3s ease forwards',
        }}>
          {/* Approach Premise */}
          <div style={{
            padding: '16px 18px', borderRadius: 'var(--r-md)',
            background: 'var(--bg-surface)', marginBottom: 24,
            borderLeft: `3px solid ${color}`,
            boxShadow: `inset 4px 0 12px -4px ${color}15`,
          }}>
            <div style={{
              fontSize: 11, fontWeight: 700, color: color,
              marginBottom: 6, letterSpacing: '0.08em', textTransform: 'uppercase',
            }}>
              Core Approach
            </div>
            <div style={{ fontSize: 14, color: 'var(--text-hi)', lineHeight: 1.7 }}>
              {approach.premise}
            </div>
          </div>

          {/* Protocol Steps */}
          {approach.protocol?.length > 0 && (
            <div style={{ marginBottom: 24 }}>
              <SectionLabel label="Study Protocol" color={color} />
              <div style={{
                background: 'var(--bg-surface)', borderRadius: 'var(--r-md)',
                padding: '4px 18px', border: '1px solid var(--border)',
              }}>
                {approach.protocol.map((item, i) => (
                  <ProtocolStep key={i} index={i} item={item} color={color} />
                ))}
              </div>
            </div>
          )}

          {/* OChem Decision Tree */}
          {approach.decisionTree && <DecisionTree tree={approach.decisionTree} color={color} />}

          {/* Watch For */}
          {watchForItems.length > 0 && (
            <div style={{ marginBottom: 24 }}>
              <SectionLabel label="Watch For" color="var(--danger)" icon={AlertTriangle} />
              <div style={{ display: 'grid', gap: 8 }}>
                {watchForItems.map((item, i) => (
                  <div key={i} style={{
                    fontSize: 13, color: 'var(--text-mid)', lineHeight: 1.6,
                    padding: '12px 14px', display: 'flex', gap: 10, alignItems: 'flex-start',
                    background: 'var(--danger-bg)', borderRadius: 'var(--r-md)',
                    border: '1px solid var(--danger-border)',
                  }}>
                    <AlertTriangle size={14} color="var(--danger)" style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* High-Yield Topics */}
          {approach.highYield?.length > 0 && (
            <div style={{ marginBottom: 24 }}>
              <SectionLabel label="High-Yield Topics" color="var(--success)" icon={Zap} />
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {approach.highYield.map((topic, i) => (
                  <span key={i} style={{
                    padding: '6px 14px', borderRadius: 'var(--r-pill)',
                    background: 'var(--success-bg)', border: '1px solid var(--success-border)',
                    fontSize: 12, color: 'var(--success)', fontWeight: 600,
                    lineHeight: 1.3,
                  }}>
                    {topic}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Study Modes */}
          {studyModeItems.length > 0 && (
            <div style={{ marginBottom: 24 }}>
              <SectionLabel label="Study Modes" color={color} icon={Brain} />
              <div style={{ display: 'grid', gap: 8 }}>
                {studyModeItems.map((mode, i) => (
                  <StudyModeCard key={i} mode={mode} color={color} />
                ))}
              </div>
            </div>
          )}

          {/* Test Day Tip */}
          {approach.testDayTip && (
            <div style={{
              marginBottom: 24, padding: '16px 18px', borderRadius: 'var(--r-md)',
              background: 'linear-gradient(135deg, var(--gold-bg) 0%, transparent 60%)',
              border: '1px solid var(--gold-border)',
              boxShadow: '0 0 12px rgba(201,168,76,0.08)',
            }}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 8,
                marginBottom: 8, fontSize: 12, fontWeight: 700,
                color: 'var(--gold)', letterSpacing: '0.06em', textTransform: 'uppercase',
              }}>
                <Star size={13} />
                Test Day Tip
              </div>
              <div style={{ fontSize: 14, color: 'var(--text-hi)', lineHeight: 1.7 }}>
                {approach.testDayTip}
              </div>
            </div>
          )}

          {/* Status Levels */}
          <div style={{
            padding: '16px 18px', borderRadius: 'var(--r-md)',
            background: 'var(--bg-surface)', border: '1px solid var(--border)',
          }}>
            <div style={{
              fontSize: 11, fontWeight: 700, color: 'var(--text-lo)',
              letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 10,
            }}>
              Your Progress Level
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {(strategy.statusLevels || []).map((level, i) => {
                const levelLabel = typeof level === 'string' ? level : level.label;
                const isCurrent = statusLabel === levelLabel;
                return (
                  <span key={i} style={{
                    padding: '5px 12px', borderRadius: 'var(--r-pill)',
                    background: isCurrent ? 'var(--gold-bg)' : 'var(--bg-panel)',
                    border: `1px solid ${isCurrent ? 'var(--gold-border)' : 'var(--border)'}`,
                    fontSize: 11, fontWeight: isCurrent ? 700 : 500,
                    color: isCurrent ? 'var(--gold)' : 'var(--text-lo)',
                    transition: 'all 0.2s ease',
                    boxShadow: isCurrent ? '0 0 8px rgba(201,168,76,0.15)' : 'none',
                  }}>
                    {levelLabel}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Shared Section Label ─── */
function SectionLabel({ label, color, icon: Icon }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 8,
      margin: '0 0 10px', fontSize: 12, fontWeight: 700,
      color: color, letterSpacing: '0.06em', textTransform: 'uppercase',
    }}>
      {Icon && <Icon size={13} />}
      {label}
    </div>
  );
}

/* ─── Main Page ─── */
export function StudentStrategyGuidePage() {
  const { currentStudent, practiceTests } = usePortal();
  const [expandedSection, setExpandedSection] = useState(null);

  // Compute average scores per section from practice tests
  const avgScores = {};
  if (currentStudent) {
    const studentTests = (practiceTests || []).filter((t) => t.studentId === currentStudent.id);
    SECTION_KEYS.forEach((key) => {
      const scores = studentTests
        .map((t) => t.sections?.[key] ?? null)
        .filter((v) => v !== null && v !== undefined);
      if (scores.length > 0) {
        avgScores[key] = scores.reduce((s, v) => s + v, 0) / scores.length;
      }
    });
  }

  return (
    <PageShell
      icon={BookOpen}
      title="Section Strategy Guides"
      subtitle="Elite coaching frameworks for each DAT section — tap any section to expand."
    >
      {/* Intro card */}
      <div style={{
        maxWidth: 820, margin: '0 auto 20px',
        padding: '16px 20px', borderRadius: 'var(--r-lg)',
        background: 'linear-gradient(135deg, var(--gold-bg) 0%, transparent 60%)',
        border: '1px solid var(--gold-border)',
        display: 'flex', alignItems: 'center', gap: 14,
      }}>
        <div style={{
          width: 36, height: 36, borderRadius: 10,
          background: 'var(--gold-bg)', border: '1px solid var(--gold-border)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
        }}>
          <BookOpen size={18} color="var(--gold)" />
        </div>
        <div>
          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--gold)', marginBottom: 2 }}>
            How to Use These Guides
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-mid)', lineHeight: 1.6 }}>
            Each guide contains a study protocol, high-yield topics, and common traps specific to that section.
            Your status badge updates automatically based on your practice test scores.
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gap: 12, maxWidth: 820, margin: '0 auto' }}>
        {SECTION_KEYS.map((key) => (
          <SectionCard
            key={key}
            sectionKey={key}
            strategy={SECTION_STRATEGIES[key]}
            avgScore={avgScores[key] ?? null}
            expanded={expandedSection === key}
            onToggle={() => setExpandedSection(expandedSection === key ? null : key)}
          />
        ))}
      </div>
    </PageShell>
  );
}
