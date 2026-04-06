import { useState, useMemo } from 'react';
import { usePortal } from '../../app/providers/PortalProvider';

const SAMPLE_QUESTIONS = {
  whyDentistry: [
    'Why do you want to become a dentist?',
    'Tell us about a meaningful dental experience that influenced your decision.',
    'How do you plan to contribute to the field of dentistry?',
    'Describe your understanding of what a dentist does on a daily basis.',
  ],
  ethical: [
    'What would you do if you discovered a colleague was not maintaining patient confidentiality?',
    'A patient refuses treatment for a serious condition due to cost. How do you handle this?',
    'Describe an ethical dilemma you\'ve faced and how you resolved it.',
    'How do you balance patient autonomy with your professional recommendations?',
  ],
  personal: [
    'Tell us about a challenge you\'ve overcome.',
    'Describe a time you had to work with someone you didn\'t initially get along with.',
    'What are your greatest strengths and weaknesses?',
    'How do you handle stress and pressure?',
  ],
  schoolSpecific: [
    'Why are you interested in our dental school specifically?',
    'What aspects of our school\'s mission resonate with you?',
  ],
};

const PREP_CHECKLIST_ITEMS = [
  'Research the school\'s mission and values',
  'Prepare "Why this school?" answer',
  'Practice common dental school interview questions',
  'Review your application materials',
  'Prepare questions to ask the interviewer',
  'Plan logistics (travel, attire, timing)',
  'Mock interview completed?',
  'Post-interview thank you sent?',
];

export function SarahInterviewPrepPage() {
  const {
    students,
    sarahStudentIds,
    applications,
    saveApplication,
  } = usePortal();

  const sarahStudents = useMemo(
    () => students.filter(s => sarahStudentIds.includes(s.id)),
    [students, sarahStudentIds],
  );

  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [showAddInterview, setShowAddInterview] = useState(false);
  const [openQBank, setOpenQBank] = useState(null);
  const [expandedSchools, setExpandedSchools] = useState({});
  const [interviewForm, setInterviewForm] = useState({
    schoolName: '',
    interviewDate: '',
    interviewType: 'Traditional',
    notes: '',
  });

  const selectedStudent = useMemo(
    () => sarahStudents.find(s => s.id === selectedStudentId),
    [sarahStudents, selectedStudentId],
  );

  const studentInterviews = useMemo(() => {
    if (!selectedStudentId) return [];
    return (applications || []).filter(app => app.studentId === selectedStudentId);
  }, [applications, selectedStudentId]);

  const handleAddInterview = () => {
    if (!selectedStudentId || !interviewForm.schoolName.trim() || !interviewForm.interviewDate) {
      return;
    }

    saveApplication({
      id: `APP-${Date.now()}`,
      studentId: selectedStudentId,
      schoolName: interviewForm.schoolName,
      interviewDate: interviewForm.interviewDate,
      interviewType: interviewForm.interviewType,
      status: 'Scheduled',
      notes: interviewForm.notes,
      prepChecklist: PREP_CHECKLIST_ITEMS.reduce((acc, item) => {
        acc[item] = false;
        return acc;
      }, {}),
      reflection: {},
    });

    setInterviewForm({
      schoolName: '',
      interviewDate: '',
      interviewType: 'Traditional',
      notes: '',
    });
    setShowAddInterview(false);
  };

  const handleChecklistToggle = (interview, item) => {
    const newChecklist = { ...interview.prepChecklist };
    newChecklist[item] = !newChecklist[item];

    saveApplication({
      ...interview,
      prepChecklist: newChecklist,
    });
  };

  const toggleSchool = (schoolName) => {
    setExpandedSchools({
      ...expandedSchools,
      [schoolName]: !expandedSchools[schoolName],
    });
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getStatusColor = (status) => {
    if (status === 'Completed') return 'fw-badge-success';
    if (status === 'Scheduled') return 'fw-badge-warning';
    return 'fw-badge-info';
  };

  const getDateStatus = (dateStr) => {
    const date = new Date(dateStr);
    const today = new Date();
    return date < today ? 'past' : 'upcoming';
  };

  return (
    <div className="fw-page">
      {/* Header */}
      <div className="fw-label">Interview Preparation</div>
      <h1 className="fw-title">Interview <em>Prep</em></h1>
      <p className="fw-subtitle">Prepare students for dental school interviews with structured practice and tracking.</p>

      {/* Student Selector */}
      <div className="fw-form-group">
        <label className="fw-label">Select Student</label>
        <select
          className="fw-input"
          value={selectedStudentId}
          onChange={(e) => {
            setSelectedStudentId(e.target.value);
            setShowAddInterview(false);
          }}
        >
          <option value="">— Choose a student —</option>
          {sarahStudents.map(student => (
            <option key={student.id} value={student.id}>{student.name}</option>
          ))}
        </select>
      </div>

      {selectedStudent && (
        <>
          {/* Interview Tracker Section */}
          <div style={{ marginTop: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 className="fw-subtitle">Interview Invitations</h2>
              <button
                className="fw-btn fw-btn-gold"
                onClick={() => setShowAddInterview(!showAddInterview)}
              >
                {showAddInterview ? '✕ Cancel' : '+ Add Interview'}
              </button>
            </div>

            {/* Add Interview Form */}
            {showAddInterview && (
              <div className="fw-card" style={{ marginBottom: '1.5rem', padding: '1.5rem' }}>
                <h3 style={{ marginTop: 0, marginBottom: '1rem', fontSize: '0.95rem', fontWeight: 600 }}>New Interview</h3>
                <div className="fw-form-group">
                  <label className="fw-label">School Name</label>
                  <input
                    type="text"
                    className="fw-input"
                    placeholder="e.g., University of California School of Dentistry"
                    value={interviewForm.schoolName}
                    onChange={(e) => setInterviewForm({ ...interviewForm, schoolName: e.target.value })}
                  />
                </div>
                <div className="fw-form-group">
                  <label className="fw-label">Interview Date</label>
                  <input
                    type="date"
                    className="fw-input"
                    value={interviewForm.interviewDate}
                    onChange={(e) => setInterviewForm({ ...interviewForm, interviewDate: e.target.value })}
                  />
                </div>
                <div className="fw-form-group">
                  <label className="fw-label">Interview Type</label>
                  <select
                    className="fw-input"
                    value={interviewForm.interviewType}
                    onChange={(e) => setInterviewForm({ ...interviewForm, interviewType: e.target.value })}
                  >
                    <option>Traditional</option>
                    <option>MMI</option>
                    <option>Panel</option>
                    <option>Virtual</option>
                  </select>
                </div>
                <div className="fw-form-group">
                  <label className="fw-label">Notes</label>
                  <textarea
                    className="fw-input"
                    placeholder="Any special notes or instructions..."
                    rows={3}
                    value={interviewForm.notes}
                    onChange={(e) => setInterviewForm({ ...interviewForm, notes: e.target.value })}
                  />
                </div>
                <button
                  className="fw-btn fw-btn-gold"
                  onClick={handleAddInterview}
                >
                  Add Interview
                </button>
              </div>
            )}

            {/* Interview List */}
            {studentInterviews.length > 0 ? (
              <div style={{ display: 'grid', gap: '1rem' }}>
                {studentInterviews.map(interview => (
                  <div key={interview.id} className={`fw-card ${getDateStatus(interview.interviewDate) === 'past' ? '' : ''}`}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                      <div>
                        <h3 style={{ margin: '0 0 0.4rem 0', fontSize: '1rem' }}>{interview.schoolName}</h3>
                        <div style={{ fontSize: '0.85rem', color: 'var(--fw-hint)' }}>
                          {formatDate(interview.interviewDate)} · {interview.interviewType}
                        </div>
                      </div>
                      <span className={`fw-badge ${getStatusColor(interview.status)}`}>
                        {interview.status}
                      </span>
                    </div>

                    {interview.notes && (
                      <div style={{ fontSize: '0.85rem', marginBottom: '1rem', padding: '0.5rem', backgroundColor: 'var(--fw-bg-alt)', borderRadius: '4px' }}>
                        {interview.notes}
                      </div>
                    )}

                    <button
                      className="fw-accordion-header"
                      onClick={() => toggleSchool(interview.schoolName)}
                      style={{ width: '100%', textAlign: 'left', padding: '0.5rem 0', fontSize: '0.85rem', color: 'var(--fw-accent)' }}
                    >
                      {expandedSchools[interview.schoolName] ? '▼' : '▶'} {expandedSchools[interview.schoolName] ? 'Hide' : 'Show'} prep checklist
                    </button>

                    {expandedSchools[interview.schoolName] && (
                      <div className="fw-accordion-body">
                        <ul style={{ listStyle: 'none', padding: '1rem 0 0 0', margin: 0 }}>
                          {PREP_CHECKLIST_ITEMS.map((item, idx) => (
                            <li key={idx} style={{ paddingBottom: '0.6rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                              <input
                                type="checkbox"
                                className="fw-cbox"
                                checked={interview.prepChecklist?.[item] || false}
                                onChange={() => handleChecklistToggle(interview, item)}
                              />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="fw-note">
                <strong>No interviews scheduled yet.</strong> Add an interview invitation to get started with prep tracking.
              </div>
            )}
          </div>

          {/* Question Bank Section */}
          <div style={{ marginTop: '2rem' }}>
            <h2 className="fw-subtitle" style={{ marginBottom: '1rem' }}>Question Bank</h2>

            {/* Why Dentistry Questions */}
            <div className="fw-accordion">
              <button className="fw-accordion-header" onClick={() => setOpenQBank(openQBank === 'why' ? null : 'why')}>
                {openQBank === 'why' ? '▼' : '▶'} "Why Dentistry?" Questions
              </button>
              <div className={`fw-accordion-body${openQBank === 'why' ? ' open' : ''}`}>
                <ul style={{ listStyle: 'none', padding: '1rem 0', margin: 0 }}>
                  {SAMPLE_QUESTIONS.whyDentistry.map((q, idx) => (
                    <li key={idx} style={{ paddingBottom: '0.8rem', color: 'var(--fw-text)' }}>
                      <strong>Q:</strong> {q}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Ethical Scenario Questions */}
            <div className="fw-accordion" style={{ marginTop: '0.5rem' }}>
              <button className="fw-accordion-header" onClick={() => setOpenQBank(openQBank === 'ethical' ? null : 'ethical')}>
                {openQBank === 'ethical' ? '▼' : '▶'} Ethical Scenarios
              </button>
              <div className={`fw-accordion-body${openQBank === 'ethical' ? ' open' : ''}`}>
                <ul style={{ listStyle: 'none', padding: '1rem 0', margin: 0 }}>
                  {SAMPLE_QUESTIONS.ethical.map((q, idx) => (
                    <li key={idx} style={{ paddingBottom: '0.8rem', color: 'var(--fw-text)' }}>
                      <strong>Q:</strong> {q}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Personal/Behavioral Questions */}
            <div className="fw-accordion" style={{ marginTop: '0.5rem' }}>
              <button className="fw-accordion-header" onClick={() => setOpenQBank(openQBank === 'personal' ? null : 'personal')}>
                {openQBank === 'personal' ? '▼' : '▶'} Personal & Behavioral
              </button>
              <div className={`fw-accordion-body${openQBank === 'personal' ? ' open' : ''}`}>
                <ul style={{ listStyle: 'none', padding: '1rem 0', margin: 0 }}>
                  {SAMPLE_QUESTIONS.personal.map((q, idx) => (
                    <li key={idx} style={{ paddingBottom: '0.8rem', color: 'var(--fw-text)' }}>
                      <strong>Q:</strong> {q}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* School-Specific Questions */}
            <div className="fw-accordion" style={{ marginTop: '0.5rem' }}>
              <button className="fw-accordion-header" onClick={() => setOpenQBank(openQBank === 'school' ? null : 'school')}>
                {openQBank === 'school' ? '▼' : '▶'} School-Specific Questions
              </button>
              <div className={`fw-accordion-body${openQBank === 'school' ? ' open' : ''}`}>
                <ul style={{ listStyle: 'none', padding: '1rem 0', margin: 0 }}>
                  {SAMPLE_QUESTIONS.schoolSpecific.map((q, idx) => (
                    <li key={idx} style={{ paddingBottom: '0.8rem', color: 'var(--fw-text)' }}>
                      <strong>Q:</strong> {q}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Post-Interview Reflection Section */}
          <div style={{ marginTop: '2rem' }}>
            <h2 className="fw-subtitle" style={{ marginBottom: '1rem' }}>Post-Interview Reflections</h2>
            {studentInterviews.length > 0 ? (
              <div className="fw-note">
                <strong>Pro tip:</strong> After completing an interview, use the accordion above to expand its prep checklist and note what went well. This helps track interview performance patterns.
              </div>
            ) : (
              <div className="fw-note">
                <strong>No interviews logged yet.</strong> Once interviews are scheduled, you can track reflections and follow-ups here.
              </div>
            )}
          </div>
        </>
      )}

      {!selectedStudent && sarahStudents.length > 0 && (
        <div className="fw-note">
          <strong>Select a student above</strong> to view and manage their interview preparation.
        </div>
      )}

      {sarahStudents.length === 0 && (
        <div className="fw-note">
          <strong>No students in your roster yet.</strong> Students will appear in the selector once they are assigned to you.
        </div>
      )}
    </div>
  );
}
