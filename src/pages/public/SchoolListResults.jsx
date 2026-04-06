/**
 * SchoolListResults — Full unlocked results page
 *
 * Shows the complete tiered school list with:
 * - Summary stats & health analysis
 * - Tier-grouped school cards with match scores, tags, reasons
 * - CTA to book a free advising session
 * - PDF download button
 */
import { useState, useMemo } from 'react';
import { Target, Shield, TrendingUp, Star, Zap, ChevronDown, ChevronUp, MapPin, DollarSign, Users, BarChart3, AlertTriangle, Lightbulb, Download, Calendar, RefreshCw, ExternalLink, GraduationCap, CheckCircle, Info } from 'lucide-react';
import { BUCKETS } from '../../lib/schoolRecommendation';
import { generateSchoolListPDF } from '../../lib/schoolListPDF';

const TIER_CONFIG = {
  [BUCKETS.REACH]: { icon: TrendingUp, color: '#f87171', bg: 'rgba(248,113,113,0.08)', border: 'rgba(248,113,113,0.2)', label: 'Reach Schools', desc: 'Schools where your stats are below their average. High upside if your application stands out.' },
  [BUCKETS.TARGET]: { icon: Target, color: '#C9A84C', bg: 'rgba(201,168,76,0.08)', border: 'rgba(201,168,76,0.2)', label: 'Target Schools', desc: 'Your stats align with their averages. Strongest match tier — this should be the core of your list.' },
  [BUCKETS.SAFER]: { icon: Shield, color: '#4ade80', bg: 'rgba(74,222,128,0.08)', border: 'rgba(74,222,128,0.2)', label: 'Safety Schools', desc: 'Your stats exceed their averages. Solid options to protect against a tough cycle.' },
  [BUCKETS.MISSION_FIT]: { icon: Star, color: '#c0a8e0', bg: 'rgba(147,51,234,0.08)', border: 'rgba(147,51,234,0.2)', label: 'Mission Fit', desc: 'Schools that align with your values and mission preferences — an underrated strategic advantage.' },
  [BUCKETS.WILDCARD]: { icon: Zap, color: '#93bbff', bg: 'rgba(37,99,235,0.08)', border: 'rgba(37,99,235,0.2)', label: 'Strategic Wildcards', desc: 'High-value adds that round out your list with unique strategic benefits.' },
};

const TIER_ORDER = [BUCKETS.TARGET, BUCKETS.REACH, BUCKETS.SAFER, BUCKETS.MISSION_FIT, BUCKETS.WILDCARD];

function MatchScoreBadge({ score }) {
  // Convert composite (lower is better) to a 0-100 match score (higher is better)
  const match = Math.max(0, Math.min(100, Math.round(100 - score)));
  let tone = 'neutral';
  if (match >= 75) tone = 'great';
  else if (match >= 55) tone = 'good';
  else if (match >= 35) tone = 'fair';
  else tone = 'low';

  return (
    <div className={`slb-match slb-match--${tone}`}>
      <span className="slb-match__value">{match}</span>
      <span className="slb-match__label">Match</span>
    </div>
  );
}

function SchoolCard({ rec, rank }) {
  const [expanded, setExpanded] = useState(false);
  const { school, scores, bucket, tags, reasons } = rec;
  const config = TIER_CONFIG[bucket];
  const Icon = config?.icon || Target;

  const isHomeState = rec.school.state === rec.scores?.breakdown ? false : false; // We don't have student state here

  return (
    <div className="slb-school" style={{ borderLeftColor: config?.color }}>
      <div className="slb-school__header" onClick={() => setExpanded(!expanded)}>
        <div className="slb-school__rank">#{rank}</div>
        <div className="slb-school__info">
          <h3 className="slb-school__name">{school.name}</h3>
          <div className="slb-school__meta">
            <span><MapPin size={12} /> {school.city}, {school.state}</span>
            <span>{school.isPrivate ? 'Private' : 'Public'}</span>
            <span>Class of {school.classSize}</span>
          </div>
          <div className="slb-school__tags">
            {tags.slice(0, 4).map(t => (
              <span key={t} className="slb-tag" style={{ borderColor: config?.border, color: config?.color }}>{t}</span>
            ))}
          </div>
        </div>
        <div className="slb-school__right">
          <MatchScoreBadge score={scores.composite} />
          <button className="slb-school__expand">
            {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="slb-school__detail animate-in">
          {/* Stats Grid */}
          <div className="slb-school__stats">
            <div className="slb-school__stat">
              <span className="slb-school__stat-label">Avg DAT</span>
              <span className="slb-school__stat-value">{school.avgDat}</span>
            </div>
            <div className="slb-school__stat">
              <span className="slb-school__stat-label">Avg GPA</span>
              <span className="slb-school__stat-value">{school.avgGpa}</span>
            </div>
            <div className="slb-school__stat">
              <span className="slb-school__stat-label">Accept Rate</span>
              <span className="slb-school__stat-value">{school.acceptRate}%</span>
            </div>
            <div className="slb-school__stat">
              <span className="slb-school__stat-label">OOS Tuition</span>
              <span className="slb-school__stat-value">${(school.oosAnnual / 1000).toFixed(0)}k/yr</span>
            </div>
            <div className="slb-school__stat">
              <span className="slb-school__stat-label">In-State %</span>
              <span className="slb-school__stat-value">{school.instatePct}%</span>
            </div>
            <div className="slb-school__stat">
              <span className="slb-school__stat-label">OOS Friendly</span>
              <span className="slb-school__stat-value">{school.oosFriendly ? 'Yes' : 'No'}</span>
            </div>
          </div>

          {/* Score Breakdown */}
          <div className="slb-school__breakdown">
            <h4>Score Breakdown</h4>
            <div className="slb-school__bars">
              {Object.entries(scores.breakdown).map(([key, val]) => (
                <div key={key} className="slb-school__bar-row">
                  <span className="slb-school__bar-label">{key.charAt(0).toUpperCase() + key.slice(1)}</span>
                  <div className="slb-school__bar-track">
                    <div
                      className="slb-school__bar-fill"
                      style={{ width: `${100 - val}%`, background: config?.color }}
                    />
                  </div>
                  <span className="slb-school__bar-val">{100 - val}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Reasons */}
          {reasons.length > 0 && (
            <div className="slb-school__reasons">
              <h4>Why This School</h4>
              <ul>
                {reasons.map((r, i) => <li key={i}>{r}</li>)}
              </ul>
            </div>
          )}

          {/* Strategy Note */}
          {school.strategyNote && (
            <div className="slb-school__strategy">
              <Info size={14} /> <strong>Coach's Note:</strong> {school.strategyNote}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function SchoolListResults({ results, formData, leadData, onRestart }) {
  const { recommendations, health } = results;
  const [downloading, setDownloading] = useState(false);

  // Group by tier in display order
  const grouped = useMemo(() => {
    const groups = {};
    TIER_ORDER.forEach(tier => {
      const schools = recommendations.filter(r => r.bucket === tier);
      if (schools.length > 0) groups[tier] = schools;
    });
    return groups;
  }, [recommendations]);

  // Overall rank counter
  let globalRank = 0;

  const handleDownloadPDF = async () => {
    setDownloading(true);
    try {
      await generateSchoolListPDF(results, formData, leadData);
    } catch (err) {
      console.error('[SLB] PDF generation failed:', err);
    }
    setDownloading(false);
  };

  return (
    <div className="slb-results">
      {/* Hero */}
      <div className="slb-results__hero">
        <div className="slb-results__hero-badge">
          <CheckCircle size={14} /> YOUR PERSONALIZED SCHOOL LIST
        </div>
        <h1 className="slb-results__title">
          {leadData?.firstName ? `${leadData.firstName}'s` : 'Your'} Dental School List
        </h1>
        <p className="slb-results__subtitle">
          {recommendations.length} schools across {Object.keys(grouped).length} strategic tiers, built from your
          DAT {formData.datAA}, GPA {formData.cumulativeGPA}, and {formData.residencyState} residency.
        </p>

        <div className="slb-results__actions">
          <button className="slb-cta slb-cta--secondary" onClick={handleDownloadPDF} disabled={downloading}>
            <Download size={16} /> {downloading ? 'Generating...' : 'Download PDF Report'}
          </button>
          <button className="slb-cta" onClick={() => window.open('https://acethedat.com/advising', '_blank')}>
            <Calendar size={16} /> Book Free Advising Call
          </button>
        </div>
      </div>

      {/* Health Analysis */}
      {(health.warnings.length > 0 || health.tips.length > 0) && (
        <div className="slb-results__health">
          <h2 className="slb-results__section-title">
            <BarChart3 size={20} /> List Health Analysis
          </h2>
          {health.warnings.map((w, i) => (
            <div key={`w${i}`} className="slb-health slb-health--warning">
              <AlertTriangle size={16} /> {w}
            </div>
          ))}
          {health.tips.map((t, i) => (
            <div key={`t${i}`} className="slb-health slb-health--tip">
              <Lightbulb size={16} /> {t}
            </div>
          ))}
        </div>
      )}

      {/* Summary Bar */}
      <div className="slb-results__summary">
        {TIER_ORDER.map(tier => {
          const config = TIER_CONFIG[tier];
          const count = grouped[tier]?.length || 0;
          if (count === 0) return null;
          const Icon = config.icon;
          return (
            <div key={tier} className="slb-results__summary-item" style={{ borderColor: config.border }}>
              <Icon size={16} style={{ color: config.color }} />
              <span style={{ color: config.color }}>{count}</span>
              <span>{config.label}</span>
            </div>
          );
        })}
      </div>

      {/* Tiered School Lists */}
      {TIER_ORDER.map(tier => {
        const schools = grouped[tier];
        if (!schools || schools.length === 0) return null;
        const config = TIER_CONFIG[tier];
        const Icon = config.icon;

        return (
          <div key={tier} className="slb-tier">
            <div className="slb-tier__header" style={{ borderLeftColor: config.color }}>
              <Icon size={22} style={{ color: config.color }} />
              <div>
                <h2 className="slb-tier__title" style={{ color: config.color }}>{config.label}</h2>
                <p className="slb-tier__desc">{config.desc}</p>
              </div>
              <span className="slb-tier__count" style={{ background: config.bg, color: config.color, border: `1px solid ${config.border}` }}>
                {schools.length}
              </span>
            </div>
            <div className="slb-tier__list">
              {schools.map(rec => {
                globalRank++;
                return <SchoolCard key={rec.school.slug} rec={rec} rank={globalRank} />;
              })}
            </div>
          </div>
        );
      })}

      {/* Bottom CTA */}
      <div className="slb-results__bottom-cta">
        <div className="slb-results__bottom-cta-inner">
          <GraduationCap size={28} />
          <h2>Want Expert Guidance on Your School List?</h2>
          <p>
            Our advisors have helped hundreds of students build winning school lists and get accepted.
            Book a free 15-minute strategy call to discuss your list.
          </p>
          <div className="slb-results__bottom-actions">
            <button className="slb-cta" onClick={() => window.open('https://acethedat.com/advising', '_blank')}>
              <Calendar size={16} /> Book Free Strategy Call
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
