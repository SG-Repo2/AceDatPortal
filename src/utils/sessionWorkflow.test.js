import { describe, expect, it } from 'vitest';
import {
  SESSION_LOG_STATUS_OPTIONS,
  SESSION_LOG_TYPES,
  createSessionLogForm,
  validateSessionLogForm,
  createSessionLogPayload,
} from './sessionWorkflow';

describe('sessionWorkflow', () => {
  it('creates the shared session log defaults', () => {
    const form = createSessionLogForm(new Date('2026-04-13T12:00:00.000Z'));

    expect(SESSION_LOG_STATUS_OPTIONS).toEqual(['All', 'Completed', 'Scheduled']);
    expect(SESSION_LOG_TYPES).toEqual(['Tutoring', 'Strategy', 'Review', 'Practice Test', 'Check-in', 'Other']);
    expect(form).toEqual({
      date: '2026-04-13',
      studentId: '',
      hours: '',
      topicSummary: '',
      sessionType: 'Tutoring',
      homework: '',
      note: '',
      status: 'Completed',
    });
  });

  it('validates the shared required session log fields', () => {
    expect(validateSessionLogForm({ studentId: '', date: '', hours: '' })).toEqual({
      studentId: 'Select a student',
      date: 'Date is required',
      hours: 'Enter hours',
    });

    expect(validateSessionLogForm({ studentId: 'student-1', date: '2026-04-13', hours: '1.5' })).toEqual({});
  });

  it('builds a session payload with numeric hours and page-specific overrides', () => {
    expect(createSessionLogPayload({
      studentId: 'student-1',
      date: '2026-04-13',
      hours: '1.5',
      topicSummary: 'QR review',
    }, {
      studentName: 'Ava Hart',
      coach: 'Nadia',
    })).toEqual({
      studentId: 'student-1',
      date: '2026-04-13',
      hours: 1.5,
      topicSummary: 'QR review',
      studentName: 'Ava Hart',
      coach: 'Nadia',
    });
  });
});
