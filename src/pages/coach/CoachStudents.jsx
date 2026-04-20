import { useMemo, useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Plus, UserPlus, Users } from 'lucide-react';
import { PageShell } from '../../components/common/PageShell';
import { usePortalWithToast } from '../../hooks/usePortalWithToast';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { EmptyState } from '../../components/EmptyState';
import { sanitize, isValidEmail, clampLength } from '../../utils/validation';
import { STUDENT_PROGRAM_OPTIONS, normalizeStudentProgram } from '../../data/packageOptions';

const PHASES = ['Foundation', 'Practice', 'Peak', 'Test Week', 'Review'];

function AddStudentModal({ onClose, onSubmit, existingStudents = [] }) {
  const modalRef = useRef(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    testDate: '',
    program: 'DAT Complete',
    phase: 'Foundation',
    coach: 'Thomas',
    totalPackageHours: 20,
    packagePrice: '',
    weeklyCommitmentHours: 15,
    installmentCount: '',
    installmentAmount: '',
    nextInstallmentDate: '',
  });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Focus trap effect
  useEffect(() => {
    const modal = modalRef.current;
    if (!modal) return;

    // Find all focusable elements
    const focusableSelector = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
    const focusableElements = Array.from(modal.querySelectorAll(focusableSelector));

    if (focusableElements.length === 0) return;

    // Auto-focus first focusable element
    focusableElements[0].focus();

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }

      if (e.key !== 'Tab') return;

      const activeElement = document.activeElement;
      const focusedIndex = focusableElements.indexOf(activeElement);

      if (e.shiftKey) {
        // Shift + Tab: move focus backward
        e.preventDefault();
        const prevIndex = focusedIndex <= 0 ? focusableElements.length - 1 : focusedIndex - 1;
        (focusableElements[prevIndex]).focus();
      } else {
        // Tab: move focus forward
        e.preventDefault();
        const nextIndex = focusedIndex >= focusableElements.length - 1 ? 0 : focusedIndex + 1;
        (focusableElements[nextIndex]).focus();
      }
    };

    modal.addEventListener('keydown', handleKeyDown);

    return () => {
      modal.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    // Clear field error when user starts typing
    if (fieldErrors[field]) {
      setFieldErrors((current) => {
        const updated = { ...current };
        delete updated[field];
        return updated;
      });
    }
    setError('');
  }

  function validatePhone(phone) {
    // Allow digits, dashes, spaces, and parentheses
    return /^[\d\s\-()]*$/.test(phone) && phone.trim().length >= 10;
  }

  async function handleSubmit() {
    setSubmitting(true);
    setError('');
    setFieldErrors({});

    const newErrors = {};

    // Validate name
    if (!form.name.trim()) {
      newErrors.name = 'Name is required';
    } else if (form.name.trim().length < 2) {
      newErrors.name = 'Name must be at least 2 characters';
    }

    // Validate email
    if (!form.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!isValidEmail(form.email.trim())) {
      newErrors.email = 'Please enter a valid email address';
    } else if (existingStudents.some((student) => student.email.toLowerCase() === form.email.trim().toLowerCase())) {
      newErrors.email = 'A student with this email already exists';
    }

    // Validate phone
    if (form.phone.trim() && !validatePhone(form.phone)) {
      newErrors.phone = 'Phone must contain only digits, dashes, spaces, or parentheses (min 10 chars)';
    }

    // Validate password
    if (!form.password) {
      newErrors.password = 'Password is required';
    } else if (form.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    if ((Number(form.packagePrice) || 0) <= 0) {
      newErrors.packagePrice = 'Package total is required';
    }

    if (Object.keys(newErrors).length > 0) {
      setFieldErrors(newErrors);
      setSubmitting(false);
      return;
    }

    // Sanitize inputs before submission
    const sanitizedForm = {
      ...form,
      name: sanitize(clampLength(form.name.trim(), 100)),
      email: sanitize(form.email.trim()),
      phone: sanitize(clampLength(form.phone.trim(), 20)),
      program: normalizeStudentProgram(form.program),
    };

    const result = await onSubmit(sanitizedForm);
    setSubmitting(false);
    if (!result.success) {
      setError(result.error || 'Unable to create student.');
      return;
    }
    onClose();
  }

  return createPortal(
    <div
      onClick={(event) => event.target === event.currentTarget && onClose()}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.72)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-student-modal-title"
        style={{
          width: '100%',
          maxWidth: 520,
          borderRadius: 18,
          background: 'var(--bg-panel)',
          border: '1px solid var(--border)',
          padding: 28,
        }}
      >
        <div id="add-student-modal-title" style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-hi)', marginBottom: 6 }}>
          Create Student
        </div>
        <div style={{ fontSize: 13, color: 'var(--text-lo)', marginBottom: 20 }}>
          This creates the student record and login. Everything else can be added manually afterward.
        </div>

        <div style={{ display: 'grid', gap: 14 }}>
          <div>
            <label className="form-label">Name</label>
            <input className="form-input" autoComplete="off" value={form.name} onChange={(event) => update('name', event.target.value)} />
            {fieldErrors.name && <div style={{ fontSize: 12, color: '#ef4444', marginTop: 4 }}>{fieldErrors.name}</div>}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label className="form-label">Email</label>
              <input className="form-input" type="email" autoComplete="off" value={form.email} onChange={(event) => update('email', event.target.value)} />
              {fieldErrors.email && <div style={{ fontSize: 12, color: '#ef4444', marginTop: 4 }}>{fieldErrors.email}</div>}
            </div>
            <div>
              <label className="form-label">Phone</label>
              <input className="form-input" autoComplete="off" value={form.phone} onChange={(event) => update('phone', event.target.value)} />
              {fieldErrors.phone && <div style={{ fontSize: 12, color: '#ef4444', marginTop: 4 }}>{fieldErrors.phone}</div>}
            </div>
          </div>

          <div>
            <label className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <input
                className="form-input"
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={(event) => update('password', event.target.value)}
                style={{ paddingRight: 42 }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                style={{
                  position: 'absolute',
                  right: 8,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  border: 'none',
                  background: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {fieldErrors.password && <div style={{ fontSize: 12, color: '#ef4444', marginTop: 4 }}>{fieldErrors.password}</div>}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
            <div>
              <label className="form-label">Test Date</label>
              <input className="form-input" type="date" value={form.testDate} onChange={(event) => update('testDate', event.target.value)} />
            </div>
            <div>
              <label className="form-label">Program</label>
              <select className="form-select" value={form.program} onChange={(event) => update('program', event.target.value)}>
                {STUDENT_PROGRAM_OPTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Phase</label>
              <select className="form-select" value={form.phase} onChange={(event) => update('phase', event.target.value)}>
                {PHASES.map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Assigned Coach</label>
              <select className="form-select" value={form.coach} onChange={(event) => update('coach', event.target.value)}>
                <option value="Thomas">Thomas</option>
                <option value="Farwa">Farwa</option>
              </select>
            </div>
          </div>

          <div>
            <label className="form-label">Total Package Hours</label>
            <input
              className="form-input"
              type="number"
              min="1"
              max="120"
              value={form.totalPackageHours}
              onChange={(event) => update('totalPackageHours', Number(event.target.value) || 20)}
            />
          </div>

          <div>
            <label className="form-label">Package Total</label>
            <input
              className="form-input"
              type="number"
              min="0"
              step="0.01"
              value={form.packagePrice}
              onChange={(event) => update('packagePrice', event.target.value)}
            />
            {fieldErrors.packagePrice && <div style={{ fontSize: 12, color: '#ef4444', marginTop: 4 }}>{fieldErrors.packagePrice}</div>}
          </div>

          <div>
            <label className="form-label">Weekly Commitment Hours</label>
            <input
              className="form-input"
              type="number"
              min="1"
              max="60"
              value={form.weeklyCommitmentHours}
              onChange={(event) => update('weeklyCommitmentHours', Number(event.target.value) || 15)}
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          <div>
            <label className="form-label"># of Installments</label>
            <input
              className="form-input"
              type="number"
              min="0"
              max="24"
              placeholder="e.g. 4"
              value={form.installmentCount}
              onChange={(event) => update('installmentCount', event.target.value)}
            />
          </div>
          <div>
            <label className="form-label">Installment Amount ($)</label>
            <input
              className="form-input"
              type="number"
              min="0"
              step="0.01"
              placeholder="e.g. 1000"
              value={form.installmentAmount}
              onChange={(event) => update('installmentAmount', event.target.value)}
            />
          </div>
          <div>
            <label className="form-label">Next Installment Due</label>
            <input
              className="form-input"
              type="date"
              value={form.nextInstallmentDate}
              onChange={(event) => update('nextInstallmentDate', event.target.value)}
            />
          </div>
        </div>

        {error && (
          <div style={{
            marginTop: 16,
            padding: '10px 12px',
            borderRadius: 10,
            background: 'rgba(239,68,68,0.1)',
            border: '1px solid rgba(239,68,68,0.25)',
            color: '#ef4444',
            fontSize: 12,
          }}
          >
            {error}
          </div>
        )}

        <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
          <button className="btn btn-subtle" onClick={onClose} style={{ flex: 1 }} aria-label="Close add student dialog">
            Cancel
          </button>
          <button className="btn btn-gold" onClick={handleSubmit} style={{ flex: 1 }} disabled={submitting}>
            {submitting ? 'Creating...' : 'Create Student'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function CoachStudents() {
  const { students, addStudent, weeklyPlans, practiceTests, mqlEntries, loading } = usePortalWithToast();
  const navigate = useNavigate();
  const [showModal, setShowModal] = useState(false);

  const roster = useMemo(() => (
    [...students].sort((left, right) => left.name.localeCompare(right.name))
  ), [students]);

  if (loading) {
    return <PageShell icon={Users} title="Students" subtitle="Create student records, then click into a student to manage plans, tests, MQL, and payments."><TableSkeleton rows={6} /></PageShell>;
  }

  return (
    <PageShell
      icon={Users}
      title="Students"
      subtitle="Create student records, then click into a student to manage plans, tests, MQL, and payments."
      actions={
        <button className="btn btn-gold" onClick={() => setShowModal(true)}>
          <UserPlus size={16} /> Add Student
        </button>
      }
    >

      <div style={{ display: 'grid', gap: 12 }}>
        {roster.length === 0 ? (
          <EmptyState
            title="No students yet"
            subtitle="Use the Add Student page to onboard your first student."
            action={{ label: 'Add Student', onClick: () => setShowModal(true) }}
          />
        ) : (
          roster.map((student) => {
            const studentPlans = Object.values(weeklyPlans || {}).filter((plan) => plan.studentId === student.id);
            const studentTests = practiceTests.filter((test) => test.studentId === student.id);
            const studentMql = mqlEntries.filter((entry) => entry.studentId === student.id);

            return (
              <button
                key={student.id}
                type="button"
                onClick={() => navigate(`/coach/students/${student.id}`)}
                style={{
                  width: '100%',
                  padding: '18px 20px',
                  borderRadius: 16,
                  border: '1px solid var(--border)',
                  background: 'var(--bg-panel)',
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr auto', gap: 16, alignItems: 'center' }}>
                  <div style={{
                    width: 46,
                    height: 46,
                    borderRadius: '50%',
                    background: `${student.color}20`,
                    border: `1px solid ${student.color}50`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: student.color,
                    fontWeight: 700,
                  }}
                  >
                    {student.initials}
                  </div>

                  <div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-hi)', marginBottom: 4 }}>
                      {student.name}
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                      <span className="tag tag-muted">{student.id}</span>
                      <span className="tag tag-gold">{student.program || 'DAT Coaching'}</span>
                      <span className={`tag ${student.status === 'Active' ? 'tag-success' : 'tag-muted'}`}>{student.status}</span>
                      {student.coach && student.coach !== 'Thomas' && (
                        <span className="tag" style={{ background: 'var(--purple-bg, #f3e8ff)', color: 'var(--purple, #7c3aed)', border: '1px solid var(--purple-border, #ddd6fe)' }}>
                          {student.coach}
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', fontSize: 12, color: 'var(--text-lo)' }}>
                      <span>{studentPlans.length} plans</span>
                      <span>{studentTests.length} practice tests</span>
                      <span>{studentMql.length} MQL entries</span>
                      <span>Balance: ${Number(student.remainingBalance || 0).toFixed(2)}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--gold)' }}>
                    <Plus size={16} style={{ opacity: 0 }} />
                    <span style={{ fontSize: 12, fontWeight: 700 }}>Open</span>
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>

      {showModal && (
        <AddStudentModal
          onClose={() => setShowModal(false)}
          onSubmit={addStudent}
          existingStudents={students}
        />
      )}
    </PageShell>
  );
}
