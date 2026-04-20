import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AppCoachStudentsPage } from './AppCoachStudentsPage';

vi.mock('../../hooks/useAppCoachScope', () => ({
  useAppCoachScope: vi.fn(() => ({
    activeStudents: [
      {
        id: 'student-1',
        name: 'Ava Hart',
        program: 'Application Coaching',
        phase: 'Essay polish',
      },
    ],
    activeSessions: [
      { id: 'session-1', studentId: 'student-1', hours: 2.5 },
    ],
    activeMeetingNotes: [
      { id: 'note-1', studentId: 'student-1', date: '2026-04-10' },
    ],
    activePayments: [
      { id: 'payment-1', studentId: 'student-1', amount: '1200', isTeamPayout: false },
    ],
  })),
}));

describe('AppCoachStudentsPage', () => {
  it('preserves the existing progress link contract while progress ownership is still deferred', () => {
    render(
      <MemoryRouter>
        <AppCoachStudentsPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: /open/i })).toHaveAttribute('href', '/coach/farwa/progress');
  });
});
