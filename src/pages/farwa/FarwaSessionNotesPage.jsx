import { useState, useMemo, useCallback } from 'react';
import { usePortal } from '../../app/providers/PortalProvider';

export function FarwaSessionNotesPage() {
  const { students, farwaStudentIds, coachSessionNotes, saveCoachSessionNote, updateCoachSessionNote } = usePortal();
  const [openAccordion, setOpenAccordion] = useState(null);

  // Get farwa students
  const farwaStudents = useMemo(() => {
    return students.filter(s => farwaStudentIds.includes(s.id));
  }, [students, farwaStudentIds]);

  // Get notes for a student
  const getNotes = useCallback((studentId) => {
    const note = coachSessionNotes.find(n => n.studentId === studentId);
    if (!note) {
      return {
        _id: null,
        studentId,
        date: '',
        workedOn: '',
        feedback: '',
        deliverable: '',
        flagToThomas: ''
      };
    }
    return note;
  }, [coachSessionNotes]);

  // Update a note field
  const updateNote = useCallback((studentId, field, value) => {
    const note = coachSessionNotes.find(n => n.studentId === studentId);

    if (!note) {
      // Create new note if it doesn't exist
      saveCoachSessionNote({
        studentId,
        date: field === 'date' ? value : '',
        workedOn: field === 'workedOn' ? value : '',
        feedback: field === 'feedback' ? value : '',
        deliverable: field === 'deliverable' ? value : '',
        flagToThomas: field === 'flagToThomas' ? value : ''
      });
    } else {
      // Update existing note
      updateCoachSessionNote(note._id, { [field]: value });
    }
  }, [coachSessionNotes, saveCoachSessionNote, updateCoachSessionNote]);

  const toggleAccordion = (studentId) => {
    setOpenAccordion(openAccordion === studentId ? null : studentId);
  };

  return (
    <div className="fw-page">
      <div className="fw-label">Section 05</div>
      <h1 className="fw-title">Session <em>Notes</em></h1>
      <p className="fw-subtitle">
        Log after every call. One entry per session...
      </p>

      {/* Pre-session Checklist */}
      <div className="fw-card">
        <div className="fw-card-label">Pre-Session Checklist</div>
        <ul className="fw-checklist">
          <li>
            <input type="checkbox" />
            <span>Student submitted a draft or update before the session</span>
          </li>
          <li>
            <input type="checkbox" />
            <span>You've read it and have specific feedback ready</span>
          </li>
          <li>
            <input type="checkbox" />
            <span>You know their current cycle stage (check App Cycle Tracker)</span>
          </li>
          <li>
            <input type="checkbox" />
            <span>You know what their deliverable was from last session</span>
          </li>
          <li>
            <input type="checkbox" />
            <span>One clear thing to accomplish this session</span>
          </li>
        </ul>
      </div>

      {/* Per-student Accordions */}
      {farwaStudents.map(student => {
        const notes = getNotes(student.id);
        const isOpen = openAccordion === student.id;

        return (
          <div key={student.id} className="fw-accordion">
            <button
              onClick={() => toggleAccordion(student.id)}
              className="fw-accordion-header"
              type="button"
            >
              <span>{student.name} — Session Notes</span>
              <span className="fw-accordion-icon">{isOpen ? '−' : '+'}</span>
            </button>

            {isOpen && (
              <div className="fw-accordion-body open">
                <div className="fw-accordion-row">
                  <div className="fw-accordion-key">Date</div>
                  <div className="fw-accordion-val">
                    <input
                      type="date"
                      value={notes.date}
                      onChange={(e) => updateNote(student.id, 'date', e.target.value)}
                      className="fw-input"
                      style={{ width: '100%', maxWidth: '180px' }}
                    />
                  </div>
                </div>

                <div className="fw-accordion-row">
                  <div className="fw-accordion-key">Worked on</div>
                  <div className="fw-accordion-val">
                    <textarea
                      value={notes.workedOn}
                      onChange={(e) => updateNote(student.id, 'workedOn', e.target.value)}
                      className="fw-notes-area"
                      placeholder="What did you work on together?"
                    />
                  </div>
                </div>

                <div className="fw-accordion-row">
                  <div className="fw-accordion-key">Key feedback</div>
                  <div className="fw-accordion-val">
                    <textarea
                      value={notes.feedback}
                      onChange={(e) => updateNote(student.id, 'feedback', e.target.value)}
                      className="fw-notes-area"
                      placeholder="Main points you emphasized..."
                    />
                  </div>
                </div>

                <div className="fw-accordion-row">
                  <div className="fw-accordion-key">Next deliverable</div>
                  <div className="fw-accordion-val">
                    <textarea
                      value={notes.deliverable}
                      onChange={(e) => updateNote(student.id, 'deliverable', e.target.value)}
                      className="fw-notes-area"
                      placeholder="What should they complete before next session?"
                    />
                  </div>
                </div>

                <div className="fw-accordion-row">
                  <div className="fw-accordion-key">Flag to Thomas</div>
                  <div className="fw-accordion-val">
                    <textarea
                      value={notes.flagToThomas}
                      onChange={(e) => updateNote(student.id, 'flagToThomas', e.target.value)}
                      className="fw-notes-area"
                      placeholder="Any concerns or updates Thomas should know..."
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
