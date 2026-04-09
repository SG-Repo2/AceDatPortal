import { useState, useMemo, useCallback, useEffect } from 'react';
import { Layers, RotateCcw, Zap, Brain, AlertTriangle, ChevronRight, Sparkles, Filter } from 'lucide-react';
import { usePortal } from '../../app/providers/PortalProvider';
import { DashboardSkeleton } from '../../components/LoadingSkeleton';
import { CardState } from '../../lib/fsrs';

const SECTIONS = ['Bio', 'GChem', 'OChem', 'PAT', 'QR', 'RC'];

const RATING_CONFIG = [
  { value: 1, label: 'Again', shortLabel: '1', color: '#f87171', bg: 'rgba(248,113,113,0.12)', desc: 'Forgot completely' },
  { value: 2, label: 'Hard', shortLabel: '2', color: '#eab308', bg: 'rgba(234,179,8,0.12)', desc: 'Recalled with effort' },
  { value: 3, label: 'Good', shortLabel: '3', color: '#4ade80', bg: 'rgba(74,222,128,0.12)', desc: 'Recalled correctly' },
  { value: 4, label: 'Easy', shortLabel: '4', color: '#93bbff', bg: 'rgba(37,99,235,0.12)', desc: 'Effortless recall' },
];

const STATE_LABELS = {
  [CardState.NEW]: { label: 'New', color: '#93bbff' },
  [CardState.LEARNING]: { label: 'Learning', color: '#eab308' },
  [CardState.REVIEW]: { label: 'Review', color: '#4ade80' },
  [CardState.RELEARNING]: { label: 'Relearning', color: '#f87171' },
};

// ── Subcomponents ──────────────────────────────────────────────

function StatsBar({ stats }) {
  const items = [
    { label: 'Due Now', value: stats.dueNow, color: 'var(--gold)' },
    { label: 'New', value: stats.new, color: '#93bbff' },
    { label: 'Learning', value: stats.learning, color: '#eab308' },
    { label: 'Mature', value: stats.mature, color: '#4ade80' },
    { label: 'Leeches', value: stats.leeches, color: '#f87171' },
  ];

  return (
    <div style={{
      display: 'flex', gap: 'var(--sp-4)', flexWrap: 'wrap',
      padding: 'var(--sp-4) var(--sp-5)',
      background: 'var(--bg-panel)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--r-md)',
    }}>
      {items.map(item => (
        <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-2)' }}>
          <span style={{
            fontSize: 'var(--text-xl)', fontWeight: 700, color: item.color,
            fontFamily: 'var(--font-body)',
          }}>{item.value}</span>
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-mid)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            {item.label}
          </span>
        </div>
      ))}
      {stats.total > 0 && (
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 'var(--sp-2)' }}>
          <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-mid)' }}>
            Retention: <strong style={{ color: stats.averageRetention >= 0.85 ? '#4ade80' : '#eab308' }}>
              {(stats.averageRetention * 100).toFixed(0)}%
            </strong>
          </span>
        </div>
      )}
    </div>
  );
}

function SectionFilter({ selected, onChange }) {
  return (
    <div style={{ display: 'flex', gap: 'var(--sp-2)', flexWrap: 'wrap', alignItems: 'center' }}>
      <Filter size={14} style={{ color: 'var(--text-lo)' }} />
      <button
        onClick={() => onChange(null)}
        style={{
          padding: '4px 12px',
          borderRadius: 'var(--r-pill)',
          border: `1px solid ${!selected ? 'var(--gold-border)' : 'var(--border)'}`,
          background: !selected ? 'var(--gold-bg)' : 'transparent',
          color: !selected ? 'var(--gold)' : 'var(--text-mid)',
          fontSize: 'var(--text-xs)',
          cursor: 'pointer',
          fontFamily: 'var(--font-body)',
          transition: 'all var(--duration-fast) var(--ease-default)',
        }}
      >
        All
      </button>
      {SECTIONS.map(s => (
        <button
          key={s}
          onClick={() => onChange(s)}
          style={{
            padding: '4px 12px',
            borderRadius: 'var(--r-pill)',
            border: `1px solid ${selected === s ? 'var(--gold-border)' : 'var(--border)'}`,
            background: selected === s ? 'var(--gold-bg)' : 'transparent',
            color: selected === s ? 'var(--gold)' : 'var(--text-mid)',
            fontSize: 'var(--text-xs)',
            cursor: 'pointer',
            fontFamily: 'var(--font-body)',
            transition: 'all var(--duration-fast) var(--ease-default)',
          }}
        >
          {s}
        </button>
      ))}
    </div>
  );
}

function FlashcardViewer({ card, flipped, onFlip, onRate, queuePosition, queueTotal }) {
  if (!card) return null;

  const stateInfo = STATE_LABELS[card.state] || STATE_LABELS[CardState.NEW];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)', alignItems: 'center' }}>
      {/* Card counter + state badge */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)', width: '100%', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-lo)' }}>
          Card {queuePosition} of {queueTotal}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-2)' }}>
          <span style={{
            padding: '2px 10px', borderRadius: 'var(--r-pill)',
            fontSize: 'var(--text-xs)', fontWeight: 600,
            background: `${stateInfo.color}18`, color: stateInfo.color,
            border: `1px solid ${stateInfo.color}30`,
          }}>
            {stateInfo.label}
          </span>
          {card.section && (
            <span style={{
              padding: '2px 10px', borderRadius: 'var(--r-pill)',
              fontSize: 'var(--text-xs)', fontWeight: 600,
              background: 'var(--gold-bg)', color: 'var(--gold)',
              border: '1px solid var(--gold-border)',
            }}>
              {card.section}
            </span>
          )}
        </div>
      </div>

      {/* The card itself */}
      <div
        onClick={onFlip}
        style={{
          width: '100%',
          minHeight: 260,
          padding: 'var(--sp-8)',
          background: flipped ? 'var(--bg-panel-elevated)' : 'var(--bg-panel)',
          border: `1px solid ${flipped ? 'var(--gold-border)' : 'var(--border)'}`,
          borderRadius: 'var(--r-lg)',
          cursor: 'pointer',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 'var(--sp-3)',
          transition: 'all var(--duration-base) var(--ease-default)',
          boxShadow: flipped ? 'var(--shadow-glow)' : 'var(--shadow-sm)',
          userSelect: 'none',
          position: 'relative',
        }}
      >
        {/* Side indicator */}
        <span style={{
          position: 'absolute', top: 'var(--sp-3)', left: 'var(--sp-4)',
          fontSize: 'var(--text-xs)', color: 'var(--text-lo)',
          textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 600,
        }}>
          {flipped ? 'Answer' : 'Question'}
        </span>

        <p style={{
          fontSize: 'var(--text-lg)',
          color: 'var(--text-hi)',
          textAlign: 'center',
          lineHeight: 1.6,
          margin: 0,
          fontFamily: 'var(--font-body)',
          whiteSpace: 'pre-wrap',
        }}>
          {flipped ? card.back : card.front}
        </p>

        {!flipped && (
          <span style={{
            fontSize: 'var(--text-xs)', color: 'var(--text-muted)',
            display: 'flex', alignItems: 'center', gap: 4,
          }}>
            Click or press Space to reveal <ChevronRight size={12} />
          </span>
        )}

        {flipped && card.topic && (
          <span style={{
            position: 'absolute', bottom: 'var(--sp-3)', right: 'var(--sp-4)',
            fontSize: 'var(--text-xs)', color: 'var(--text-lo)', fontStyle: 'italic',
          }}>
            {card.topic}
          </span>
        )}
      </div>

      {/* Rating buttons — only show when flipped */}
      {flipped && (
        <div style={{
          display: 'flex', gap: 'var(--sp-3)', width: '100%', justifyContent: 'center',
        }}>
          {RATING_CONFIG.map(r => (
            <button
              key={r.value}
              onClick={() => onRate(r.value)}
              style={{
                flex: 1, maxWidth: 160,
                padding: 'var(--sp-3) var(--sp-4)',
                borderRadius: 'var(--r-md)',
                border: `1px solid ${r.color}40`,
                background: r.bg,
                color: r.color,
                fontSize: 'var(--text-sm)',
                fontWeight: 600,
                cursor: 'pointer',
                fontFamily: 'var(--font-body)',
                transition: 'all var(--duration-fast) var(--ease-default)',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2,
              }}
              onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = `0 4px 12px ${r.color}20`; }}
              onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none'; }}
            >
              <span>{r.label}</span>
              <span style={{ fontSize: 'var(--text-xs)', opacity: 0.7, fontWeight: 400 }}>{r.desc}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function EmptyDeck({ onGenerate, hasCards, generating }) {
  return (
    <div style={{
      textAlign: 'center',
      padding: 'var(--sp-12) var(--sp-6)',
      background: 'var(--bg-panel)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--r-lg)',
    }}>
      <Layers size={48} style={{ color: 'var(--text-muted)', marginBottom: 'var(--sp-4)' }} />
      <h3 style={{ color: 'var(--text-hi)', fontSize: 'var(--text-lg)', margin: '0 0 var(--sp-2)' }}>
        {hasCards ? 'All caught up!' : 'No flashcards yet'}
      </h3>
      <p style={{ color: 'var(--text-mid)', fontSize: 'var(--text-sm)', margin: '0 0 var(--sp-6)', maxWidth: 400, marginInline: 'auto' }}>
        {hasCards
          ? 'You\'ve reviewed all due cards. Come back later when more are ready.'
          : 'Generate flashcards from your Missed Question Log to start studying with spaced repetition.'}
      </p>
      {!hasCards && (
        <button
          onClick={onGenerate}
          disabled={generating}
          style={{
            padding: 'var(--sp-3) var(--sp-6)',
            borderRadius: 'var(--r-pill)',
            border: 'none',
            background: 'var(--gold)',
            color: '#0a1f0f',
            fontSize: 'var(--text-sm)',
            fontWeight: 600,
            cursor: generating ? 'wait' : 'pointer',
            fontFamily: 'var(--font-body)',
            display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-2)',
            opacity: generating ? 0.6 : 1,
          }}
        >
          <Sparkles size={16} />
          {generating ? 'Generating...' : 'Generate from MQL'}
        </button>
      )}
    </div>
  );
}

function SessionSummary({ reviewed, onRestart }) {
  if (reviewed.length === 0) return null;

  const counts = { 1: 0, 2: 0, 3: 0, 4: 0 };
  reviewed.forEach(r => { counts[r.rating] = (counts[r.rating] || 0) + 1; });

  return (
    <div style={{
      padding: 'var(--sp-6)',
      background: 'var(--bg-panel)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--r-lg)',
    }}>
      <h3 style={{ color: 'var(--text-hi)', fontSize: 'var(--text-base)', margin: '0 0 var(--sp-4)', display: 'flex', alignItems: 'center', gap: 'var(--sp-2)' }}>
        <Brain size={18} /> Session Summary
      </h3>
      <div style={{ display: 'flex', gap: 'var(--sp-4)', flexWrap: 'wrap' }}>
        {RATING_CONFIG.map(r => (
          <div key={r.value} style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-2)' }}>
            <span style={{ fontSize: 'var(--text-xl)', fontWeight: 700, color: r.color }}>{counts[r.value]}</span>
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-mid)' }}>{r.label}</span>
          </div>
        ))}
        <div style={{ marginLeft: 'auto' }}>
          <button
            onClick={onRestart}
            style={{
              padding: 'var(--sp-2) var(--sp-4)',
              borderRadius: 'var(--r-pill)',
              border: '1px solid var(--border)',
              background: 'transparent',
              color: 'var(--text-mid)',
              fontSize: 'var(--text-xs)',
              cursor: 'pointer',
              fontFamily: 'var(--font-body)',
              display: 'flex', alignItems: 'center', gap: 'var(--sp-2)',
            }}
          >
            <RotateCcw size={12} /> Review Again
          </button>
        </div>
      </div>
    </div>
  );
}

function SectionBreakdown({ stats }) {
  const sections = Object.entries(stats.bySection);
  if (sections.length === 0) return null;

  return (
    <div style={{
      padding: 'var(--sp-5)',
      background: 'var(--bg-panel)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--r-md)',
    }}>
      <h4 style={{ color: 'var(--text-hi)', fontSize: 'var(--text-sm)', margin: '0 0 var(--sp-3)', fontWeight: 600 }}>
        Cards by Section
      </h4>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 'var(--sp-3)' }}>
        {sections.map(([name, data]) => (
          <div key={name} style={{
            padding: 'var(--sp-3)',
            background: 'var(--bg-surface)',
            borderRadius: 'var(--r-sm)',
            border: '1px solid var(--border)',
          }}>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--gold)', fontWeight: 600, marginBottom: 4 }}>{name}</div>
            <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-hi)' }}>
              {data.total} cards
              {data.due > 0 && <span style={{ color: 'var(--warning)', marginLeft: 6 }}>({data.due} due)</span>}
            </div>
            {data.leeches > 0 && (
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--danger)', marginTop: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
                <AlertTriangle size={10} /> {data.leeches} leech{data.leeches > 1 ? 'es' : ''}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Main Page Component ──────────────────────────────────────────

export function StudentFlashcardsPage() {
  const {
    currentStudent,
    flashcards,
    mqlEntries,
    reviewFlashcard,
    generateFlashcardsFromMQLEntries,
    getStudentDueCards,
    getStudentCardStats,
  } = usePortal();

  const [flipped, setFlipped] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [sectionFilter, setSectionFilter] = useState(null);
  const [sessionReviews, setSessionReviews] = useState([]);
  const [generating, setGenerating] = useState(false);
  const [sessionComplete, setSessionComplete] = useState(false);

  // ── Derived data ──
  const studentId = currentStudent?.id;

  const stats = useMemo(() => {
    if (!studentId) return null;
    return getStudentCardStats(studentId);
  }, [studentId, getStudentCardStats, flashcards]);

  const dueCards = useMemo(() => {
    if (!studentId) return [];
    return getStudentDueCards(studentId, { limit: 50, section: sectionFilter });
  }, [studentId, sectionFilter, getStudentDueCards, flashcards]);

  const currentCard = dueCards[currentIndex] || null;
  const hasCards = flashcards.filter(c => c.studentId === studentId).length > 0;

  // ── Handlers ──

  const handleFlip = useCallback(() => {
    setFlipped(prev => !prev);
  }, []);

  const handleRate = useCallback(async (rating) => {
    if (!currentCard) return;

    const result = await reviewFlashcard(currentCard.id, rating);
    if (result.success) {
      setSessionReviews(prev => [...prev, { cardId: currentCard.id, rating }]);
    }

    setFlipped(false);

    // Move to next card or end session
    if (currentIndex + 1 >= dueCards.length) {
      setSessionComplete(true);
      setCurrentIndex(0);
    } else {
      setCurrentIndex(prev => prev + 1);
    }
  }, [currentCard, currentIndex, dueCards.length, reviewFlashcard]);

  const handleGenerate = useCallback(async () => {
    if (!studentId) return;
    setGenerating(true);
    try {
      await generateFlashcardsFromMQLEntries(studentId);
    } finally {
      setGenerating(false);
    }
  }, [studentId, generateFlashcardsFromMQLEntries]);

  const handleRestart = useCallback(() => {
    setSessionComplete(false);
    setSessionReviews([]);
    setCurrentIndex(0);
    setFlipped(false);
  }, []);

  // ── Keyboard shortcuts ──
  const handleKeyDown = useCallback((e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    if (e.code === 'Space' && !flipped) {
      e.preventDefault();
      setFlipped(true);
    } else if (flipped) {
      if (e.key === '1') handleRate(1);
      else if (e.key === '2') handleRate(2);
      else if (e.key === '3') handleRate(3);
      else if (e.key === '4') handleRate(4);
    }
  }, [flipped, handleRate]);

  // Attach keyboard listener
  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // ── Loading state ──
  if (!currentStudent) return <DashboardSkeleton />;

  return (
    <div
      className="animate-in stagger"
      style={{ maxWidth: 800, margin: '0 auto', padding: 'var(--sp-6)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-5)' }}
      onKeyDown={handleKeyDown}
      tabIndex={0}
    >
      {/* Page header */}
      <div>
        <h1 style={{
          fontSize: 'var(--text-xl)',
          color: 'var(--text-hi)',
          margin: 0,
          fontFamily: 'var(--font-display)',
          display: 'flex', alignItems: 'center', gap: 'var(--sp-3)',
        }}>
          <Zap size={24} style={{ color: 'var(--gold)' }} />
          Flashcard Review
        </h1>
        <p style={{ color: 'var(--text-mid)', fontSize: 'var(--text-sm)', margin: 'var(--sp-1) 0 0' }}>
          Spaced repetition powered by FSRS — review cards at the optimal time for long-term retention.
        </p>
      </div>

      {/* Stats bar */}
      {stats && stats.total > 0 && <StatsBar stats={stats} />}

      {/* Section filter */}
      {hasCards && (
        <SectionFilter selected={sectionFilter} onChange={(s) => { setSectionFilter(s); setCurrentIndex(0); setFlipped(false); setSessionComplete(false); }} />
      )}

      {/* Session summary (shown after completing a round or during review) */}
      {sessionReviews.length > 0 && sessionComplete && (
        <SessionSummary reviewed={sessionReviews} onRestart={handleRestart} />
      )}

      {/* Main review area */}
      {!sessionComplete && dueCards.length > 0 && currentCard && (
        <FlashcardViewer
          card={currentCard}
          flipped={flipped}
          onFlip={handleFlip}
          onRate={handleRate}
          queuePosition={currentIndex + 1}
          queueTotal={dueCards.length}
        />
      )}

      {/* Empty / all caught up state */}
      {(dueCards.length === 0 && !sessionComplete) && (
        <EmptyDeck onGenerate={handleGenerate} hasCards={hasCards} generating={generating} />
      )}

      {/* Generate from MQL button when cards exist but user wants more */}
      {hasCards && mqlEntries.length > 0 && (
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <button
            onClick={handleGenerate}
            disabled={generating}
            style={{
              padding: 'var(--sp-2) var(--sp-5)',
              borderRadius: 'var(--r-pill)',
              border: '1px solid var(--border)',
              background: 'transparent',
              color: 'var(--text-mid)',
              fontSize: 'var(--text-xs)',
              cursor: generating ? 'wait' : 'pointer',
              fontFamily: 'var(--font-body)',
              display: 'flex', alignItems: 'center', gap: 'var(--sp-2)',
              opacity: generating ? 0.6 : 1,
            }}
          >
            <Sparkles size={14} />
            {generating ? 'Generating...' : 'Generate new cards from MQL'}
          </button>
        </div>
      )}

      {/* Section breakdown */}
      {stats && stats.total > 0 && <SectionBreakdown stats={stats} />}

      {/* Keyboard shortcut hint */}
      {hasCards && (
        <div style={{
          textAlign: 'center',
          padding: 'var(--sp-3)',
          fontSize: 'var(--text-xs)',
          color: 'var(--text-lo)',
        }}>
          Keyboard: <kbd style={{ padding: '1px 6px', borderRadius: 4, background: 'var(--bg-surface)', border: '1px solid var(--border)', fontFamily: 'monospace' }}>Space</kbd> flip
          &nbsp;&middot;&nbsp;
          <kbd style={{ padding: '1px 6px', borderRadius: 4, background: 'var(--bg-surface)', border: '1px solid var(--border)', fontFamily: 'monospace' }}>1</kbd>
          <kbd style={{ padding: '1px 6px', borderRadius: 4, background: 'var(--bg-surface)', border: '1px solid var(--border)', fontFamily: 'monospace' }}>2</kbd>
          <kbd style={{ padding: '1px 6px', borderRadius: 4, background: 'var(--bg-surface)', border: '1px solid var(--border)', fontFamily: 'monospace' }}>3</kbd>
          <kbd style={{ padding: '1px 6px', borderRadius: 4, background: 'var(--bg-surface)', border: '1px solid var(--border)', fontFamily: 'monospace' }}>4</kbd> rate
        </div>
      )}
    </div>
  );
}
