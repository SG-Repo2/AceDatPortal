export const SESSION_LOG_STATUS_OPTIONS = ['All', 'Completed', 'Scheduled'];

export const SESSION_LOG_TYPES = ['Tutoring', 'Strategy', 'Review', 'Practice Test', 'Check-in', 'Other'];

export function createSessionLogForm(now = new Date()) {
  return {
    date: now.toISOString().slice(0, 10),
    studentId: '',
    hours: '',
    topicSummary: '',
    sessionType: SESSION_LOG_TYPES[0],
    homework: '',
    note: '',
    status: 'Completed',
  };
}

export function validateSessionLogForm(form) {
  const errors = {};

  if (!form?.studentId) errors.studentId = 'Select a student';
  if (!form?.date) errors.date = 'Date is required';
  if (!form?.hours || Number(form.hours) <= 0) errors.hours = 'Enter hours';

  return errors;
}

export function createSessionLogPayload(form, overrides = {}) {
  return {
    ...form,
    hours: Number(form?.hours) || 0,
    ...overrides,
  };
}
