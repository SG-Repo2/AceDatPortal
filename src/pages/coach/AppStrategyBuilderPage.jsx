import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, AlertCircle } from 'lucide-react';
import { usePortal } from '../../app/providers/PortalProvider';
import '../../styles/farwa.css';

const US_STATES = [
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DC', 'DE', 'FL', 'GA', 'HI',
  'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD', 'MA', 'MI', 'MN',
  'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ', 'NM', 'NY', 'NC', 'ND', 'OH',
  'OK', 'OR', 'PA', 'PR', 'RI', 'SC', 'SD', 'TN', 'TX', 'UT', 'VT', 'VA',
  'WA', 'WV', 'WI', 'WY'
];

const REGIONS = ['Northeast', 'South', 'Midwest', 'West', 'Southwest', 'No Preference'];

const MISSION_PREFERENCES = [
  'service',
  'research',
  'rural-health',
  'urban-health',
  'community-focused',
  'global-health',
  'faith-affiliated',
  'holistic-review'
];

const EXPERIENCE_LEVELS = [
  { value: 'none', label: 'None' },
  { value: 'minimal', label: 'Minimal' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'extensive', label: 'Extensive' }
];

const SPECIALTIES = [
  'general',
  'orthodontics',
  'oral-surgery',
  'pediatric',
  'endodontics',
  'other',
  'undecided'
];

export function AppStrategyBuilderPage() {
  const navigate = useNavigate();
  const { students, farwaStudentIds, studentIntakes, saveStudentIntake, updateStudentIntake } = usePortal();

  const [step, setStep] = useState(1);
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [validationErrors, setValidationErrors] = useState({});

  // Filter to application coaching students
  const appStudents = students.filter(s =>
    farwaStudentIds?.includes(s.id) ||
    (s.program || '').toLowerCase().includes('application')
  );

  // Form state - Step 1
  const [formData, setFormData] = useState({
    // Step 1: Stats & Hard Constraints
    cumulativeGPA: '',
    scienceGPA: '',
    datAA: '',
    datTS: '',
    datPAT: '',
    residencyState: '',
    currentCity: '',
    currentState: '',
    shadowingHours: '',
    volunteeringHours: '',
    researchExperience: 'none',
    leadershipExperience: 'none',
    dentalExperience: 'none',
    nonTraditional: false,
    reapplicant: false,

    // Step 2: Preferences & Fit Factors
    budgetSensitivity: 'none',
    geographicPreferences: [],
    schoolsToExclude: '',
    publicPrivatePreference: 'no-preference',
    missionPreferences: [],
    prerequisiteStatus: 'complete',
    logsStatus: 'complete',
    intendedCycle: new Date().getFullYear().toString(),
    interestedSchools: '',
    familyLocation: '',
    environmentPreference: 'no-preference',
    specialtyInterest: 'undecided'
  });

  // Load existing intake data when student is selected
  useEffect(() => {
    if (selectedStudentId) {
      const existingIntake = studentIntakes?.find(
        intake => intake.studentId === selectedStudentId
      );
      if (existingIntake) {
        setFormData(prevData => ({
          ...prevData,
          ...existingIntake.data
        }));
      } else {
        // Reset form for new student
        setFormData({
          cumulativeGPA: '',
          scienceGPA: '',
          datAA: '',
          datTS: '',
          datPAT: '',
          residencyState: '',
          currentCity: '',
          currentState: '',
          shadowingHours: '',
          volunteeringHours: '',
          researchExperience: 'none',
          leadershipExperience: 'none',
          dentalExperience: 'none',
          nonTraditional: false,
          reapplicant: false,
          budgetSensitivity: 'none',
          geographicPreferences: [],
          schoolsToExclude: '',
          publicPrivatePreference: 'no-preference',
          missionPreferences: [],
          prerequisiteStatus: 'complete',
          logsStatus: 'complete',
          intendedCycle: new Date().getFullYear().toString(),
          interestedSchools: '',
          familyLocation: '',
          environmentPreference: 'no-preference',
          specialtyInterest: 'undecided'
        });
      }
      setValidationErrors({});
    }
  }, [selectedStudentId, studentIntakes]);

  const validateStep1 = () => {
    const errors = {};

    if (formData.cumulativeGPA && (parseFloat(formData.cumulativeGPA) < 0 || parseFloat(formData.cumulativeGPA) > 4.0)) {
      errors.cumulativeGPA = 'GPA must be between 0 and 4.0';
    }
    if (formData.scienceGPA && (parseFloat(formData.scienceGPA) < 0 || parseFloat(formData.scienceGPA) > 4.0)) {
      errors.scienceGPA = 'Science GPA must be between 0 and 4.0';
    }
    if (formData.datAA && (parseInt(formData.datAA) < 1 || parseInt(formData.datAA) > 30)) {
      errors.datAA = 'DAT AA must be between 1 and 30';
    }
    if (formData.datTS && (parseInt(formData.datTS) < 1 || parseInt(formData.datTS) > 30)) {
      errors.datTS = 'DAT TS must be between 1 and 30';
    }
    if (formData.datPAT && (parseInt(formData.datPAT) < 1 || parseInt(formData.datPAT) > 30)) {
      errors.datPAT = 'DAT PAT must be between 1 and 30';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNext = () => {
    if (step === 1) {
      if (validateStep1()) {
        setStep(2);
      }
    }
  };

  const handleBack = () => {
    if (step === 2) {
      setStep(1);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    // Clear validation error for this field
    if (validationErrors[field]) {
      setValidationErrors(prev => ({
        ...prev,
        [field]: undefined
      }));
    }
  };

  const handleMultiSelectChange = (field, value) => {
    setFormData(prev => {
      const current = prev[field] || [];
      if (current.includes(value)) {
        return {
          ...prev,
          [field]: current.filter(item => item !== value)
        };
      } else {
        return {
          ...prev,
          [field]: [...current, value]
        };
      }
    });
  };

  const handleSubmit = async () => {
    if (!selectedStudentId) {
      setValidationErrors({ submit: 'Please select a student' });
      return;
    }

    const existingIntake = studentIntakes?.find(
      intake => intake.studentId === selectedStudentId
    );

    const intakeData = {
      studentId: selectedStudentId,
      data: formData,
      createdAt: existingIntake?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    try {
      if (existingIntake) {
        await updateStudentIntake?.(selectedStudentId, intakeData);
      } else {
        await saveStudentIntake?.(intakeData);
      }
      navigate(`/coach/app-strategy/recommendations?student=${selectedStudentId}`);
    } catch (error) {
      setValidationErrors({ submit: 'Failed to save intake. Please try again.' });
    }
  };

  const selectedStudent = appStudents.find(s => s.id === selectedStudentId);

  return (
    <div className="fw-page">
      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 className="fw-title">Application Strategy Builder</h1>
        <p className="fw-subtitle">Create personalized dental school recommendations</p>
      </div>

      {/* Student Selector */}
      {!selectedStudentId ? (
        <div className="fw-card" style={{ marginBottom: '2rem' }}>
          <label className="fw-label" style={{ display: 'block', marginBottom: '0.75rem' }}>
            Select Student
          </label>
          <div style={{ position: 'relative' }}>
            <select
              value={selectedStudentId || ''}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="fw-input"
              style={{ paddingRight: '2.5rem', appearance: 'none' }}
            >
              <option value="">Choose a student...</option>
              {appStudents.map(student => (
                <option key={student.id} value={student.id}>
                  {student.name} ({student.program || 'Application Coaching'})
                </option>
              ))}
            </select>
            <ChevronDown
              size={18}
              style={{
                position: 'absolute',
                right: '0.75rem',
                top: '50%',
                transform: 'translateY(-50%)',
                pointerEvents: 'none',
                color: 'var(--text-mid)'
              }}
            />
          </div>
        </div>
      ) : (
        <div className="fw-card" style={{ marginBottom: '2rem', padding: '1rem', backgroundColor: 'var(--bg-surface)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-mid)' }}>Student</p>
              <p style={{ margin: '0.25rem 0 0 0', fontWeight: 500 }}>
                {selectedStudent?.name}
              </p>
            </div>
            <button
              onClick={() => setSelectedStudentId(null)}
              className="fw-btn fw-btn-ghost"
              style={{ fontSize: '0.875rem' }}
            >
              Change Student
            </button>
          </div>
        </div>
      )}

      {selectedStudentId && (
        <>
          {/* Progress Indicator */}
          <div style={{ marginBottom: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span style={{ fontSize: '0.875rem', color: 'var(--text-mid)' }}>
                Step {step} of 2
              </span>
              <span style={{ fontSize: '0.875rem', color: 'var(--text-mid)' }}>
                {Math.round((step / 2) * 100)}%
              </span>
            </div>
            <div className="fw-progress-bar">
              <div
                className="fw-progress-fill"
                style={{ width: `${(step / 2) * 100}%` }}
              />
            </div>
          </div>

          {/* Validation Error */}
          {validationErrors.submit && (
            <div
              style={{
                marginBottom: '1.5rem',
                padding: '1rem',
                backgroundColor: 'var(--warning-bg)',
                border: '1px solid var(--warning-border)',
                borderRadius: '0.5rem',
                display: 'flex',
                gap: '0.75rem',
                alignItems: 'flex-start'
              }}
            >
              <AlertCircle size={18} style={{ color: 'var(--danger)', flexShrink: 0, marginTop: '0.125rem' }} />
              <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-hi)' }}>
                {validationErrors.submit}
              </p>
            </div>
          )}

          {/* STEP 1: Stats & Hard Constraints */}
          {step === 1 && (
            <div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '1.5rem' }}>
                Step 1: Stats & Hard Constraints
              </h2>

              {/* Academic Stats */}
              <div className="fw-card" style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem', marginTop: 0 }}>
                  Academic Stats
                </h3>

                <div className="fw-form-row">
                  <div className="fw-form-group">
                    <label className="fw-label">Cumulative GPA</label>
                    <input
                      type="number"
                      min="0"
                      max="4.0"
                      step="0.01"
                      className="fw-input"
                      value={formData.cumulativeGPA}
                      onChange={(e) => handleInputChange('cumulativeGPA', e.target.value)}
                      placeholder="0.00"
                    />
                    {validationErrors.cumulativeGPA && (
                      <p style={{ margin: '0.25rem 0 0 0', color: 'var(--danger)', fontSize: '0.875rem' }}>
                        {validationErrors.cumulativeGPA}
                      </p>
                    )}
                  </div>

                  <div className="fw-form-group">
                    <label className="fw-label">Science GPA</label>
                    <input
                      type="number"
                      min="0"
                      max="4.0"
                      step="0.01"
                      className="fw-input"
                      value={formData.scienceGPA}
                      onChange={(e) => handleInputChange('scienceGPA', e.target.value)}
                      placeholder="0.00"
                    />
                    {validationErrors.scienceGPA && (
                      <p style={{ margin: '0.25rem 0 0 0', color: 'var(--danger)', fontSize: '0.875rem' }}>
                        {validationErrors.scienceGPA}
                      </p>
                    )}
                  </div>
                </div>

                {/* DAT Scores */}
                <div style={{ marginTop: '1rem' }}>
                  <h4 style={{ fontSize: '0.9rem', fontWeight: 500, marginBottom: '0.75rem', marginTop: 0 }}>
                    DAT Scores
                  </h4>
                  <div className="fw-form-row">
                    <div className="fw-form-group">
                      <label className="fw-label">AA (Academic Average)</label>
                      <input
                        type="number"
                        min="1"
                        max="30"
                        className="fw-input"
                        value={formData.datAA}
                        onChange={(e) => handleInputChange('datAA', e.target.value)}
                        placeholder="1-30"
                      />
                      {validationErrors.datAA && (
                        <p style={{ margin: '0.25rem 0 0 0', color: 'var(--danger)', fontSize: '0.875rem' }}>
                          {validationErrors.datAA}
                        </p>
                      )}
                    </div>

                    <div className="fw-form-group">
                      <label className="fw-label">TS (Test of Spatial Ability)</label>
                      <input
                        type="number"
                        min="1"
                        max="30"
                        className="fw-input"
                        value={formData.datTS}
                        onChange={(e) => handleInputChange('datTS', e.target.value)}
                        placeholder="1-30"
                      />
                      {validationErrors.datTS && (
                        <p style={{ margin: '0.25rem 0 0 0', color: 'var(--danger)', fontSize: '0.875rem' }}>
                          {validationErrors.datTS}
                        </p>
                      )}
                    </div>

                    <div className="fw-form-group">
                      <label className="fw-label">PAT (Perceptual Ability)</label>
                      <input
                        type="number"
                        min="1"
                        max="30"
                        className="fw-input"
                        value={formData.datPAT}
                        onChange={(e) => handleInputChange('datPAT', e.target.value)}
                        placeholder="1-30"
                      />
                      {validationErrors.datPAT && (
                        <p style={{ margin: '0.25rem 0 0 0', color: 'var(--danger)', fontSize: '0.875rem' }}>
                          {validationErrors.datPAT}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Location & Demographics */}
              <div className="fw-card" style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem', marginTop: 0 }}>
                  Location & Demographics
                </h3>

                <div className="fw-form-row">
                  <div className="fw-form-group">
                    <label className="fw-label">State of Residency</label>
                    <div style={{ position: 'relative' }}>
                      <select
                        className="fw-input"
                        value={formData.residencyState}
                        onChange={(e) => handleInputChange('residencyState', e.target.value)}
                        style={{ paddingRight: '2.5rem', appearance: 'none' }}
                      >
                        <option value="">Select state...</option>
                        {US_STATES.map(state => (
                          <option key={state} value={state}>
                            {state}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        size={18}
                        style={{
                          position: 'absolute',
                          right: '0.75rem',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          pointerEvents: 'none',
                          color: 'var(--text-mid)'
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="fw-form-row" style={{ marginTop: '1rem' }}>
                  <div className="fw-form-group">
                    <label className="fw-label">Current City</label>
                    <input
                      type="text"
                      className="fw-input"
                      value={formData.currentCity}
                      onChange={(e) => handleInputChange('currentCity', e.target.value)}
                      placeholder="City"
                    />
                  </div>

                  <div className="fw-form-group">
                    <label className="fw-label">Current State</label>
                    <div style={{ position: 'relative' }}>
                      <select
                        className="fw-input"
                        value={formData.currentState}
                        onChange={(e) => handleInputChange('currentState', e.target.value)}
                        style={{ paddingRight: '2.5rem', appearance: 'none' }}
                      >
                        <option value="">Select state...</option>
                        {US_STATES.map(state => (
                          <option key={state} value={state}>
                            {state}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        size={18}
                        style={{
                          position: 'absolute',
                          right: '0.75rem',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          pointerEvents: 'none',
                          color: 'var(--text-mid)'
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="fw-form-row" style={{ marginTop: '1rem' }}>
                  <div className="fw-form-group">
                    <label className="fw-label">
                      <input
                        type="checkbox"
                        checked={formData.nonTraditional}
                        onChange={(e) => handleInputChange('nonTraditional', e.target.checked)}
                        style={{ marginRight: '0.5rem', cursor: 'pointer' }}
                      />
                      Non-traditional Applicant
                    </label>
                  </div>

                  <div className="fw-form-group">
                    <label className="fw-label">
                      <input
                        type="checkbox"
                        checked={formData.reapplicant}
                        onChange={(e) => handleInputChange('reapplicant', e.target.checked)}
                        style={{ marginRight: '0.5rem', cursor: 'pointer' }}
                      />
                      Reapplicant
                    </label>
                  </div>
                </div>
              </div>

              {/* Experience */}
              <div className="fw-card" style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem', marginTop: 0 }}>
                  Experience
                </h3>

                <div className="fw-form-row">
                  <div className="fw-form-group">
                    <label className="fw-label">Shadowing Hours</label>
                    <input
                      type="number"
                      min="0"
                      className="fw-input"
                      value={formData.shadowingHours}
                      onChange={(e) => handleInputChange('shadowingHours', e.target.value)}
                      placeholder="0"
                    />
                  </div>

                  <div className="fw-form-group">
                    <label className="fw-label">Volunteering/Service Hours</label>
                    <input
                      type="number"
                      min="0"
                      className="fw-input"
                      value={formData.volunteeringHours}
                      onChange={(e) => handleInputChange('volunteeringHours', e.target.value)}
                      placeholder="0"
                    />
                  </div>
                </div>

                <div style={{ marginTop: '1rem' }}>
                  <div className="fw-form-row">
                    <div className="fw-form-group">
                      <label className="fw-label">Research Experience</label>
                      <div style={{ position: 'relative' }}>
                        <select
                          className="fw-input"
                          value={formData.researchExperience}
                          onChange={(e) => handleInputChange('researchExperience', e.target.value)}
                          style={{ paddingRight: '2.5rem', appearance: 'none' }}
                        >
                          {EXPERIENCE_LEVELS.map(level => (
                            <option key={level.value} value={level.value}>
                              {level.label}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          size={18}
                          style={{
                            position: 'absolute',
                            right: '0.75rem',
                            top: '50%',
                            transform: 'translateY(-50%)',
                            pointerEvents: 'none',
                            color: 'var(--text-mid)'
                          }}
                        />
                      </div>
                    </div>

                    <div className="fw-form-group">
                      <label className="fw-label">Leadership Experience</label>
                      <div style={{ position: 'relative' }}>
                        <select
                          className="fw-input"
                          value={formData.leadershipExperience}
                          onChange={(e) => handleInputChange('leadershipExperience', e.target.value)}
                          style={{ paddingRight: '2.5rem', appearance: 'none' }}
                        >
                          {EXPERIENCE_LEVELS.map(level => (
                            <option key={level.value} value={level.value}>
                              {level.label}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          size={18}
                          style={{
                            position: 'absolute',
                            right: '0.75rem',
                            top: '50%',
                            transform: 'translateY(-50%)',
                            pointerEvents: 'none',
                            color: 'var(--text-mid)'
                          }}
                        />
                      </div>
                    </div>

                    <div className="fw-form-group">
                      <label className="fw-label">Dental Office/Assisting Exp.</label>
                      <div style={{ position: 'relative' }}>
                        <select
                          className="fw-input"
                          value={formData.dentalExperience}
                          onChange={(e) => handleInputChange('dentalExperience', e.target.value)}
                          style={{ paddingRight: '2.5rem', appearance: 'none' }}
                        >
                          {EXPERIENCE_LEVELS.map(level => (
                            <option key={level.value} value={level.value}>
                              {level.label}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          size={18}
                          style={{
                            position: 'absolute',
                            right: '0.75rem',
                            top: '50%',
                            transform: 'translateY(-50%)',
                            pointerEvents: 'none',
                            color: 'var(--text-mid)'
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Navigation */}
              <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
                <button
                  onClick={handleNext}
                  className="fw-btn fw-btn-gold"
                  style={{ flex: 1 }}
                >
                  Next Step
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Preferences & Fit Factors */}
          {step === 2 && (
            <div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '1.5rem' }}>
                Step 2: Preferences & Fit Factors
              </h2>

              {/* Application Timeline */}
              <div className="fw-card" style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem', marginTop: 0 }}>
                  Application Timeline
                </h3>

                <div className="fw-form-row">
                  <div className="fw-form-group">
                    <label className="fw-label">Intended Application Cycle Year</label>
                    <input
                      type="text"
                      className="fw-input"
                      value={formData.intendedCycle}
                      onChange={(e) => handleInputChange('intendedCycle', e.target.value)}
                      placeholder="2024"
                    />
                  </div>

                  <div className="fw-form-group">
                    <label className="fw-label">Prerequisite Completion</label>
                    <div style={{ position: 'relative' }}>
                      <select
                        className="fw-input"
                        value={formData.prerequisiteStatus}
                        onChange={(e) => handleInputChange('prerequisiteStatus', e.target.value)}
                        style={{ paddingRight: '2.5rem', appearance: 'none' }}
                      >
                        <option value="complete">Complete</option>
                        <option value="in-progress">In Progress</option>
                        <option value="not-started">Not Started</option>
                      </select>
                      <ChevronDown
                        size={18}
                        style={{
                          position: 'absolute',
                          right: '0.75rem',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          pointerEvents: 'none',
                          color: 'var(--text-mid)'
                        }}
                      />
                    </div>
                  </div>

                  <div className="fw-form-group">
                    <label className="fw-label">Letters of Recommendation</label>
                    <div style={{ position: 'relative' }}>
                      <select
                        className="fw-input"
                        value={formData.logsStatus}
                        onChange={(e) => handleInputChange('logsStatus', e.target.value)}
                        style={{ paddingRight: '2.5rem', appearance: 'none' }}
                      >
                        <option value="complete">Complete</option>
                        <option value="in-progress">In Progress</option>
                        <option value="not-started">Not Started</option>
                      </select>
                      <ChevronDown
                        size={18}
                        style={{
                          position: 'absolute',
                          right: '0.75rem',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          pointerEvents: 'none',
                          color: 'var(--text-mid)'
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Geographic Preferences */}
              <div className="fw-card" style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem', marginTop: 0 }}>
                  Geographic Preferences
                </h3>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.75rem' }}>
                  {REGIONS.map(region => (
                    <label
                      key={region}
                      style={{
                        padding: '0.75rem',
                        border: '1px solid var(--border)',
                        borderRadius: '0.5rem',
                        cursor: 'pointer',
                        backgroundColor: formData.geographicPreferences.includes(region) ? 'var(--gold-bg)' : 'var(--bg-panel-elevated)'
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={formData.geographicPreferences.includes(region)}
                        onChange={() => handleMultiSelectChange('geographicPreferences', region)}
                        style={{ marginRight: '0.5rem', cursor: 'pointer' }}
                      />
                      {region}
                    </label>
                  ))}
                </div>
              </div>

              {/* Budget & School Type */}
              <div className="fw-card" style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem', marginTop: 0 }}>
                  Budget & School Type
                </h3>

                <div className="fw-form-row">
                  <div className="fw-form-group">
                    <label className="fw-label">Budget Sensitivity</label>
                    <div style={{ position: 'relative' }}>
                      <select
                        className="fw-input"
                        value={formData.budgetSensitivity}
                        onChange={(e) => handleInputChange('budgetSensitivity', e.target.value)}
                        style={{ paddingRight: '2.5rem', appearance: 'none' }}
                      >
                        <option value="none">None (Cost not a factor)</option>
                        <option value="low">Low</option>
                        <option value="moderate">Moderate</option>
                        <option value="high">High</option>
                      </select>
                      <ChevronDown
                        size={18}
                        style={{
                          position: 'absolute',
                          right: '0.75rem',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          pointerEvents: 'none',
                          color: 'var(--text-mid)'
                        }}
                      />
                    </div>
                  </div>

                  <div className="fw-form-group">
                    <label className="fw-label">Public vs Private</label>
                    <div style={{ position: 'relative' }}>
                      <select
                        className="fw-input"
                        value={formData.publicPrivatePreference}
                        onChange={(e) => handleInputChange('publicPrivatePreference', e.target.value)}
                        style={{ paddingRight: '2.5rem', appearance: 'none' }}
                      >
                        <option value="no-preference">No Preference</option>
                        <option value="prefer-public">Prefer Public</option>
                        <option value="prefer-private">Prefer Private</option>
                        <option value="only-public">Only Public</option>
                        <option value="only-private">Only Private</option>
                      </select>
                      <ChevronDown
                        size={18}
                        style={{
                          position: 'absolute',
                          right: '0.75rem',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          pointerEvents: 'none',
                          color: 'var(--text-mid)'
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* School Characteristics */}
              <div className="fw-card" style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem', marginTop: 0 }}>
                  School Characteristics
                </h3>

                <div style={{ marginBottom: '1rem' }}>
                  <label className="fw-label" style={{ display: 'block', marginBottom: '0.75rem' }}>
                    Mission Preferences
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.75rem' }}>
                    {MISSION_PREFERENCES.map(mission => (
                      <label
                        key={mission}
                        style={{
                          padding: '0.75rem',
                          border: '1px solid var(--border)',
                          borderRadius: '0.5rem',
                          cursor: 'pointer',
                          backgroundColor: formData.missionPreferences.includes(mission) ? 'var(--gold-bg)' : 'var(--bg-panel-elevated)'
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={formData.missionPreferences.includes(mission)}
                          onChange={() => handleMultiSelectChange('missionPreferences', mission)}
                          style={{ marginRight: '0.5rem', cursor: 'pointer' }}
                        />
                        {mission.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
                      </label>
                    ))}
                  </div>
                </div>

                <div className="fw-form-row" style={{ marginTop: '1rem' }}>
                  <div className="fw-form-group">
                    <label className="fw-label">Environment Preference</label>
                    <div style={{ position: 'relative' }}>
                      <select
                        className="fw-input"
                        value={formData.environmentPreference}
                        onChange={(e) => handleInputChange('environmentPreference', e.target.value)}
                        style={{ paddingRight: '2.5rem', appearance: 'none' }}
                      >
                        <option value="no-preference">No Preference</option>
                        <option value="urban">Urban</option>
                        <option value="suburban">Suburban</option>
                        <option value="rural">Rural</option>
                      </select>
                      <ChevronDown
                        size={18}
                        style={{
                          position: 'absolute',
                          right: '0.75rem',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          pointerEvents: 'none',
                          color: 'var(--text-mid)'
                        }}
                      />
                    </div>
                  </div>

                  <div className="fw-form-group">
                    <label className="fw-label">Specialty Interest</label>
                    <div style={{ position: 'relative' }}>
                      <select
                        className="fw-input"
                        value={formData.specialtyInterest}
                        onChange={(e) => handleInputChange('specialtyInterest', e.target.value)}
                        style={{ paddingRight: '2.5rem', appearance: 'none' }}
                      >
                        {SPECIALTIES.map(specialty => (
                          <option key={specialty} value={specialty}>
                            {specialty.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        size={18}
                        style={{
                          position: 'absolute',
                          right: '0.75rem',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          pointerEvents: 'none',
                          color: 'var(--text-mid)'
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Schools & Location */}
              <div className="fw-card" style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem', marginTop: 0 }}>
                  Schools & Personal Location
                </h3>

                <div className="fw-form-group" style={{ marginBottom: '1rem' }}>
                  <label className="fw-label">Schools to Exclude</label>
                  <input
                    type="text"
                    className="fw-input"
                    value={formData.schoolsToExclude}
                    onChange={(e) => handleInputChange('schoolsToExclude', e.target.value)}
                    placeholder="School 1, School 2, School 3..."
                  />
                  <p className="fw-note">Comma-separated school names</p>
                </div>

                <div className="fw-form-group" style={{ marginBottom: '1rem' }}>
                  <label className="fw-label">Manually Interested Schools</label>
                  <textarea
                    className="fw-input"
                    value={formData.interestedSchools}
                    onChange={(e) => handleInputChange('interestedSchools', e.target.value)}
                    placeholder="School 1, School 2, School 3..."
                    style={{ minHeight: '80px', fontFamily: 'inherit', resize: 'vertical' }}
                  />
                  <p className="fw-note">Comma-separated school names</p>
                </div>

                <div className="fw-form-group">
                  <label className="fw-label">Family/Support Location</label>
                  <input
                    type="text"
                    className="fw-input"
                    value={formData.familyLocation}
                    onChange={(e) => handleInputChange('familyLocation', e.target.value)}
                    placeholder="City, State or region"
                  />
                </div>
              </div>

              {/* Navigation */}
              <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
                <button
                  onClick={handleBack}
                  className="fw-btn fw-btn-ghost"
                  style={{ flex: 1 }}
                >
                  Back
                </button>
                <button
                  onClick={handleSubmit}
                  className="fw-btn fw-btn-gold"
                  style={{ flex: 1 }}
                >
                  Generate Recommendations
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
