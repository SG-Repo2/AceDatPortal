import { useState, useMemo } from 'react'
import { usePortal } from '../../app/providers/PortalProvider'

export function FarwaSchoolListPage() {
  const {
    students,
    farwaStudentIds,
    schoolLists,
    saveSchoolListEntry,
    updateSchoolListEntry,
    deleteSchoolListEntry,
  } = usePortal()

  const [selectedStudentId, setSelectedStudentId] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)
  const [formData, setFormData] = useState({
    schoolName: '',
    avgDat: '',
    minDat: '',
    avgGpa: '',
    essayCount: '',
    deadline: '',
    suppFee: '',
    specialNotes: '',
  })

  // Filter to Farwa's students
  const farwaStudents = useMemo(
    () => students.filter(s => farwaStudentIds?.includes(s.id)),
    [students, farwaStudentIds]
  )

  // Get selected student
  const selectedStudent = useMemo(
    () => farwaStudents.find(s => s.id === selectedStudentId),
    [farwaStudents, selectedStudentId]
  )

  // Get schools for selected student
  const studentSchools = useMemo(
    () =>
      selectedStudentId
        ? schoolLists?.filter(entry => entry.studentId === selectedStudentId) || []
        : [],
    [schoolLists, selectedStudentId]
  )

  // Calculate summary stats
  const stats = useMemo(() => {
    const total = studentSchools.length
    const completed = studentSchools.filter(s => s.appCompleted).length
    const submitted = studentSchools.filter(s => s.appSubmitted).length
    const feesRemaining = studentSchools.filter(
      s => s.suppFee && s.suppFee > 0 && !s.feePaid
    ).length

    return { total, completed, submitted, feesRemaining }
  }, [studentSchools])

  // Format date for display
  const formatDate = (dateStr) => {
    if (!dateStr) return '--'
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }

  // Check deadline urgency
  const getDeadlineClass = (deadline) => {
    if (!deadline) return ''
    const today = new Date()
    const deadlineDate = new Date(deadline)
    const daysUntil = Math.floor(
      (deadlineDate - today) / (1000 * 60 * 60 * 24)
    )

    if (daysUntil < 0) return 'fw-deadline-overdue'
    if (daysUntil <= 14) return 'fw-deadline-urgent'
    return ''
  }

  // Handle form submission
  const handleAddSchool = (e) => {
    e.preventDefault()

    saveSchoolListEntry({
      studentId: selectedStudentId,
      schoolName: formData.schoolName,
      avgDat: formData.avgDat ? parseFloat(formData.avgDat) : null,
      minDat: formData.minDat ? parseFloat(formData.minDat) : null,
      avgGpa: formData.avgGpa ? parseFloat(formData.avgGpa) : null,
      essayCount: formData.essayCount ? parseInt(formData.essayCount) : null,
      deadline: formData.deadline || '',
      appCompleted: false,
      appSubmitted: false,
      suppFee: formData.suppFee ? parseFloat(formData.suppFee) : null,
      feePaid: false,
      dateSubmitted: '',
      datePaid: '',
      specialNotes: formData.specialNotes,
    })

    // Reset form
    setFormData({
      schoolName: '',
      avgDat: '',
      minDat: '',
      avgGpa: '',
      essayCount: '',
      deadline: '',
      suppFee: '',
      specialNotes: '',
    })
    setShowAddForm(false)
  }

  // Handle form input change
  const handleFormChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  // Handle checkbox toggle
  const handleCheckboxToggle = (entry, field) => {
    updateSchoolListEntry(entry.id, {
      [field]: !entry[field],
    })
  }

  // Handle delete
  const handleDelete = (entry) => {
    if (confirm(`Delete "${entry.schoolName}" from ${selectedStudent?.name}'s list?`)) {
      deleteSchoolListEntry(entry.id)
    }
  }

  return (
    <div className="fw-page" style={{ maxWidth: '1200px' }}>
      {/* Page Title */}
      <h1 className="fw-title">
        School List <em>Builder</em>
      </h1>

      {/* Student Selector */}
      <div className="fw-form-group" style={{ marginBottom: '2rem' }}>
        <label className="fw-label">Select Student</label>
        <select
          className="fw-input"
          value={selectedStudentId}
          onChange={(e) => setSelectedStudentId(e.target.value)}
        >
          <option value="">-- Choose a student --</option>
          {farwaStudents.map(student => (
            <option key={student.id} value={student.id}>
              {student.name}
            </option>
          ))}
        </select>
      </div>

      {/* Summary Stats */}
      {selectedStudent && (
        <>
          <div className="fw-stat-row" style={{ marginBottom: '2rem' }}>
            <div className="fw-stat-card">
              <div className="fw-stat-value">{stats.total}</div>
              <div className="fw-stat-label">Total Schools</div>
            </div>
            <div className="fw-stat-card">
              <div className="fw-stat-value">{stats.completed}</div>
              <div className="fw-stat-label">Applications Completed</div>
            </div>
            <div className="fw-stat-card">
              <div className="fw-stat-value">{stats.submitted}</div>
              <div className="fw-stat-label">Applications Submitted</div>
            </div>
            <div className="fw-stat-card">
              <div className="fw-stat-value">{stats.feesRemaining}</div>
              <div className="fw-stat-label">Fees Remaining</div>
            </div>
          </div>

          {/* Add School Button */}
          <div style={{ marginBottom: '2rem' }}>
            <button
              className="fw-btn fw-btn-gold"
              onClick={() => setShowAddForm(!showAddForm)}
            >
              {showAddForm ? 'Cancel' : '+ Add School'}
            </button>
          </div>

          {/* Add School Form */}
          {showAddForm && (
            <div className="fw-card" style={{ marginBottom: '2rem', padding: '2rem' }}>
              <h3 className="fw-label" style={{ marginBottom: '1.5rem' }}>
                Add New School
              </h3>
              <form onSubmit={handleAddSchool}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
                  {/* School Name */}
                  <div className="fw-form-group">
                    <label className="fw-label">School Name *</label>
                    <input
                      type="text"
                      className="fw-input"
                      name="schoolName"
                      value={formData.schoolName}
                      onChange={handleFormChange}
                      required
                    />
                  </div>

                  {/* Average DAT */}
                  <div className="fw-form-group">
                    <label className="fw-label">Average Accepted DAT *</label>
                    <input
                      type="number"
                      className="fw-input"
                      name="avgDat"
                      step="0.1"
                      value={formData.avgDat}
                      onChange={handleFormChange}
                      required
                    />
                  </div>

                  {/* Minimum DAT */}
                  <div className="fw-form-group">
                    <label className="fw-label">Minimum DAT *</label>
                    <input
                      type="number"
                      className="fw-input"
                      name="minDat"
                      step="0.1"
                      value={formData.minDat}
                      onChange={handleFormChange}
                      required
                    />
                  </div>

                  {/* Average GPA */}
                  <div className="fw-form-group">
                    <label className="fw-label">Average Accepted GPA Last Cycle *</label>
                    <input
                      type="number"
                      className="fw-input"
                      name="avgGpa"
                      step="0.01"
                      value={formData.avgGpa}
                      onChange={handleFormChange}
                      required
                    />
                  </div>

                  {/* Essay Count */}
                  <div className="fw-form-group">
                    <label className="fw-label">Number of Extra Essay Questions *</label>
                    <input
                      type="number"
                      className="fw-input"
                      name="essayCount"
                      value={formData.essayCount}
                      onChange={handleFormChange}
                      required
                    />
                  </div>

                  {/* Deadline */}
                  <div className="fw-form-group">
                    <label className="fw-label">Submission Deadline *</label>
                    <input
                      type="date"
                      className="fw-input"
                      name="deadline"
                      value={formData.deadline}
                      onChange={handleFormChange}
                      required
                    />
                  </div>

                  {/* Supplemental Fee */}
                  <div className="fw-form-group">
                    <label className="fw-label">Supplemental Fee *</label>
                    <input
                      type="number"
                      className="fw-input"
                      name="suppFee"
                      step="0.01"
                      value={formData.suppFee}
                      onChange={handleFormChange}
                      required
                    />
                  </div>
                </div>

                {/* Special Notes */}
                <div className="fw-form-group" style={{ marginBottom: '1.5rem' }}>
                  <label className="fw-label">Special Notes</label>
                  <textarea
                    className="fw-input"
                    name="specialNotes"
                    value={formData.specialNotes}
                    onChange={handleFormChange}
                    rows="4"
                    placeholder="e.g., requires committee letter of rec, likes applicants with masters degrees"
                  />
                </div>

                {/* Form Actions */}
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <button type="submit" className="fw-btn fw-btn-gold">
                    Save School
                  </button>
                  <button
                    type="button"
                    className="fw-btn fw-btn-ghost"
                    onClick={() => setShowAddForm(false)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Schools Table */}
          {studentSchools.length > 0 ? (
            <div className="fw-table-wrap">
              <table className="fw-table">
                <thead>
                  <tr>
                    <th>School Name</th>
                    <th>Avg DAT</th>
                    <th>Min DAT</th>
                    <th>Avg GPA</th>
                    <th>Essays</th>
                    <th>Deadline</th>
                    <th>App Completed</th>
                    <th>App Submitted</th>
                    <th>Supp Fee</th>
                    <th>Fee Paid</th>
                    <th>Date Submitted</th>
                    <th>Date Paid</th>
                    <th>Notes</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {studentSchools.map(entry => (
                    <tr key={entry.id}>
                      <td className="fw-cell-primary">{entry.schoolName}</td>
                      <td>{entry.avgDat ?? '--'}</td>
                      <td>{entry.minDat ?? '--'}</td>
                      <td>{entry.avgGpa ?? '--'}</td>
                      <td>{entry.essayCount ?? '--'}</td>
                      <td className={getDeadlineClass(entry.deadline)}>
                        {formatDate(entry.deadline)}
                      </td>
                      <td>
                        <input
                          type="checkbox"
                          className="fw-cbox"
                          checked={entry.appCompleted || false}
                          onChange={() =>
                            handleCheckboxToggle(entry, 'appCompleted')
                          }
                        />
                      </td>
                      <td>
                        <input
                          type="checkbox"
                          className="fw-cbox"
                          checked={entry.appSubmitted || false}
                          onChange={() =>
                            handleCheckboxToggle(entry, 'appSubmitted')
                          }
                        />
                      </td>
                      <td>
                        {entry.suppFee
                          ? `$${entry.suppFee.toFixed(2)}`
                          : '--'}
                      </td>
                      <td>
                        <input
                          type="checkbox"
                          className="fw-cbox"
                          checked={entry.feePaid || false}
                          onChange={() =>
                            handleCheckboxToggle(entry, 'feePaid')
                          }
                        />
                      </td>
                      <td>{formatDate(entry.dateSubmitted)}</td>
                      <td>{formatDate(entry.datePaid)}</td>
                      <td className="fw-cell-truncate" title={entry.specialNotes}>
                        {entry.specialNotes ? entry.specialNotes.substring(0, 30) + (entry.specialNotes.length > 30 ? '...' : '') : '--'}
                      </td>
                      <td>
                        <button
                          className="fw-btn fw-btn-ghost"
                          onClick={() => handleDelete(entry)}
                          style={{ fontSize: '0.875rem', padding: '0.5rem 0.75rem' }}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="fw-card" style={{ padding: '2rem', textAlign: 'center', color: '#666' }}>
              <p>No schools added yet. Click "Add School" to get started.</p>
            </div>
          )}
        </>
      )}

      {/* No Student Selected */}
      {!selectedStudent && (
        <div className="fw-card" style={{ padding: '2rem', textAlign: 'center', color: '#666' }}>
          <p>Select a student to view and manage their school list.</p>
        </div>
      )}

      <style>{`
        .fw-stat-row {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 1rem;
        }

        .fw-stat-card {
          background: linear-gradient(135deg, #f9f5f0 0%, #faf6f1 100%);
          border: 1px solid #e8ddd3;
          border-radius: 8px;
          padding: 1.5rem;
          text-align: center;
        }

        .fw-stat-value {
          font-size: 2rem;
          font-weight: 700;
          color: #8b5a3c;
          margin-bottom: 0.5rem;
        }

        .fw-stat-label {
          font-size: 0.875rem;
          color: #666;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .fw-table-wrap {
          overflow-x: auto;
          border: 1px solid #e8ddd3;
          border-radius: 8px;
          margin-bottom: 2rem;
        }

        .fw-table {
          width: 100%;
          border-collapse: collapse;
          background: #fff;
        }

        .fw-table thead {
          background: #f5f1ed;
          border-bottom: 2px solid #e8ddd3;
        }

        .fw-table th {
          padding: 1rem;
          text-align: left;
          font-size: 0.875rem;
          font-weight: 600;
          color: #5a5a5a;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          white-space: nowrap;
        }

        .fw-table td {
          padding: 1rem;
          border-bottom: 1px solid #f0ebe6;
          font-size: 0.9375rem;
          color: #333;
        }

        .fw-table tbody tr:hover {
          background: #faf8f5;
        }

        .fw-cell-primary {
          font-weight: 600;
          color: #8b5a3c;
        }

        .fw-cell-truncate {
          max-width: 150px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .fw-deadline-urgent {
          background: #fff3cd;
          color: #856404;
          font-weight: 600;
          padding: 0.25rem 0.5rem;
          border-radius: 4px;
        }

        .fw-deadline-overdue {
          background: #f8d7da;
          color: #721c24;
          font-weight: 600;
          padding: 0.25rem 0.5rem;
          border-radius: 4px;
        }

        .fw-cbox {
          width: 18px;
          height: 18px;
          cursor: pointer;
          accent-color: #8b5a3c;
        }

        .fw-card {
          background: #fff;
          border: 1px solid #e8ddd3;
          border-radius: 8px;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
        }

        .fw-btn {
          display: inline-block;
          padding: 0.75rem 1.5rem;
          border: none;
          border-radius: 6px;
          font-size: 1rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .fw-btn-gold {
          background: #d4a574;
          color: #fff;
        }

        .fw-btn-gold:hover {
          background: #c89660;
          transform: translateY(-2px);
          box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
        }

        .fw-btn-ghost {
          background: transparent;
          color: #8b5a3c;
          border: 1px solid #d4a574;
        }

        .fw-btn-ghost:hover {
          background: #f9f5f0;
          border-color: #c89660;
        }

        .fw-form-group {
          margin-bottom: 1.5rem;
        }

        .fw-label {
          display: block;
          margin-bottom: 0.5rem;
          font-weight: 600;
          color: #333;
          font-size: 0.9375rem;
        }

        .fw-input {
          width: 100%;
          padding: 0.75rem;
          border: 1px solid #d9cfc7;
          border-radius: 6px;
          font-size: 1rem;
          font-family: inherit;
          transition: border-color 0.2s ease;
        }

        .fw-input:focus {
          outline: none;
          border-color: #d4a574;
          box-shadow: 0 0 0 3px rgba(212, 165, 116, 0.1);
        }

        textarea.fw-input {
          resize: vertical;
          min-height: 100px;
        }

        .fw-title {
          font-size: 2.5rem;
          font-weight: 700;
          color: #5a5a5a;
          margin-bottom: 2rem;
          padding-bottom: 1rem;
          border-bottom: 2px solid #e8ddd3;
        }

        .fw-title em {
          font-style: italic;
          color: #d4a574;
        }
      `}</style>
    </div>
  )
}
