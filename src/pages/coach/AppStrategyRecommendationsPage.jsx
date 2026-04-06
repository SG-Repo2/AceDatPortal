import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { usePortal } from '../../app/providers/PortalProvider';
import { generateRecommendations, validateProfile, BUCKETS } from '../../lib/schoolRecommendation';
import { DENTAL_SCHOOLS, getSchoolById } from '../../data/dentalSchoolDatabase';
import {
  ChevronDown,
  ChevronUp,
  Save,
  CheckCircle2,
  RotateCcw,
  AlertCircle,
  TrendingUp,
  GraduationCap,
} from 'lucide-react';
import '../../styles/farwa.css';

export function AppStrategyRecommendationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { studentIntakes, students, draftSchoolLists, saveDraftSchoolList, saveAppTrackerEntry } =
    usePortal();

  const studentId = searchParams.get('student');

  // State management
  const [expandedSchools, setExpandedSchools] = useState({});
  const [coachOverrides, setCoachOverrides] = useState({});
  const [collapsedBuckets, setCollapsedBuckets] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [isPushing, setIsPushing] = useState(false);
  const [validationWarnings, setValidationWarnings] = useState([]);

  // Find student and latest intake
  const student = useMemo(() => {
    return students?.find((s) => s.id === studentId);
  }, [students, studentId]);

  const latestIntake = useMemo(() => {
    if (!studentId || !studentIntakes) return null;
    const intakes = studentIntakes.filter((i) => i.studentId === studentId);
    return intakes.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
  }, [studentId, studentIntakes]);

  // Map intake record to the flat profile shape the engine expects
  const studentProfile = useMemo(() => {
    if (!latestIntake) return null;
    // The Builder saves form fields nested under .data; Airtable may flatten them.
    // Support both shapes for resilience.
    const d = latestIntake.data || latestIntake;
    return {
      cumulativeGpa: parseFloat(d.cumulativeGPA || d.cumulativeGpa) || 0,
      scienceGpa: parseFloat(d.scienceGPA || d.scienceGpa) || 0,
      datAA: parseInt(d.datAA || d.dat_aa) || 0,
      datTS: parseInt(d.datTS || d.dat_ts) || 0,
      datPAT: parseInt(d.datPAT || d.dat_pat) || 0,
      residencyState: d.residencyState || d.residency_state || '',
      geographicPrefs: d.geographicPreferences || d.geographicPrefs || [],
      missionPrefs: d.missionPreferences || d.missionPrefs || [],
      budgetSensitivity: d.budgetSensitivity || d.budget_sensitivity || 'none',
      isNonTraditional: d.nonTraditional || d.isNonTraditional || false,
      isReapplicant: d.reapplicant || d.isReapplicant || false,
    };
  }, [latestIntake]);

  // Generate recommendations
  const { recommendations, stats } = useMemo(() => {
    if (!studentProfile) return { recommendations: [], stats: {} };

    // Generate recommendations — returns { recommendations: [...], health, ... }
    const result = generateRecommendations(studentProfile);

    return {
      recommendations: result.recommendations || [],
      stats: {
        gpa: studentProfile.cumulativeGpa,
        dat: studentProfile.datAA,
        state: studentProfile.residencyState,
      },
    };
  }, [studentProfile]);

  // Validation warnings (computed separately to avoid setState in useMemo)
  useEffect(() => {
    if (!studentProfile) {
      setValidationWarnings([]);
      return;
    }
    const validation = validateProfile(studentProfile);
    setValidationWarnings(validation.warnings || []);
  }, [studentProfile]);

  // Load existing draft overrides
  useEffect(() => {
    if (!studentId || !draftSchoolLists) return;
    const existing = draftSchoolLists.filter((d) => d.studentId === studentId);
    const overrides = {};
    existing.forEach((draft) => {
      overrides[draft.schoolSlug] = {
        bucket: draft.coachBucket || draft.bucket,
        notes: draft.coachNotes || '',
        approved: draft.coachApproved !== false,
        excluded: draft.excluded === true,
      };
    });
    setCoachOverrides(overrides);
  }, [studentId, draftSchoolLists]);

  // Handle school expansion
  const toggleSchoolExpanded = (schoolSlug) => {
    setExpandedSchools((prev) => ({
      ...prev,
      [schoolSlug]: !prev[schoolSlug],
    }));
  };

  // Handle bucket collapse
  const toggleBucketCollapsed = (bucket) => {
    setCollapsedBuckets((prev) => ({
      ...prev,
      [bucket]: !prev[bucket],
    }));
  };

  // Update coach override
  const updateOverride = (schoolSlug, field, value) => {
    setCoachOverrides((prev) => ({
      ...prev,
      [schoolSlug]: {
        ...prev[schoolSlug],
        [field]: value,
      },
    }));
  };

  // Save draft recommendations
  const handleSaveDraft = async () => {
    if (!studentId || !latestIntake) return;
    setIsSaving(true);
    try {
      for (const rec of recommendations) {
        const override = coachOverrides[rec.school.slug] || {};
        await saveDraftSchoolList({
          studentId,
          intakeId: latestIntake.id,
          schoolSlug: rec.school.slug,
          schoolName: rec.school.name,
          bucket: override.bucket || rec.bucket,
          priority: rec.priority,
          reasonTags: rec.tags || [],
          reasons: rec.reasons || [],
          compositeScore: rec.scores?.composite || 0,
          scoreBreakdown: rec.scores?.breakdown || {},
          coachBucket: override.bucket || '',
          coachNotes: override.notes || '',
          coachApproved: override.approved !== false,
          excluded: override.excluded === true,
          status: 'draft',
        });
      }
      alert('Draft recommendations saved successfully!');
    } catch (error) {
      console.error('Error saving draft:', error);
      alert('Failed to save draft recommendations. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  // Push to tracker
  const handlePushToTracker = async () => {
    if (!studentId || !latestIntake) return;
    if (!window.confirm('This will create tracker entries for all approved schools. Continue?')) {
      return;
    }

    setIsPushing(true);
    try {
      const approved = recommendations.filter((rec) => {
        const override = coachOverrides[rec.school.slug] || {};
        return !override.excluded && override.approved !== false;
      });

      for (const rec of approved) {
        const override = coachOverrides[rec.school.slug] || {};
        await saveAppTrackerEntry({
          studentId,
          schoolSlug: rec.school.slug,
          schoolName: rec.school.name,
          bucket: override.bucket || rec.bucket,
          priorityRank: rec.priority,
          applying: true,
          lastUpdated: new Date().toISOString(),
        });
      }

      alert(`${approved.length} schools pushed to tracker successfully!`);
      navigate(`/coach/app-strategy/tracker?student=${studentId}`);
    } catch (error) {
      console.error('Error pushing to tracker:', error);
      alert('Failed to push to tracker. Please try again.');
    } finally {
      setIsPushing(false);
    }
  };

  // Regenerate recommendations
  const handleRegenerate = () => {
    if (!window.confirm('This will discard current overrides and regenerate recommendations. Continue?')) {
      return;
    }
    setCoachOverrides({});
    setExpandedSchools({});
  };

  if (!student || !latestIntake) {
    return (
      <div className="fw-page" style={{ maxWidth: '1060px' }}>
        <div className="fw-card fw-card-alert">
          <p>Student or intake not found. Please check the student ID and try again.</p>
        </div>
      </div>
    );
  }

  const bucketed = {};
  recommendations.forEach((rec) => {
    if (!bucketed[rec.bucket]) {
      bucketed[rec.bucket] = [];
    }
    bucketed[rec.bucket].push(rec);
  });

  const bucketColors = {
    Reach: '#7a2a2a',
    Target: '#2a7a2a',
    Safer: '#2a4a7a',
    'Mission Fit': '#7a6a2a',
    'Strategic Wildcard': '#5a2a7a',
  };

  const bucketOrder = ['Reach', 'Target', 'Safer', 'Mission Fit', 'Strategic Wildcard'];

  return (
    <div className="fw-page" style={{ maxWidth: '1060px' }}>
      {/* Header */}
      <div className="fw-section-header" style={{ marginBottom: '24px' }}>
        <div>
          <h1 style={{ marginBottom: '8px' }}>School Recommendations for {student.name}</h1>
          <p style={{ color: 'var(--text-mid)', fontSize: '14px' }}>
            GPA {stats.gpa?.toFixed(2)} • DAT {stats.dat} • {stats.state || 'No preference'} preference
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            className="fw-btn fw-btn-secondary"
            onClick={handleRegenerate}
            disabled={isSaving || isPushing}
            title="Re-run the recommendation engine"
          >
            <RotateCcw size={16} style={{ marginRight: '6px' }} />
            Re-generate
          </button>
          <button
            className="fw-btn fw-btn-secondary"
            onClick={handleSaveDraft}
            disabled={isSaving || isPushing}
          >
            <Save size={16} style={{ marginRight: '6px' }} />
            {isSaving ? 'Saving...' : 'Save Draft'}
          </button>
          <button
            className="fw-btn fw-btn-primary"
            onClick={handlePushToTracker}
            disabled={isSaving || isPushing}
          >
            <CheckCircle2 size={16} style={{ marginRight: '6px' }} />
            {isPushing ? 'Pushing...' : 'Approve & Push'}
          </button>
        </div>
      </div>

      {/* Validation Warnings / List Health */}
      {validationWarnings && validationWarnings.length > 0 && (
        <div className="fw-card" style={{ marginBottom: '24px', borderLeft: '4px solid var(--warning)' }}>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
            <AlertCircle size={20} style={{ color: 'var(--warning)', marginTop: '2px', flexShrink: 0 }} />
            <div>
              <h3 style={{ marginBottom: '8px', color: 'var(--text-hi)' }}>List Health</h3>
              <ul style={{ margin: '0', paddingLeft: '20px', fontSize: '14px' }}>
                {validationWarnings.map((warning, idx) => (
                  <li key={idx} style={{ marginBottom: '4px', color: 'var(--text-mid)' }}>
                    {warning}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Bucket Sections */}
      {bucketOrder.map((bucket) => {
        const schools = bucketed[bucket] || [];
        if (schools.length === 0) return null;

        const isCollapsed = collapsedBuckets[bucket];
        const bucketColor = bucketColors[bucket] || 'var(--text-mid)';

        return (
          <div key={bucket} style={{ marginBottom: '24px' }}>
            {/* Bucket Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 16px',
                backgroundColor: bucketColor,
                color: 'white',
                borderRadius: '8px 8px 0 0',
                cursor: 'pointer',
                userSelect: 'none',
              }}
              onClick={() => toggleBucketCollapsed(bucket)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <h2 style={{ margin: '0', fontSize: '18px', fontWeight: '600' }}>{bucket}</h2>
                <span
                  style={{
                    display: 'inline-block',
                    backgroundColor: 'rgba(255,255,255,0.3)',
                    padding: '2px 8px',
                    borderRadius: '12px',
                    fontSize: '12px',
                    fontWeight: '500',
                  }}
                >
                  {schools.length}
                </span>
              </div>
              {isCollapsed ? <ChevronDown size={20} /> : <ChevronUp size={20} />}
            </div>

            {/* Bucket Schools */}
            {!isCollapsed && (
              <div style={{ borderLeft: `4px solid ${bucketColor}`, paddingLeft: '16px' }}>
                {schools.map((rec) => {
                  const override = coachOverrides[rec.school.slug] || {};
                  const isExpanded = expandedSchools[rec.school.slug];

                  return (
                    <div
                      key={rec.school.slug}
                      className="fw-card"
                      style={{
                        marginTop: '12px',
                        borderLeft: `4px solid ${bucketColor}`,
                      }}
                    >
                      {/* Top Row: School Info */}
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          marginBottom: '12px',
                          cursor: 'pointer',
                          paddingBottom: '12px',
                          borderBottom: '1px solid var(--border)',
                        }}
                        onClick={() => toggleSchoolExpanded(rec.school.slug)}
                      >
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                            <h3 style={{ margin: '0', fontSize: '16px', fontWeight: '600' }}>
                              {rec.school.name}
                            </h3>
                            <span style={{ fontSize: '12px', color: 'var(--text-mid)' }}>{rec.school.state}</span>
                            <span
                              className="fw-badge"
                              style={{
                                padding: '2px 8px',
                                fontSize: '11px',
                                backgroundColor: 'var(--bg-surface)',
                              }}
                            >
                              {rec.school.type === 'private' ? 'Private' : 'Public'}
                            </span>
                          </div>
                        </div>
                        <div style={{ marginLeft: '16px' }}>
                          {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                        </div>
                      </div>

                      {/* Reason Tags */}
                      {rec.tags && rec.tags.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '12px' }}>
                          {rec.tags.map((tag, idx) => (
                            <span
                              key={idx}
                              className="fw-badge"
                              style={{
                                padding: '3px 8px',
                                fontSize: '12px',
                                backgroundColor: 'var(--info-bg)',
                                color: 'var(--info)',
                              }}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Stats Row */}
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(4, 1fr)',
                          gap: '12px',
                          marginBottom: '12px',
                          padding: '12px',
                          backgroundColor: 'var(--bg-surface)',
                          borderRadius: '6px',
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '12px', color: 'var(--text-mid)', marginBottom: '4px' }}>Avg DAT</div>
                          <div style={{ fontSize: '16px', fontWeight: '600' }}>
                            {rec.school.avg_dat || 'N/A'}
                          </div>
                        </div>
                        <div>
                          <div style={{ fontSize: '12px', color: 'var(--text-mid)', marginBottom: '4px' }}>Avg GPA</div>
                          <div style={{ fontSize: '16px', fontWeight: '600' }}>
                            {rec.school.avg_gpa?.toFixed(2) || 'N/A'}
                          </div>
                        </div>
                        <div>
                          <div style={{ fontSize: '12px', color: 'var(--text-mid)', marginBottom: '4px' }}>
                            Acceptance Rate
                          </div>
                          <div style={{ fontSize: '16px', fontWeight: '600' }}>
                            {rec.school.acceptance_rate
                              ? `${(rec.school.acceptance_rate * 100).toFixed(1)}%`
                              : 'N/A'}
                          </div>
                        </div>
                        <div>
                          <div style={{ fontSize: '12px', color: 'var(--text-mid)', marginBottom: '4px' }}>OOS Tuition</div>
                          <div style={{ fontSize: '16px', fontWeight: '600' }}>
                            {rec.school.oos_tuition_annual
                              ? `$${(rec.school.oos_tuition_annual / 1000).toFixed(0)}k`
                              : 'N/A'}
                          </div>
                        </div>
                      </div>

                      {/* Expanded Content */}
                      {isExpanded && (
                        <div style={{ borderTop: '1px solid var(--border)', paddingTop: '12px', marginBottom: '12px' }}>
                          {/* Full Reasons */}
                          {rec.reasons && rec.reasons.length > 0 && (
                            <div style={{ marginBottom: '12px' }}>
                              <h4 style={{ fontSize: '13px', fontWeight: '600', marginBottom: '6px' }}>
                                Why Recommended:
                              </h4>
                              <ul style={{ margin: '0', paddingLeft: '20px', fontSize: '13px' }}>
                                {rec.reasons.map((reason, idx) => (
                                  <li key={idx} style={{ marginBottom: '4px', color: 'var(--text-mid)' }}>
                                    {reason}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {/* Strategy Note */}
                          {rec.school.strategy_note && (
                            <div style={{ marginBottom: '12px', padding: '8px 12px', backgroundColor: 'var(--success-bg)', borderLeft: '3px solid var(--success)', borderRadius: '4px' }}>
                              <div style={{ fontSize: '12px', color: 'var(--success)', fontWeight: '500', marginBottom: '4px' }}>
                                Strategy Note
                              </div>
                              <div style={{ fontSize: '13px', color: 'var(--text-mid)' }}>
                                {rec.school.strategy_note}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Coach Controls */}
                      <div style={{ borderTop: '1px solid var(--border)', paddingTop: '12px' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                          {/* Bucket Override */}
                          <div>
                            <label style={{ fontSize: '12px', fontWeight: '500', color: 'var(--text-mid)', display: 'block', marginBottom: '4px' }}>
                              Bucket Override
                            </label>
                            <select
                              className="fw-input"
                              value={override.bucket || rec.bucket}
                              onChange={(e) => updateOverride(rec.school.slug, 'bucket', e.target.value)}
                              style={{
                                width: '100%',
                                padding: '6px 8px',
                                fontSize: '13px',
                                border: '1px solid var(--border)',
                                borderRadius: '4px',
                              }}
                            >
                              {bucketOrder.map((b) => (
                                <option key={b} value={b}>
                                  {b}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Coach Notes */}
                          <div>
                            <label style={{ fontSize: '12px', fontWeight: '500', color: 'var(--text-mid)', display: 'block', marginBottom: '4px' }}>
                              Coach Notes
                            </label>
                            <input
                              className="fw-input"
                              type="text"
                              placeholder="Add any coaching notes..."
                              value={override.notes || ''}
                              onChange={(e) => updateOverride(rec.school.slug, 'notes', e.target.value)}
                              style={{
                                width: '100%',
                                padding: '6px 8px',
                                fontSize: '13px',
                                border: '1px solid var(--border)',
                                borderRadius: '4px',
                              }}
                            />
                          </div>
                        </div>

                        {/* Checkboxes */}
                        <div style={{ display: 'flex', gap: '16px' }}>
                          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '13px' }}>
                            <input
                              type="checkbox"
                              checked={override.approved !== false}
                              onChange={(e) => updateOverride(rec.school.slug, 'approved', e.target.checked)}
                            />
                            <span>Approved</span>
                          </label>
                          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '13px' }}>
                            <input
                              type="checkbox"
                              checked={override.excluded === true}
                              onChange={(e) => updateOverride(rec.school.slug, 'excluded', e.target.checked)}
                            />
                            <span>Exclude from list</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}

      {/* Empty State */}
      {recommendations.length === 0 && (
        <div className="fw-card fw-card-alert" style={{ textAlign: 'center', padding: '32px' }}>
          <GraduationCap size={40} style={{ margin: '0 auto 12px', color: 'var(--text-lo)' }} />
          <h2 style={{ color: 'var(--text-mid)', marginBottom: '8px' }}>No Recommendations Generated</h2>
          <p style={{ color: 'var(--text-lo)' }}>
            The intake profile may be incomplete. Please review the student's intake and try again.
          </p>
        </div>
      )}
    </div>
  );
}
