/**
 * SchoolListBuilderPage — Public-facing free lead magnet
 *
 * Multi-step intake form that collects a prospective dental student's
 * academic profile + preferences, runs the recommendation engine,
 * and gates the full results behind an email capture.
 *
 * Flow:  Landing → Step 1 (Stats) → Step 2 (Preferences) → Results (gated)
 */
import { useState, useRef, useEffect } from 'react';
import { GraduationCap, MapPin, Heart, DollarSign, ChevronRight, ChevronLeft, Sparkles, ArrowRight, CheckCircle, School, Target, Shield, Star, Zap, AlertTriangle, Info } from 'lucide-react';
import { generateRecommendations, validateProfile, BUCKETS } from '../../lib/schoolRecommendation';
import { DENTAL_SCHOOLS } from '../../data/dentalSchoolDatabase';
import { SchoolListResults } from './SchoolListResults';
import { LeadCaptureGate } from './LeadCaptureGate';
import '../../styles/school-list-builder.css';

const US_STATES = [
  'AL','AK','AZ','AR','CA','CO','CT','DC','DE','FL','GA','HI','ID','IL','IN',
  'IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH',
  'NJ','NM','NY','NC','ND','OH','OK','OR','PA','PR','RI','SC','SD','TN','TX',
  'UT','VT','VA','WA','WV','WI','WY'
];

const REGIONS = ['Northeast', 'South', 'Midwest', 'West', 'Southwest'];

const MISSION_OPTIONS = [
  { value: 'service', label: 'Community Service', desc: 'Serving underserved populations' },
  { value: 'research', label: 'Research', desc: 'Strong research programs' },
  { value: 'rural-health', label: 'Rural Health', desc: 'Rural & underserved communities' },
  { value: 'urban-health', label: 'Urban Health', desc: 'Urban community focus' },
  { value: 'community-focused', label: 'Community-Focused', desc: 'Community-centered programs' },
  { value: 'global-health', label: 'Global Health', desc: 'International health missions' },
  { value: 'faith-affiliated', label: 'Faith-Affiliated', desc: 'Religious mission schools' },
  { value: 'holistic-review', label: 'Holistic Review', desc: 'Values-driven admissions' },
];

const STEP_META = [
  { num: 1, label: 'Your Stats', icon: GraduationCap, desc: 'Academic profile' },
  { num: 2, label: 'Preferences', icon: Heart, desc: 'What matters to you' },
  { num: 3, label: 'Your List', icon: Target, desc: 'Personalized results' },
];

export function SchoolListBuilderPage() {
  const [currentStep, setCurrentStep] = useState(0); // 0 = landing
  const [formData, setFormData] = useState({
    cumulativeGPA: '',
    scienceGPA: '',
    datAA: '',
    datTS: '',
    datPAT: '',
    residencyState: '',
    nonTraditional: false,
    reapplicant: false,
    budgetSensitivity: 'none',
    geographicPreferences: [],
    missionPreferences: [],
    publicPrivatePreference: 'no-preference',
  });
  const [errors, setErrors] = useState({});
  const [results, setResults] = useState(null);
  const [leadCaptured, setLeadCaptured] = useState(false);
  const [leadData, setLeadData] = useState(null);
  const containerRef = useRef(null);

  // Force dark theme for this public page (override any light theme from portal)
  useEffect(() => {
    const html = document.documentElement;
    const prevTheme = html.getAttribute('data-theme');
    html.setAttribute('data-theme', 'dark');
    document.body.style.background = '#050c07';
    return () => {
      // Restore previous theme on unmount
      if (prevTheme) html.setAttribute('data-theme', prevTheme);
      document.body.style.background = '';
    };
  }, []);

  // Scroll to top on step change
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentStep]);

  const updateField = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => { const n = { ...prev }; delete n[field]; return n; });
  };

  const toggleArrayField = (field, value) => {
    setFormData(prev => {
      const arr = prev[field] || [];
      return { ...prev, [field]: arr.includes(value) ? arr.filter(v => v !== value) : [...arr, value] };
    });
  };

  const validateStep1 = () => {
    const errs = {};
    const gpa = parseFloat(formData.cumulativeGPA);
    const dat = parseInt(formData.datAA);
    if (!formData.cumulativeGPA || isNaN(gpa) || gpa < 1 || gpa > 4.0) errs.cumulativeGPA = 'Enter a GPA between 1.0 and 4.0';
    if (!formData.datAA || isNaN(dat) || dat < 1 || dat > 30) errs.datAA = 'Enter a DAT AA score between 1 and 30';
    if (!formData.residencyState) errs.residencyState = 'Select your state of residency';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNext = () => {
    if (currentStep === 1 && !validateStep1()) return;
    if (currentStep === 2) {
      generateResults();
    }
    setCurrentStep(prev => prev + 1);
  };

  const handleBack = () => setCurrentStep(prev => Math.max(0, prev - 1));

  const generateResults = () => {
    const profile = {
      cumulativeGpa: parseFloat(formData.cumulativeGPA) || 0,
      scienceGpa: parseFloat(formData.scienceGPA) || parseFloat(formData.cumulativeGPA) || 0,
      datAA: parseInt(formData.datAA) || 0,
      datTS: parseInt(formData.datTS) || parseInt(formData.datAA) || 0,
      datPAT: parseInt(formData.datPAT) || 0,
      residencyState: formData.residencyState,
      isNonTraditional: formData.nonTraditional,
      isReapplicant: formData.reapplicant,
      budgetSensitivity: formData.budgetSensitivity,
      geographicPrefs: formData.geographicPreferences,
      missionPrefs: formData.missionPreferences,
    };
    const recs = generateRecommendations(profile, { maxSchools: 20 });
    setResults(recs);
  };

  const handleLeadCapture = (data) => {
    setLeadData(data);
    setLeadCaptured(true);
  };

  // ── LANDING PAGE ──
  if (currentStep === 0) {
    return (
      <div className="slb" ref={containerRef}>
        <div className="slb-landing">
          <div className="slb-landing__badge">
            <Sparkles size={14} /> FREE TOOL
          </div>
          <h1 className="slb-landing__title">
            Build Your Dental School List
            <span className="slb-landing__title-accent"> in 5 Minutes</span>
          </h1>
          <p className="slb-landing__subtitle">
            Get a personalized, data-driven school list based on your DAT score, GPA, state of
            residency, and preferences. Our engine analyzes 69 U.S. dental schools and categorizes
            them into Reach, Target, and Safety tiers — just like a $500 advising session.
          </p>
          <div className="slb-landing__stats">
            <div className="slb-landing__stat">
              <span className="slb-landing__stat-value">69</span>
              <span className="slb-landing__stat-label">Schools Analyzed</span>
            </div>
            <div className="slb-landing__stat">
              <span className="slb-landing__stat-value">5</span>
              <span className="slb-landing__stat-label">Smart Tiers</span>
            </div>
            <div className="slb-landing__stat">
              <span className="slb-landing__stat-value">15+</span>
              <span className="slb-landing__stat-label">Data Points Per School</span>
            </div>
          </div>

          <button className="slb-cta" onClick={() => setCurrentStep(1)}>
            Build My School List <ArrowRight size={18} />
          </button>

          <div className="slb-landing__trust">
            <div className="slb-landing__trust-item">
              <CheckCircle size={14} /> No account required
            </div>
            <div className="slb-landing__trust-item">
              <CheckCircle size={14} /> Results in under 5 min
            </div>
            <div className="slb-landing__trust-item">
              <CheckCircle size={14} /> Built by real DAT coaches
            </div>
          </div>

          <div className="slb-landing__how">
            <h2 className="slb-landing__how-title">How It Works</h2>
            <div className="slb-landing__steps">
              <div className="slb-landing__step-card">
                <div className="slb-landing__step-num">1</div>
                <h3>Enter Your Stats</h3>
                <p>Your DAT score, GPA, and state of residency — the foundation of your list.</p>
              </div>
              <div className="slb-landing__step-card">
                <div className="slb-landing__step-num">2</div>
                <h3>Set Preferences</h3>
                <p>Budget, location, mission fit — we personalize your list to what matters to you.</p>
              </div>
              <div className="slb-landing__step-card">
                <div className="slb-landing__step-num">3</div>
                <h3>Get Your List</h3>
                <p>Receive a tiered list of schools with match scores, reasons, and strategic advice.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── RESULTS (Step 3) ──
  if (currentStep === 3 && results) {
    if (!leadCaptured) {
      return (
        <div className="slb" ref={containerRef}>
          <LeadCaptureGate
            results={results}
            onCapture={handleLeadCapture}
            onBack={() => setCurrentStep(2)}
          />
        </div>
      );
    }
    return (
      <div className="slb" ref={containerRef}>
        <SchoolListResults
          results={results}
          formData={formData}
          leadData={leadData}
          onRestart={() => { setCurrentStep(0); setResults(null); setLeadCaptured(false); setLeadData(null); }}
        />
      </div>
    );
  }

  // ── FORM STEPS (1 & 2) ──
  return (
    <div className="slb" ref={containerRef}>
      <div className="slb-form">
        {/* Progress Bar */}
        <div className="slb-progress">
          {STEP_META.map((s, i) => (
            <div key={s.num} className={`slb-progress__step ${currentStep >= s.num ? 'slb-progress__step--active' : ''} ${currentStep > s.num ? 'slb-progress__step--done' : ''}`}>
              <div className="slb-progress__dot">
                {currentStep > s.num ? <CheckCircle size={16} /> : <s.icon size={16} />}
              </div>
              <span className="slb-progress__label">{s.label}</span>
            </div>
          ))}
          <div className="slb-progress__bar">
            <div className="slb-progress__fill" style={{ width: `${((currentStep - 1) / 2) * 100}%` }} />
          </div>
        </div>

        {/* Step 1: Academic Stats */}
        {currentStep === 1 && (
          <div className="slb-step animate-in">
            <div className="slb-step__header">
              <GraduationCap size={24} className="slb-step__icon" />
              <div>
                <h2 className="slb-step__title">Your Academic Profile</h2>
                <p className="slb-step__desc">These numbers drive your tier placement at each school.</p>
              </div>
            </div>

            <div className="slb-field-group">
              <div className="slb-field-row">
                <div className="slb-field">
                  <label className="slb-label">
                    DAT Academic Average (AA) <span className="slb-required">*</span>
                  </label>
                  <input
                    type="number" min="1" max="30" step="1"
                    className={`slb-input ${errors.datAA ? 'slb-input--error' : ''}`}
                    placeholder="e.g. 21"
                    value={formData.datAA}
                    onChange={e => updateField('datAA', e.target.value)}
                  />
                  {errors.datAA && <span className="slb-error">{errors.datAA}</span>}
                  <span className="slb-hint">National average: ~19. Competitive: 20+</span>
                </div>
                <div className="slb-field">
                  <label className="slb-label">DAT Total Science (TS)</label>
                  <input
                    type="number" min="1" max="30" step="1"
                    className="slb-input"
                    placeholder="Optional"
                    value={formData.datTS}
                    onChange={e => updateField('datTS', e.target.value)}
                  />
                </div>
                <div className="slb-field">
                  <label className="slb-label">DAT PAT</label>
                  <input
                    type="number" min="1" max="30" step="1"
                    className="slb-input"
                    placeholder="Optional"
                    value={formData.datPAT}
                    onChange={e => updateField('datPAT', e.target.value)}
                  />
                </div>
              </div>

              <div className="slb-field-row">
                <div className="slb-field">
                  <label className="slb-label">
                    Cumulative GPA <span className="slb-required">*</span>
                  </label>
                  <input
                    type="number" min="1.0" max="4.0" step="0.01"
                    className={`slb-input ${errors.cumulativeGPA ? 'slb-input--error' : ''}`}
                    placeholder="e.g. 3.65"
                    value={formData.cumulativeGPA}
                    onChange={e => updateField('cumulativeGPA', e.target.value)}
                  />
                  {errors.cumulativeGPA && <span className="slb-error">{errors.cumulativeGPA}</span>}
                </div>
                <div className="slb-field">
                  <label className="slb-label">Science GPA</label>
                  <input
                    type="number" min="1.0" max="4.0" step="0.01"
                    className="slb-input"
                    placeholder="Optional"
                    value={formData.scienceGPA}
                    onChange={e => updateField('scienceGPA', e.target.value)}
                  />
                </div>
              </div>

              <div className="slb-field-row">
                <div className="slb-field slb-field--wide">
                  <label className="slb-label">
                    State of Residency <span className="slb-required">*</span>
                  </label>
                  <select
                    className={`slb-select ${errors.residencyState ? 'slb-input--error' : ''}`}
                    value={formData.residencyState}
                    onChange={e => updateField('residencyState', e.target.value)}
                  >
                    <option value="">Select your state...</option>
                    {US_STATES.map(st => <option key={st} value={st}>{st}</option>)}
                  </select>
                  {errors.residencyState && <span className="slb-error">{errors.residencyState}</span>}
                  <span className="slb-hint">In-state status significantly affects tuition and admissions odds.</span>
                </div>
              </div>

              <div className="slb-field-row">
                <label className="slb-checkbox">
                  <input type="checkbox" checked={formData.nonTraditional} onChange={e => updateField('nonTraditional', e.target.checked)} />
                  <span>I'm a non-traditional applicant</span>
                </label>
                <label className="slb-checkbox">
                  <input type="checkbox" checked={formData.reapplicant} onChange={e => updateField('reapplicant', e.target.checked)} />
                  <span>I'm a reapplicant</span>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Preferences */}
        {currentStep === 2 && (
          <div className="slb-step animate-in">
            <div className="slb-step__header">
              <Heart size={24} className="slb-step__icon" />
              <div>
                <h2 className="slb-step__title">Your Preferences</h2>
                <p className="slb-step__desc">Help us fine-tune your list beyond the numbers.</p>
              </div>
            </div>

            <div className="slb-field-group">
              {/* Budget */}
              <div className="slb-field">
                <label className="slb-label">
                  <DollarSign size={16} /> Budget Sensitivity
                </label>
                <div className="slb-radio-group">
                  {[
                    { value: 'none', label: 'No preference', desc: 'Cost is not a major factor' },
                    { value: 'moderate', label: 'Moderate', desc: 'I prefer affordable but flexible' },
                    { value: 'high', label: 'Very budget-conscious', desc: 'I strongly prefer low-cost options' },
                  ].map(opt => (
                    <label key={opt.value} className={`slb-radio-card ${formData.budgetSensitivity === opt.value ? 'slb-radio-card--selected' : ''}`}>
                      <input type="radio" name="budget" value={opt.value} checked={formData.budgetSensitivity === opt.value} onChange={() => updateField('budgetSensitivity', opt.value)} />
                      <div>
                        <div className="slb-radio-card__label">{opt.label}</div>
                        <div className="slb-radio-card__desc">{opt.desc}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Geographic */}
              <div className="slb-field">
                <label className="slb-label">
                  <MapPin size={16} /> Preferred Regions <span className="slb-optional">(select all that apply)</span>
                </label>
                <div className="slb-chip-group">
                  {REGIONS.map(r => (
                    <button
                      key={r}
                      type="button"
                      className={`slb-chip ${formData.geographicPreferences.includes(r) ? 'slb-chip--active' : ''}`}
                      onClick={() => toggleArrayField('geographicPreferences', r)}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              {/* Public vs Private */}
              <div className="slb-field">
                <label className="slb-label">
                  <School size={16} /> School Type Preference
                </label>
                <div className="slb-radio-group slb-radio-group--inline">
                  {[
                    { value: 'no-preference', label: 'No preference' },
                    { value: 'public', label: 'Prefer public' },
                    { value: 'private', label: 'Prefer private' },
                  ].map(opt => (
                    <label key={opt.value} className={`slb-radio-pill ${formData.publicPrivatePreference === opt.value ? 'slb-radio-pill--selected' : ''}`}>
                      <input type="radio" name="pubpriv" value={opt.value} checked={formData.publicPrivatePreference === opt.value} onChange={() => updateField('publicPrivatePreference', opt.value)} />
                      {opt.label}
                    </label>
                  ))}
                </div>
              </div>

              {/* Mission */}
              <div className="slb-field">
                <label className="slb-label">
                  <Star size={16} /> Mission Alignment <span className="slb-optional">(select any that resonate)</span>
                </label>
                <div className="slb-mission-grid">
                  {MISSION_OPTIONS.map(m => (
                    <button
                      key={m.value}
                      type="button"
                      className={`slb-mission-card ${formData.missionPreferences.includes(m.value) ? 'slb-mission-card--active' : ''}`}
                      onClick={() => toggleArrayField('missionPreferences', m.value)}
                    >
                      <div className="slb-mission-card__label">{m.label}</div>
                      <div className="slb-mission-card__desc">{m.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="slb-nav">
          <button className="slb-nav__back" onClick={handleBack} disabled={currentStep <= 1}>
            <ChevronLeft size={18} /> Back
          </button>
          <button className="slb-nav__next" onClick={handleNext}>
            {currentStep === 2 ? (
              <>Generate My List <Sparkles size={16} /></>
            ) : (
              <>Next <ChevronRight size={18} /></>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
