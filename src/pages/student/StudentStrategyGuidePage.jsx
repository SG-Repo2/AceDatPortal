import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { PageShell } from '../../components/common/PageShell';
import { getAllSectionStrategies, getSectionStatus } from '../../data/sectionStrategy';
import { SUBJECTS, SECTION_CODE_TO_KEY } from '../../features/schedules/utils';
import { usePortal } from '../../app/providers/PortalProvider';

const strategies = getAllSectionStrategies();
const SECTION_KEYS = Object.keys(strategies);

function StatusBadge({ status }) {
  const colors = {
    Struggling: { bg: 'var(--danger-bg)', border: 'var(--danger-border)', text: 'var(--danger)' },
    Building: { bg: 'var(--warning-bg)', border: 'var(--warning-border)', text: 'var(--warning)' },
    Solid: { bg: 'var(--success-bg)', border: 'var(--success-border)', text: 'var(--success)' },
    Elite: { bg: 'var(--gold-bg)', border: 'var(--gold-border)', text: 'var(--gold)' },
  };
  const c = colors[status?.label] || colors.Building;
  return (
    <span style={{
      display: 'inline-block', padding: '3px 10px',
      borderRadius: 'var(--r-pill)', fontSize: 11, fontWeight: 700,
      background: c.bg, border: `1px solid ${c.border}`, color: c.text,
    }}>
      {status?.label || 'No Data'}
    </span>
  );
}

function ProtocolStep({ index, text }) {
  return (
    <div style={{
      display: 'flex', gap: 12, alignItems: 'flex-start',
      padding: '10px 0', borderBottom: '1px solid var(--border)',
    }}>
      <div style={{
        width: 26, height: 26, borderRadius: '50%', flexShrink: 0,
        background: 'var(--gold-bg)', border: '1px solid var(--gold-border)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 12, fontWeight: 800, color: 'var(--gold)',
      }}>
        {index + 1}
      </div>
      <p style={{ margin: 0, fontSize: 14, color: 'var(--text-hi)', lineHeight: 1.6 }}>{text}</p>
    </div>
  );
}

function StudyModeCard({ mode }) {
  return (
    <div style={{
      padding: '12px 14px', borderRadius: 'var(--r-md)',
      background: 'var(--bg-panel-hover)', border: '1px solid var(--border)',
    }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--gold)', marginBottom: 4 }}>
        {mode.name}
      </div>
      <div style={{ fontSize: 13, color: 'var(--text-mid)', lineHeight: 1.5 }}>
        {mode.description}
      </div>
    </div>
  );
}

function DecisionTreeStep({ step, index }) {
  return (
    <div style={{
      display: 'flex', gap: 12, alignItems: 'flex-start',
      padding: '12px 14px', borderRadius: 'var(--r-md)',
      background: index === 0 ? 'var(--gold-bg)' : 'var(--bg-panel-hover)',
      border: `1px solid ${index === 0 ? 'var(--gold-border)' : 'var(--border)'}`,
    }}>
      <div style={{
        width: 28, height: 28, borderRadius: 8, flexShrink: 0,
        background: 'var(--bg-panel)', border: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 13, fontWeight: 800, color: 'var(--text-hi)',
      }}>
        {index + 1}
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-hi)', marginBottom: 2 }}>
          {step.question}
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-mid)' }}>{step.action}</div>
      </div>
    </div>
  );
}

function SectionCard({ sectionKey, strategy, avgScore, expanded, onToggle }) {
  const meta = SUBJECTS[sectionKey];
  if (!meta || !strategy) return null;

  const status = getSectionStatus(sectionKey, avgScore);
  const approach = strategy.approach;

  return (
    <div style={{
      borderRadius: 'var(--r-lg)', overflow: 'hidden',
      border: expanded ? `1px solid ${meta.color}44` : '1px solid var(--border)',
      background: 'var(--bg-panel)',
      transition: 'border-color 0.2s ease',
    }}>
      {/* Header (always visible, clickable) */}
      <button
        type="button"
        onClick={onToggle}
        style={{
          width: '100%', textAlign: 'left', cursor: 'pointer',
          padding: '18px 20px', border: 'none',
          background: expanded ? meta.surface : 'transparent',
          display: 'flex', alignItems: 'center', gap: 14,
          transition: 'background 0.2s ease',
        }}
      >
        <div style={{
          width: 40, height: 40, borderRadius: 12, flexShrink: 0,
          background: `${meta.color}18`, border: `1px solid ${meta.color}33`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 18,
        }}>
          {strategy.icon}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-hi)' }}>
            {meta.label}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-lo)', marginTop: 2 }}>
            {strategy.tagline}
          </div>
        </div>
        <StatusBadge status={status} />
        <svg
          width="16" height="16" viewBox="0 0 16 16" fill="none"
          style={{
            transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.2s ease',
          }}
        >
          <path d="M4 6L8 10L12 6" stroke="var(--text-lo)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {/* Expanded content */}
      {expanded && (
        <div style={{ padding: '0 20px 20px' }}>
          {/* Premise */}
          <div style={{
            padding: '14px 16px', borderRadius: 'var(--r-md)',
            background: 'var(--bg-surface)', marginBottom: 18,
            borderLeft: `3px solid ${meta.color}`,
          }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: meta.color, marginBottom: 4, letterSpacing: '0.05em' }}>
              APPROACH
            </div>
            <div style={{ fontSize: 14, color: 'var(--text-hi)', lineHeight: 1.6 }}>
              {approach.premise}
            </div>
          </div>

          {/* Protocol steps */}
          <div style={{ marginBottom: 18 }}>
            <h4 style={{ margin: '0 0 8px', fontSize: 13, fontWeight: 700, color: 'var(--text-mid)', letterSpacing: '0.05em' }}>
              STUDY PROTOCOL
            </h4>
            {approach.protocol.map((step, i) => (
              <ProtocolStep key={i} index={i} text={step} />
            ))}
          </div>

          {/* OChem Decision Tree */}
          {strategy.decisionTree && (
            <div style={{ marginBottom: 18 }}>
              <h4 style={{ margin: '0 0 10px', fontSize: 13, fontWeight: 700, color: 'var(--text-mid)', letterSpacing: '0.05em' }}>
                DECISION TREE FRAMEWORK
              </h4>
              <div style={{ display: 'grid', gap: 8 }}>
                {strategy.decisionTree.map((step, i) => (
                  <DecisionTreeStep key={i} step={step} index={i} />
                ))}
              </div>
            </div>
          )}

          {/* Watch For */}
          {approach.watchFor?.length > 0 && (
            <div style={{ marginBottom: 18 }}>
              <h4 style={{ margin: '0 0 8px', fontSize: 13, fontWeight: 700, color: 'var(--danger)', letterSpacing: '0.05em' }}>
                WATCH FOR
              </h4>
              <div style={{ display: 'grid', gap: 6 }}>
                {approach.watchFor.map((item, i) => (
                  <div key={i} style={{
                    fontSize: 13, color: 'var(--text-mid)', lineHeight: 1.5,
                    padding: '6px 0', display: 'flex', gap: 8, alignItems: 'flex-start',
                  }}>
                    <span style={{ color: 'var(--danger)', flexShrink: 0 }}>!</span>
                    {item}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* High-Yield Topics */}
          {approach.highYield?.length > 0 && (
            <div style={{ marginBottom: 18 }}>
              <h4 style={{ margin: '0 0 8px', fontSize: 13, fontWeight: 700, color: 'var(--success)', letterSpacing: '0.05em' }}>
                HIGH-YIELD TOPICS
              </h4>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {approach.highYield.map((topic, i) => (
                  <span key={i} style={{
                    padding: '4px 10px', borderRadius: 'var(--r-pill)',
                    background: 'var(--success-bg)', border: '1px solid var(--success-border)',
                    fontSize: 12, color: 'var(--success)', fontWeight: 600,
                  }}>
                    {topic}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Study Modes */}
          {approach.studyModes?.length > 0 && (
            <div>
              <h4 style={{ margin: '0 0 8px', fontSize: 13, fontWeight: 700, color: 'var(--text-mid)', letterSpacing: '0.05em' }}>
                STUDY MODES
              </h4>
              <div style={{ display: 'grid', gap: 8 }}>
                {approach.studyModes.map((mode, i) => (
                  <StudyModeCard key={i} mode={mode} />
                ))}
              </div>
            </div>
          )}

          {/* Status levels reference */}
          <div style={{ marginTop: 18, padding: '12px 14px', borderRadius: 'var(--r-md)', background: 'var(--bg-surface)' }}>
            <h4 style={{ margin: '0 0 8px', fontSize: 12, fontWeight: 700, color: 'var(--text-lo)', letterSpacing: '0.05em' }}>
              SCORE BENCHMARKS
            </h4>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              {strategy.statusLevels.map((level) => (
                <div key={level.label} style={{ fontSize: 12, color: 'var(--text-mid)' }}>
                  <span style={{ fontWeight: 700, color: 'var(--text-hi)' }}>{level.label}:</span>{' '}
                  {level.range[0]}–{level.range[1]}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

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
      subtitle="Elite coaching frameworks for each DAT section. Tap a section to expand."
    >
      <div style={{ display: 'grid', gap: 12, maxWidth: 820, margin: '0 auto' }}>
        {SECTION_KEYS.map((key) => (
          <SectionCard
            key={key}
            sectionKey={key}
            strategy={strategies[key]}
            avgScore={avgScores[key] ?? null}
            expanded={expandedSection === key}
            onToggle={() => setExpandedSection(expandedSection === key ? null : key)}
          />
        ))}
      </div>
    </PageShell>
  );
}
