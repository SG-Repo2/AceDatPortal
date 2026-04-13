import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { FarwaProgressPage } from './FarwaProgressPage';

vi.mock('../../app/providers/PortalProvider', () => ({
  usePortal: vi.fn(() => ({
    students: [
      { id: 'student-1', name: 'Ava Hart', program: 'Application Coaching' },
      { id: 'student-2', name: 'Leo Park', program: 'Application Coaching' },
    ],
    farwaStudentIds: ['student-1', 'student-2'],
    milestones: [
      { id: 'm1', studentId: 'student-1', title: 'Essay polish', targetDate: '2026-04-20', status: 'pending' },
      { id: 'm2', studentId: 'student-2', title: 'School list review', targetDate: '2026-04-22', status: 'pending' },
    ],
    saveMilestone: vi.fn(),
    deleteMilestone: vi.fn(),
  })),
}));

vi.mock('../../components/Toast', () => ({
  useToast: vi.fn(() => ({
    showToast: vi.fn(),
  })),
}));

describe('FarwaProgressPage', () => {
  it('filters to the requested student when a studentId query param is present', () => {
    render(
      <MemoryRouter initialEntries={['/coach/farwa/progress?studentId=student-1']}>
        <FarwaProgressPage />
      </MemoryRouter>,
    );

    expect(screen.getByText(/viewing ava hart's milestone view/i)).toBeInTheDocument();
    expect(screen.getByText('Ava Hart')).toBeInTheDocument();
    expect(screen.queryByText('Leo Park')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /show all students/i })).toHaveAttribute('href', '/coach/farwa/progress');
  });

  it('keeps the Farwa overview handoff even when rendered from the shared app-coach route family', () => {
    render(
      <MemoryRouter initialEntries={['/coach/app/progress?studentId=student-1']}>
        <FarwaProgressPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: /show all students/i })).toHaveAttribute('href', '/coach/farwa/progress');
  });
});
