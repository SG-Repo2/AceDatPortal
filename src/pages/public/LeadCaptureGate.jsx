/**
 * LeadCaptureGate — Email wall before full results
 *
 * Shows a teaser of results (tier distribution, top 3 blurred schools)
 * and requires email + name to unlock the full list.
 * Stores lead data for coach follow-up.
 */
import { useState } from 'react';
import { Lock, Mail, User, ArrowRight, ChevronLeft, Shield, Target, Star, Zap, TrendingUp, Eye } from 'lucide-react';
import { BUCKETS } from '../../lib/schoolRecommendation';

export function LeadCaptureGate({ results, onCapture, onBack }) {
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const { recommendations, health } = results;
  const tierCounts = {};
  recommendations.forEach(r => { tierCounts[r.bucket] = (tierCounts[r.bucket] || 0) + 1; });

  const TIER_ICONS = {
    [BUCKETS.REACH]: TrendingUp,
    [BUCKETS.TARGET]: Target,
    [BUCKETS.SAFER]: Shield,
    [BUCKETS.MISSION_FIT]: Star,
    [BUCKETS.WILDCARD]: Zap,
  };

  const TIER_COLORS = {
    [BUCKETS.REACH]: '#f87171',
    [BUCKETS.TARGET]: '#C9A84C',
    [BUCKETS.SAFER]: '#4ade80',
    [BUCKETS.MISSION_FIT]: '#c0a8e0',
    [BUCKETS.WILDCARD]: '#93bbff',
  };

  const validate = () => {
    const errs = {};
    if (!firstName.trim()) errs.firstName = 'Required';
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errs.email = 'Enter a valid email';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);

    const leadPayload = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim().toLowerCase(),
      datAA: results.studentProfile?.datAA,
      gpa: results.studentProfile?.cumulativeGpa,
      state: results.studentProfile?.residencyState,
      schoolCount: recommendations.length,
      capturedAt: new Date().toISOString(),
      source: 'school-list-builder',
    };

    // Save to Airtable via proxy (path-based: /api/airtable/{table})
    try {
      const resp = await fetch(`/api/airtable/${encodeURIComponent('SLB Leads')}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          records: [{
            fields: {
              'First Name': leadPayload.firstName,
              'Last Name': leadPayload.lastName,
              'Email': leadPayload.email,
              'DAT AA': leadPayload.datAA,
              'GPA': leadPayload.gpa,
              'State': leadPayload.state,
              'Schools Generated': leadPayload.schoolCount,
              'Source': 'School List Builder',
              'Captured At': leadPayload.capturedAt,
            }
          }],
          typecast: true,
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        leadPayload._airtableId = data?.records?.[0]?.id;
      }
    } catch (err) {
      console.warn('[SLB] Airtable lead save failed, continuing:', err);
    }

    onCapture(leadPayload);
    setSubmitting(false);
  };

  // Blurred preview of top 3 schools
  const previewSchools = recommendations.slice(0, 3);

  return (
    <div className="slb-gate">
      <div className="slb-gate__left">
        <div className="slb-gate__teaser-badge">
          <Eye size={14} /> PREVIEW
        </div>
        <h2 className="slb-gate__title">
          Your List is Ready
        </h2>
        <p className="slb-gate__subtitle">
          We found <strong>{recommendations.length} schools</strong> across {Object.keys(tierCounts).length} tiers
          personalized to your profile.
        </p>

        {/* Tier distribution preview */}
        <div className="slb-gate__tiers">
          {Object.entries(tierCounts).map(([tier, count]) => {
            const Icon = TIER_ICONS[tier] || Target;
            return (
              <div key={tier} className="slb-gate__tier" style={{ borderColor: TIER_COLORS[tier] }}>
                <Icon size={16} style={{ color: TIER_COLORS[tier] }} />
                <span className="slb-gate__tier-name">{tier}</span>
                <span className="slb-gate__tier-count" style={{ color: TIER_COLORS[tier] }}>{count}</span>
              </div>
            );
          })}
        </div>

        {/* Blurred school preview */}
        <div className="slb-gate__preview">
          {previewSchools.map((rec, i) => (
            <div key={i} className="slb-gate__preview-card">
              <div className="slb-gate__preview-rank">#{i + 1}</div>
              <div className="slb-gate__preview-info">
                <div className="slb-gate__preview-name">{rec.school.name}</div>
                <div className="slb-gate__preview-tags">
                  {rec.tags.slice(0, 2).map(t => (
                    <span key={t} className="slb-gate__preview-tag">{t}</span>
                  ))}
                </div>
              </div>
              <div className="slb-gate__preview-blur" />
            </div>
          ))}
          <div className="slb-gate__preview-more">
            <Lock size={14} /> +{recommendations.length - 3} more schools locked
          </div>
        </div>

        {health.warnings.length > 0 && (
          <div className="slb-gate__health-hint">
            We also generated {health.warnings.length} strategic warning{health.warnings.length > 1 ? 's' : ''} and {health.tips.length} tip{health.tips.length !== 1 ? 's' : ''} for your list.
          </div>
        )}
      </div>

      <div className="slb-gate__right">
        <div className="slb-gate__form-card">
          <div className="slb-gate__form-header">
            <Lock size={20} />
            <h3>Unlock Your Full School List</h3>
          </div>
          <p className="slb-gate__form-desc">
            Enter your name and email to see your complete personalized list with match scores,
            strategic advice, and a downloadable PDF report.
          </p>

          <form onSubmit={handleSubmit} className="slb-gate__form">
            <div className="slb-gate__form-row">
              <div className="slb-field">
                <label className="slb-label"><User size={14} /> First Name <span className="slb-required">*</span></label>
                <input
                  className={`slb-input ${errors.firstName ? 'slb-input--error' : ''}`}
                  placeholder="First name"
                  value={firstName}
                  onChange={e => { setFirstName(e.target.value); if (errors.firstName) setErrors(p => { const n = {...p}; delete n.firstName; return n; }); }}
                />
                {errors.firstName && <span className="slb-error">{errors.firstName}</span>}
              </div>
              <div className="slb-field">
                <label className="slb-label"><User size={14} /> Last Name</label>
                <input
                  className="slb-input"
                  placeholder="Last name (optional)"
                  value={lastName}
                  onChange={e => setLastName(e.target.value)}
                />
              </div>
            </div>
            <div className="slb-field">
              <label className="slb-label"><Mail size={14} /> Email <span className="slb-required">*</span></label>
              <input
                type="email"
                className={`slb-input ${errors.email ? 'slb-input--error' : ''}`}
                placeholder="you@email.com"
                value={email}
                onChange={e => { setEmail(e.target.value); if (errors.email) setErrors(p => { const n = {...p}; delete n.email; return n; }); }}
              />
              {errors.email && <span className="slb-error">{errors.email}</span>}
            </div>

            <button type="submit" className="slb-cta slb-cta--full" disabled={submitting}>
              {submitting ? 'Unlocking...' : 'Unlock My School List'} <ArrowRight size={18} />
            </button>
          </form>

          <div className="slb-gate__privacy">
            <Shield size={12} /> We'll never spam you. Your data stays private.
          </div>
        </div>

        <button className="slb-gate__back" onClick={onBack}>
          <ChevronLeft size={16} /> Edit my preferences
        </button>
      </div>
    </div>
  );
}
