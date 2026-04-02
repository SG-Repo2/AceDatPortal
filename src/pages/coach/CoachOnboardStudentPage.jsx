import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserPlus, ArrowLeft } from 'lucide-react';
import { usePortal } from '../../app/providers/PortalProvider';
import { useToast } from '../../components/Toast';
import { STUDENT_PROGRAM_OPTIONS, normalizeStudentProgram } from '../../data/packageOptions';
import { PageShell } from '../../components/common/PageShell';

export function CoachOnboardStudentPage() {
  const navigate = useNavigate();
  const { addStudent } = usePortal();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: 'AceDat2026!',
    phone: '',
    coach: 'Thomas',
    program: 'DAT Complete',
    phase: 'Foundation',
    testDate: '',
    totalPackageHours: 20,
    packagePrice: '',
    weeklyCommitmentHours: 15,
    installmentCount: '',
    installmentAmount: '',
    nextInstallmentDate: '',
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate required fields
    if (!formData.name || !formData.email || !formData.password) {
      showToast('Please fill in all required fields', 'error');
      return;
    }
    if ((Number(formData.packagePrice) || 0) <= 0) {
      showToast('Enter the student package total so remaining balance can be tracked.', 'error');
      return;
    }

    setLoading(true);
    try {
      const result = await addStudent({
        name: formData.name,
        email: formData.email,
        password: formData.password,
        phone: formData.phone || undefined,
        coach: formData.coach,
        program: normalizeStudentProgram(formData.program),
        phase: formData.phase,
        testDate: formData.testDate || undefined,
        totalPackageHours: parseInt(formData.totalPackageHours, 10),
        packagePrice: Number(formData.packagePrice) || 0,
        weeklyCommitmentHours: parseInt(formData.weeklyCommitmentHours, 10),
        installmentCount: Number(formData.installmentCount) || 0,
        installmentAmount: Number(formData.installmentAmount) || 0,
        nextInstallmentDate: formData.nextInstallmentDate || '',
      });

      if (result.error) {
        showToast(result.error, 'error');
      } else {
        showToast('Student added successfully!', 'success');
        // Reset form
        setFormData({
          name: '',
          email: '',
          password: 'AceDat2026!',
          phone: '',
          coach: 'Thomas',
          program: 'DAT Complete',
          phase: 'Foundation',
          testDate: '',
          totalPackageHours: 20,
          packagePrice: '',
          weeklyCommitmentHours: 15,
          installmentCount: '',
          installmentAmount: '',
          nextInstallmentDate: '',
        });
        // Navigate to students list
        navigate('/coach/students');
      }
    } catch (err) {
      showToast(err.message || 'Failed to add student', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageShell
      icon={UserPlus}
      title="Add New Student"
      subtitle="Create a new student account and assign them to a coach"
    >
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>

        {/* Form Card */}
        <form
          onSubmit={handleSubmit}
          style={{
            backgroundColor: 'var(--card-bg)',
            border: '1px solid var(--border)',
            borderRadius: '0.75rem',
            padding: '2rem',
          }}
        >
          {/* Name & Email Row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1.5rem', marginBottom: '1.5rem' }}>
            <div>
              <label
                htmlFor="name"
                style={{
                  display: 'block',
                  color: 'var(--text-lo)',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: '0.5rem',
                }}
              >
                Full Name <span style={{ color: 'var(--error)' }}>*</span>
              </label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="John Doe"
                style={{
                  backgroundColor: 'var(--bg-dark)',
                  color: 'var(--text-hi)',
                  border: '1px solid var(--border)',
                  borderRadius: '0.5rem',
                  padding: '0.75rem 1rem',
                  width: '100%',
                  fontSize: '0.875rem',
                  fontFamily: 'inherit',
                }}
              />
            </div>

            <div>
              <label
                htmlFor="email"
                style={{
                  display: 'block',
                  color: 'var(--text-lo)',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: '0.5rem',
                }}
              >
                Email <span style={{ color: 'var(--error)' }}>*</span>
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="student@example.com"
                style={{
                  backgroundColor: 'var(--bg-dark)',
                  color: 'var(--text-hi)',
                  border: '1px solid var(--border)',
                  borderRadius: '0.5rem',
                  padding: '0.75rem 1rem',
                  width: '100%',
                  fontSize: '0.875rem',
                  fontFamily: 'inherit',
                }}
              />
            </div>
          </div>

          {/* Password & Phone Row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1.5rem', marginBottom: '1.5rem' }}>
            <div>
              <label
                htmlFor="password"
                style={{
                  display: 'block',
                  color: 'var(--text-lo)',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: '0.5rem',
                }}
              >
                Password <span style={{ color: 'var(--error)' }}>*</span>
              </label>
              <input
                type="password"
                id="password"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                style={{
                  backgroundColor: 'var(--bg-dark)',
                  color: 'var(--text-hi)',
                  border: '1px solid var(--border)',
                  borderRadius: '0.5rem',
                  padding: '0.75rem 1rem',
                  width: '100%',
                  fontSize: '0.875rem',
                  fontFamily: 'inherit',
                }}
              />
            </div>

            <div>
              <label
                htmlFor="phone"
                style={{
                  display: 'block',
                  color: 'var(--text-lo)',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: '0.5rem',
                }}
              >
                Phone Number
              </label>
              <input
                type="tel"
                id="phone"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                placeholder="(555) 123-4567"
                style={{
                  backgroundColor: 'var(--bg-dark)',
                  color: 'var(--text-hi)',
                  border: '1px solid var(--border)',
                  borderRadius: '0.5rem',
                  padding: '0.75rem 1rem',
                  width: '100%',
                  fontSize: '0.875rem',
                  fontFamily: 'inherit',
                }}
              />
            </div>
          </div>

          {/* Coach & Program Row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1.5rem', marginBottom: '1.5rem' }}>
            <div>
              <label
                htmlFor="coach"
                style={{
                  display: 'block',
                  color: 'var(--text-lo)',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: '0.5rem',
                }}
              >
                Coach Assignment
              </label>
              <select
                id="coach"
                name="coach"
                value={formData.coach}
                onChange={handleInputChange}
                style={{
                  backgroundColor: 'var(--bg-dark)',
                  color: 'var(--text-hi)',
                  border: '1px solid var(--border)',
                  borderRadius: '0.5rem',
                  padding: '0.75rem 1rem',
                  width: '100%',
                  fontSize: '0.875rem',
                  fontFamily: 'inherit',
                  cursor: 'pointer',
                }}
              >
                <option value="Thomas">Thomas</option>
                <option value="Farwa">Farwa</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="program"
                style={{
                  display: 'block',
                  color: 'var(--text-lo)',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: '0.5rem',
                }}
              >
                Program
              </label>
              <select
                id="program"
                name="program"
                value={formData.program}
                onChange={handleInputChange}
                style={{
                  backgroundColor: 'var(--bg-dark)',
                  color: 'var(--text-hi)',
                  border: '1px solid var(--border)',
                  borderRadius: '0.5rem',
                  padding: '0.75rem 1rem',
                  width: '100%',
                  fontSize: '0.875rem',
                  fontFamily: 'inherit',
                  cursor: 'pointer',
                }}
              >
                {STUDENT_PROGRAM_OPTIONS.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Phase & Test Date Row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1.5rem', marginBottom: '1.5rem' }}>
            <div>
              <label
                htmlFor="phase"
                style={{
                  display: 'block',
                  color: 'var(--text-lo)',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: '0.5rem',
                }}
              >
                Phase
              </label>
              <select
                id="phase"
                name="phase"
                value={formData.phase}
                onChange={handleInputChange}
                style={{
                  backgroundColor: 'var(--bg-dark)',
                  color: 'var(--text-hi)',
                  border: '1px solid var(--border)',
                  borderRadius: '0.5rem',
                  padding: '0.75rem 1rem',
                  width: '100%',
                  fontSize: '0.875rem',
                  fontFamily: 'inherit',
                  cursor: 'pointer',
                }}
              >
                <option value="Foundation">Foundation</option>
                <option value="Building">Building</option>
                <option value="Mastery">Mastery</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="testDate"
                style={{
                  display: 'block',
                  color: 'var(--text-lo)',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: '0.5rem',
                }}
              >
                Test Date
              </label>
              <input
                type="date"
                id="testDate"
                name="testDate"
                value={formData.testDate}
                onChange={handleInputChange}
                style={{
                  backgroundColor: 'var(--bg-dark)',
                  color: 'var(--text-hi)',
                  border: '1px solid var(--border)',
                  borderRadius: '0.5rem',
                  padding: '0.75rem 1rem',
                  width: '100%',
                  fontSize: '0.875rem',
                  fontFamily: 'inherit',
                  cursor: 'pointer',
                }}
              />
            </div>
          </div>

          {/* Package Hours, Total, and Weekly Hours Row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5rem', marginBottom: '2rem' }}>
            <div>
              <label
                htmlFor="totalPackageHours"
                style={{
                  display: 'block',
                  color: 'var(--text-lo)',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: '0.5rem',
                }}
              >
                Total Package Hours
              </label>
              <input
                type="number"
                id="totalPackageHours"
                name="totalPackageHours"
                value={formData.totalPackageHours}
                onChange={handleInputChange}
                min="1"
                style={{
                  backgroundColor: 'var(--bg-dark)',
                  color: 'var(--text-hi)',
                  border: '1px solid var(--border)',
                  borderRadius: '0.5rem',
                  padding: '0.75rem 1rem',
                  width: '100%',
                  fontSize: '0.875rem',
                  fontFamily: 'inherit',
                }}
              />
            </div>

            <div>
              <label
                htmlFor="packagePrice"
                style={{
                  display: 'block',
                  color: 'var(--text-lo)',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: '0.5rem',
                }}
              >
                Package Total <span style={{ color: 'var(--error)' }}>*</span>
              </label>
              <input
                type="number"
                id="packagePrice"
                name="packagePrice"
                value={formData.packagePrice}
                onChange={handleInputChange}
                min="0"
                step="0.01"
                placeholder="e.g. 2500"
                style={{
                  backgroundColor: 'var(--bg-dark)',
                  color: 'var(--text-hi)',
                  border: '1px solid var(--border)',
                  borderRadius: '0.5rem',
                  padding: '0.75rem 1rem',
                  width: '100%',
                  fontSize: '0.875rem',
                  fontFamily: 'inherit',
                }}
              />
            </div>

            <div>
              <label
                htmlFor="weeklyCommitmentHours"
                style={{
                  display: 'block',
                  color: 'var(--text-lo)',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: '0.5rem',
                }}
              >
                Weekly Study Hours
              </label>
              <input
                type="number"
                id="weeklyCommitmentHours"
                name="weeklyCommitmentHours"
                value={formData.weeklyCommitmentHours}
                onChange={handleInputChange}
                min="1"
                style={{
                  backgroundColor: 'var(--bg-dark)',
                  color: 'var(--text-hi)',
                  border: '1px solid var(--border)',
                  borderRadius: '0.5rem',
                  padding: '0.75rem 1rem',
                  width: '100%',
                  fontSize: '0.875rem',
                  fontFamily: 'inherit',
                }}
              />
            </div>
          </div>

          {/* Installment Tracking */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
            <div>
              <label
                htmlFor="installmentCount"
                style={{
                  display: 'block',
                  color: 'var(--text-lo)',
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: '0.5rem',
                }}
              >
                # of Installments
              </label>
              <input
                type="number"
                id="installmentCount"
                name="installmentCount"
                value={formData.installmentCount}
                onChange={handleInputChange}
                min="0"
                max="24"
                placeholder="e.g. 4"
                style={{
                  backgroundColor: 'var(--bg-dark)',
                  color: 'var(--text-hi)',
                  border: '1px solid var(--border)',
                  borderRadius: '0.5rem',
                  padding: '0.75rem 1rem',
                  width: '100%',
                  fontSize: '0.875rem',
                  fontFamily: 'inherit',
                }}
              />
            </div>
            <div>
              <label
                htmlFor="installmentAmount"
                style={{
                  display: 'block',
                  color: 'var(--text-lo)',
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: '0.5rem',
                }}
              >
                Installment Amount
              </label>
              <input
                type="number"
                id="installmentAmount"
                name="installmentAmount"
                value={formData.installmentAmount}
                onChange={handleInputChange}
                min="0"
                step="0.01"
                placeholder="e.g. 1000"
                style={{
                  backgroundColor: 'var(--bg-dark)',
                  color: 'var(--text-hi)',
                  border: '1px solid var(--border)',
                  borderRadius: '0.5rem',
                  padding: '0.75rem 1rem',
                  width: '100%',
                  fontSize: '0.875rem',
                  fontFamily: 'inherit',
                }}
              />
            </div>
            <div>
              <label
                htmlFor="nextInstallmentDate"
                style={{
                  display: 'block',
                  color: 'var(--text-lo)',
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: '0.5rem',
                }}
              >
                Next Installment Due
              </label>
              <input
                type="date"
                id="nextInstallmentDate"
                name="nextInstallmentDate"
                value={formData.nextInstallmentDate}
                onChange={handleInputChange}
                style={{
                  backgroundColor: 'var(--bg-dark)',
                  color: 'var(--text-hi)',
                  border: '1px solid var(--border)',
                  borderRadius: '0.5rem',
                  padding: '0.75rem 1rem',
                  width: '100%',
                  fontSize: '0.875rem',
                  fontFamily: 'inherit',
                }}
              />
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary"
            style={{
              width: '100%',
              padding: '0.875rem',
              fontSize: '1rem',
              fontWeight: 700,
              opacity: loading ? 0.6 : 1,
              cursor: loading ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? 'Adding Student...' : 'Add Student'}
          </button>
        </form>
      </div>
    </PageShell>
  );
}
