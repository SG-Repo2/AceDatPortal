/**
 * SchoolListResults — V2 Horizontal Comparison Table
 *
 * Blueprint spec:
 * - Student profile summary bar (fixed)
 * - List health summary
 * - Mission Fit FIRST, then Target, Reach, Safety, Wildcard
 * - Horizontal comparison table with color-coded stats
 * - Conversion CTAs: Save list, book strategy call, start tracker
 */
import { useState, useMemo } from 'react';
import {
  Target, Shield, TrendingUp, Star, Zap, MapPin, BarChart3,
  AlertTriangle, Lightbulb, Download, Calendar, RefreshCw,
  GraduationCap, CheckCircle, Info, ChevronDown, ChevronUp, ExternalLink,
} from 'lucide-react';
import { BUCKETS } from '../../lib/schoolRecommendation';
import { generateSchoolListPDF } from '../../lib/schoolListPDF';

const TIER_CONFIG = {
  [BUCKETS.MISSION_FIT]: { icon: Star, color: '#c0a8e0', bg: 'rgba(147,51,234,0.08)', border: 'rgba(147,51,234,0.25)', label: 'Mission Fit', desc: 'Schools aligned with your values — a strategic advantage most applicants overlook.' },
  [BUCKETS.TARGET]: { icon: Target, color: '#C9A84C', bg: 'rgba(201,168,76,0.08)', border: 'rgba(201,168,76,0.25)', label: 'Target', desc: 'Your stats align with their averages. The core of your list.' },
  [BUCKETS.REACH]: { icon: TrendingUp, color: '#f87171', bg: 'rgba(248,113,113,0.08)', border: 'rgba(248,113,113,0.25)', label: 'Reach', desc: 'Your stats are below their average. High upside if your application stands out.' },
  [BUCKETS.SAFER]: { icon: Shield, color: '#4ade80', bg: 'rgba(74,222,128,0.08)', border: 'rgba(74,222,128,0.25)', label: 'Safety', desc: 'Your stats exceed their averages. Insurance against a tough cycle.' },
  [BUCKETS.WILDCARD]: { icon: Zap, color: '#93bbff', bg: 'rgba(37,99,235,0.08)', border: 'rgba(37,99,235,0.25)', label: 'Strategic Wildcard', desc: 'Unique strategic value that defies pure stat comparisons.' },
};

// Blueprint: Mission Fit FIRST
const TIER_ORDER = [BUCKETS.MISSION_FIT, BUCKETS.TARGET, BUCKETS.REACH, BUCKETS.SAFER, BUCKETS.WILDCARD];

function StatCompare({ yours, theirs, unit = '', higher = 'better' }) {
  const y = parseFloat(yours);
  const t = parseFloat(theirs);
  if (isNaN(y) || isNaN(t)) return <span style={{ color: 'var(--text-lo)' }}>—</span>;

  let color = 'var(--gold)'; // at average
  if (higher === 'better') {
    if (y > t + 0.5) color = '#4ade80';  // green — above
    else if (y < t - 0.5) color = '#f87171'; // red — below
  } else {
    if (y < t - 0.5) color = '#4ade80';
    else if (y > t + 0.5) color = '#f87171';
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1.2 }}>
      <span style={{ fontWeight: 600, color, fontSize: '0.85rem' }}>{yours}{unit}</span>
      <span style={{ fontSize: '0.65rem', color: 'var(--text-lo)' }}>vs {theirs}{unit}</span>
    </div>
  );
}

function TierBadge({ bucket }) {
  const config = TIER_CONFIG[bucket];
  if (!config) return null;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      padding: '2px 8px', borderRadius: 100, fontSize: '0.68rem', fontWeight: 600,
      background: config.bg, color: config.color, border: `1px solid ${config.border}`,
      whiteSpace: 'nowrap',
    }}>
      {config.label}
    </span>
  );
}

function MatchBar({ score }) {
  const match = Math.max(0, Math.min(100, Math.round(100 - score)));
  let color = '#f87171';
  if (match >= 75) color = '#4ade80';
  else if (match >= 55) color = '#C9A84C';
  else if (match >= 35) color = '#eab308';

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 70 }}>
      <div style={{ flex: 1, height: 6, borderRadius: 3, background: 'rgba(255,255,255,0.06)' }}>
        <div style={{ width: `${match}%`, height: '100%', borderRadius: 3, background: color, transition: 'width 0.3s ease' }} />
      </div>
      <span style={{ fontSize: '0.75rem', fontWeight: 600, color, minWidth: 24, textAlign: 'right' }}>{match}</span>
    </div>
  );
}

export function SchoolListResults({ results, formData, leadData, onRestart }) {
  const { recommendations, health } = results;
  const [downloading, setDownloading] = useState(false);
  const [expandedRow, setExpandedRow] = useState(null);

  // Group by tier in blueprint order (Mission Fit first)
  const grouped = useMemo(() => {
    const groups = {};
    TIER_ORDER.forEach(tier => {
      const schools = recommendations.filter(r => r.bucket === tier);
      if (schools.length > 0) groups[tier] = schools;
    });
    return groups;
  }, [recommendations]);

  const tierCounts = useMemo(() => {
    const counts = {};
    TIER_ORDER.forEach(t => { counts[t] = grouped[t]?.length || 0; });
    return counts;
  }, [grouped]);

  const handleDownloadPDF = async () => {
    setDownloading(true);
    try { await generateSchoolListPDF(results, formData, leadData); }
    catch (err) { console.error('[SLB] PDF generation failed:', err); }
    setDownloading(false);
  };

  return (
    <div className="slb-results">
      {/* ── A. Student Profile Summary Bar ── */}
      <div className="slb-results__profile-bar">
        <div className="slb-results__profile-stat">
          <span className="slb-results__profile-label">GPA</span>
          <span className="slb-results__profile-value">{formData.cumulativeGPA}</span>
        </div>
        <div className="slb-results__profile-divider" />
        <div className="slb-results__profile-stat">
          <span className="slb-results__profile-label">DAT AA</span>
          <span className="slb-results__profile-value">{formData.datAA}</span>
        </div>
        <div className="slb-results__profile-divider" />
        <div className="slb-results__profile-stat">
          <span className="slb-results__profile-label">State</span>
          <span className="slb-results__profile-value">{formData.residencyState}</span>
        </div>
        {formData.nonTraditional && (
          <>
            <div className="slb-results__profile-divider" />
            <span className="slb-results__profile-tag">Non-Trad</span>
          </>
        )}
        {formData.reapplicant && (
          <>
            <div className="slb-results__profile-divider" />
            <span className="slb-results__profile-tag">Reapplicant</span>
          </>
        )}
        {formData.budgetSensitivity !== 'none' && (
          <>
            <div className="slb-results__profile-divider" />
            <span className="slb-results__profile-tag">Budget: {formData.budgetSensitivity === 'high' ? 'Cost-Conscious' : 'Moderate'}</span>
          </>
        )}
      </div>

      {/* ── Hero ── */}
      <div className="slb-results__hero">
        <div className="slb-results__hero-badge">
          <CheckCircle size={14} /> YOUR PERSONALIZED SCHOOL LIST
        </div>
        <h1 className="slb-results__title">
          {leadData?.firstName ? `${leadData.firstName}'s` : 'Your'} Dental School List
        </h1>
        <p className="slb-results__subtitle">
          {recommendations.length} schools recommended: {TIER_ORDER.filter(t => tierCounts[t] > 0).map(t => `${tierCounts[t]} ${TIER_CONFIG[t].label}`).join(', ')}.
        </p>
      </div>

      {/* ── B. List Health Summary ── */}
      {(health.warnings.length > 0 || health.tips.length > 0) && (
        <div className="slb-results__health">
          {health.warnings.map((w, i) => (
            <div key={`w${i}`} className="slb-health slb-health--warning">
              <AlertTriangle size={14} /> {w}
            </div>
          ))}
          {health.tips.map((t, i) => (
            <div key={`t${i}`} className="slb-health slb-health--tip">
              <Lightbulb size={14} /> {t}
            </div>
          ))}
        </div>
      )}

      {/* ── Tier Summary Pills ── */}
      <div className="slb-results__summary">
        {TIER_ORDER.map(tier => {
          const config = TIER_CONFIG[tier];
          const count = tierCounts[tier];
          if (count === 0) return null;
          const Icon = config.icon;
          return (
            <div key={tier} className="slb-results__summary-item" style={{ borderColor: config.border }}>
              <Icon size={16} style={{ color: config.color }} />
              <span style={{ color: config.color, fontWeight: 600 }}>{count}</span>
              <span>{config.label}</span>
            </div>
          );
        })}
      </div>

      {/* ── C + D. Tier Sections with Horizontal Comparison Tables ── */}
      {TIER_ORDER.map(tier => {
        const schools = grouped[tier];
        if (!schools || schools.length === 0) return null;
        const config = TIER_CONFIG[tier];
        const Icon = config.icon;

        return (
          <div key={tier} className="slb-tier">
            <div className="slb-tier__header" style={{ borderLeftColor: config.color }}>
              <Icon size={20} style={{ color: config.color }} />
              <div style={{ flex: 1 }}>
                <h2 className="slb-tier__title" style={{ color: config.color }}>{config.label}</h2>
                <p className="slb-tier__desc">{config.desc}</p>
              </div>
              <span className="slb-tier__count" style={{ background: config.bg, color: config.color, border: `1px solid ${config.border}` }}>
                {schools.length}
              </span>
            </div>

            {/* Horizontal Comparison Table */}
            <div className="slb-table-wrap">
              <table className="slb-compare-table">
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left', minWidth: 200 }}>School</th>
                    <th style={{ textAlign: 'center' }}>Your DAT<br />vs Avg</th>
                    <th style={{ textAlign: 'center' }}>Your GPA<br />vs Avg</th>
                    <th style={{ textAlign: 'center' }}>OOS<br />Accept</th>
                    <th style={{ textAlign: 'center' }}>Class<br />Size</th>
                    <th style={{ textAlign: 'center' }}>Fit Score</th>
                    <th style={{ width: 30 }} />
                  </tr>
                </thead>
                <tbody>
                  {schools.map(rec => {
                    const { school, scores, tags, reasons } = rec;
                    const isExpanded = expandedRow === school.slug;
                    const oosLabel = school.oosFriendly ? 'Friendly' : (school.instatePct >= 90 ? 'Limited' : 'Moderate');
                    const oosColor = school.oosFriendly ? '#4ade80' : (school.instatePct >= 90 ? '#f87171' : '#eab308');

                    return (
                      <>
                        <tr
                          key={school.slug}
                          className="slb-compare-row"
                          onClick={() => setExpandedRow(isExpanded ? null : school.slug)}
                          style={{ cursor: 'pointer' }}
                        >
                          <td>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                              <span style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-hi)' }}>
                                {school.name}
                              </span>
                              <div style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: '0.7rem', color: 'var(--text-lo)' }}>
                                <span>{school.city}, {school.state}</span>
                                <span>·</span>
                                <span>{school.isPrivate ? 'Private' : 'Public'}</span>
                                {school.missionTags?.some(t => (formData.missionPreferences || []).includes(t)) && (
                                  <span style={{ color: '#c0a8e0', fontWeight: 500 }}>★ Mission match</span>
                                )}
                                {school.nonTradFriendly && formData.nonTraditional && (
                                  <span style={{ color: '#4ade80', fontWeight: 500 }}>Non-trad friendly</span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <StatCompare yours={formData.datAA} theirs={school.avgDat} higher="better" />
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <StatCompare yours={formData.cumulativeGPA} theirs={school.avgGpa} higher="better" />
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <span style={{ fontSize: '0.78rem', fontWeight: 500, color: oosColor }}>{oosLabel}</span>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <span style={{ fontSize: '0.82rem', color: 'var(--text-mid)' }}>{school.classSize}</span>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <MatchBar score={scores.composite} />
                          </td>
                          <td>
                            {isExpanded
                              ? <ChevronUp size={14} style={{ color: 'var(--text-lo)' }} />
                              : <ChevronDown size={14} style={{ color: 'var(--text-lo)' }} />}
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr key={`${school.slug}-detail`} className="slb-compare-detail">
                            <td colSpan={7}>
                              <div className="slb-compare-detail__inner">
                                <div className="slb-compare-detail__col">
                                  <div className="slb-compare-detail__label">Why This School</div>
                                  {reasons.length > 0 ? (
                                    <ul className="slb-compare-detail__reasons">
                                      {reasons.map((r, i) => <li key={i}>{r}</li>)}
                                    </ul>
                                  ) : (
                                    <p style={{ color: 'var(--text-lo)', fontSize: '0.8rem' }}>Stats-based recommendation.</p>
                                  )}
                                  {tags.length > 0 && (
                                    <div className="slb-compare-detail__tags">
                                      {tags.map(t => (
                                        <span key={t} className="slb-tag" style={{ borderColor: config.border, color: config.color }}>{t}</span>
                                      ))}
                                    </div>
                                  )}
                                </div>
                                <div className="slb-compare-detail__col">
                                  <div className="slb-compare-detail__label">Key Stats</div>
                                  <div className="slb-compare-detail__stats">
                                    <div><span>Accept Rate</span><strong>{school.acceptRate}%</strong></div>
                                    <div><span>In-State %</span><strong>{school.instatePct}%</strong></div>
                                    <div><span>OOS Tuition</span><strong>${(school.oosAnnual / 1000).toFixed(0)}k/yr</strong></div>
                                    <div><span>Supp. Fee</span><strong>${school.suppFee || 0}</strong></div>
                                  </div>
                                  {school.strategyNote && (
                                    <div className="slb-compare-detail__coach-note">
                                      <Info size={12} /> <strong>Coach's Note:</strong> {school.strategyNote}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}

      {/* ── F. Conversion CTAs ── */}
      <div className="slb-results__bottom-cta">
        <div className="slb-results__bottom-cta-inner">
          <GraduationCap size={28} />
          <h2>Get a Personalized Strategy Review</h2>
          <p>
            Our advisors review your list in 5 minutes and send you 3 specific changes with reasoning.
            Book a free strategy call to discuss your full application plan.
          </p>
          <div className="slb-results__bottom-actions">
            <button className="slb-cta" onClick={() => window.open('https://acethedat.com/advising', '_blank')}>
              <Calendar size={16} /> Book Free Strategy Call
            </button>
            <button className="slb-cta slb-cta--secondary" onClick={handleDownloadPDF} disabled={downloading}>
              <Download size={16} /> {downloading ? 'Generating...' : 'Download PDF Report'}
            </button>
            <button className="slb-cta slb-cta--ghost" onClick={onRestart}>
              <RefreshCw size={16} /> Start Over
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
