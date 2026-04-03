import { useState, useMemo } from 'react';
import { usePortal } from '../../app/providers/PortalProvider';

const PS_LIMIT = 4500;
const WARN_THRESHOLD = 4200;

export function FarwaPSCheckerPage() {
  const { } = usePortal();

  const [text, setText] = useState('');

  // Compute character, word, and paragraph counts
  const stats = useMemo(() => {
    const chars = text.length;
    const words = text.trim() === '' ? 0 : text.trim().split(/\s+/).length;

    // Paragraphs: split by blank lines (one or more newlines)
    const paragraphs = text.trim() === '' ? 0 : text.split(/\n\n+/).filter(p => p.trim() !== '').length;

    const remaining = PS_LIMIT - chars;
    const wordsAtLimit = Math.round((PS_LIMIT / chars) * words) || 0;

    return { chars, words, paragraphs, remaining, wordsAtLimit };
  }, [text]);

  // Determine color class for count display
  const countClass = stats.chars > PS_LIMIT ? 'over' : stats.chars > WARN_THRESHOLD ? 'warn' : '';

  // Bar fill color and width
  const barFillPercent = Math.min((stats.chars / PS_LIMIT) * 100, 100);
  let barFillColor = 'var(--fw-green)';
  if (stats.chars > PS_LIMIT) barFillColor = 'var(--fw-red)';
  else if (stats.chars > WARN_THRESHOLD) barFillColor = 'var(--fw-amber)';

  const handleClear = () => {
    setText('');
  };

  return (
    <div className="fw-page">
      <div className="fw-label">Student Tool</div>
      <h1 className="fw-title">Personal Statement <em>Checker</em></h1>
      <p className="fw-subtitle">
        Paste your personal statement and monitor character count against the 4,500 character AADSAS limit.
      </p>

      <div className="fw-ps-layout">
        {/* Left column: Editor */}
        <div className="fw-ps-editor-wrap">
          <div className="fw-ps-editor-top">
            <label className="fw-ps-editor-label">Personal Statement</label>
            <div className="fw-ps-count-display">
              <div className={`fw-ps-count-num ${countClass}`}>
                {stats.chars.toLocaleString()}
              </div>
              <div className="fw-ps-count-sub">/ {PS_LIMIT.toLocaleString()} characters</div>
            </div>
          </div>

          <textarea
            className="fw-ps-textarea"
            placeholder="Paste your personal statement here..."
            value={text}
            onChange={(e) => setText(e.target.value)}
          />

          <div className="fw-ps-bar-wrap">
            <div className="fw-ps-bar-label">
              <span>{stats.chars.toLocaleString()} characters used</span>
              <span>{stats.remaining.toLocaleString()} remaining</span>
            </div>
            <div className="fw-ps-bar">
              <div
                className="fw-ps-bar-fill"
                style={{
                  width: `${barFillPercent}%`,
                  background: barFillColor,
                }}
              />
            </div>
          </div>
        </div>

        {/* Right sidebar: Stats and limits */}
        <div className="fw-ps-sidebar">
          {/* Characters stat card */}
          <div className="fw-ps-stat-card">
            <div className="fw-ps-stat-card-label">Characters (with spaces)</div>
            <div className="fw-ps-stat-card-value">{stats.chars.toLocaleString()}</div>
            <div className="fw-ps-stat-card-sub">
              {stats.remaining.toLocaleString()} remaining of {PS_LIMIT.toLocaleString()}
            </div>
          </div>

          {/* Words stat card */}
          <div className="fw-ps-stat-card">
            <div className="fw-ps-stat-card-label">Words</div>
            <div className="fw-ps-stat-card-value">{stats.words.toLocaleString()}</div>
            <div className="fw-ps-stat-card-sub">
              Est. ~{stats.wordsAtLimit.toLocaleString()} words at limit
            </div>
          </div>

          {/* Paragraphs stat card */}
          <div className="fw-ps-stat-card">
            <div className="fw-ps-stat-card-label">Paragraphs</div>
            <div className="fw-ps-stat-card-value">{stats.paragraphs}</div>
            <div className="fw-ps-stat-card-sub">Blank line = new paragraph</div>
          </div>

          {/* AADSAS Limits reference card */}
          <div className="fw-ps-limits-card">
            <div className="fw-ps-stat-card-label">AADSAS Limits</div>
            <div className="fw-ps-limits-row">
              <span className="fw-ps-limits-label">Personal Statement</span>
              <span className="fw-ps-limits-val">4,500</span>
            </div>
            <div className="fw-ps-limits-row">
              <span className="fw-ps-limits-label">Activity Description</span>
              <span className="fw-ps-limits-val">700</span>
            </div>
            <div className="fw-ps-limits-row">
              <span className="fw-ps-limits-label">Most Meaningful</span>
              <span className="fw-ps-limits-val">1,325</span>
            </div>
            <div className="fw-ps-limits-row">
              <span className="fw-ps-limits-label">Disadvantaged Status</span>
              <span className="fw-ps-limits-val">1,325</span>
            </div>
          </div>

          {/* Grammarly integration */}
          <div className="fw-grammarly-box">
            <div className="fw-grammarly-header">
              <div className="fw-grammarly-icon">G</div>
              <div className="fw-grammarly-title">Grammarly</div>
            </div>
            <div className="fw-grammarly-body">
              <p>
                Use Grammarly to check spelling, grammar, tone, and clarity while editing your statement.
              </p>
            </div>
            <a
              href="https://www.grammarly.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="fw-grammarly-btn"
            >
              Install Grammarly
            </a>
          </div>

          {/* Clear button */}
          <button className="fw-ps-clear-btn" onClick={handleClear}>
            Clear & reset
          </button>
        </div>
      </div>
    </div>
  );
}
