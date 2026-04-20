import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FarwaDocReviewPage } from './FarwaDocReviewPage';

vi.mock('../../app/providers/PortalProvider', () => ({
  usePortal: vi.fn(() => ({
    students: [
      { id: 'student-farwa', name: 'Ava Hart', coach: 'Farwa' },
      { id: 'student-nadia', name: 'Jules Kim', coach: 'Nadia' },
    ],
    savePersonalStatement: vi.fn(),
    updatePersonalStatement: vi.fn(),
  })),
}));

vi.mock('../../hooks/useAppCoachScope', () => ({
  useAppCoachScope: vi.fn(() => ({
    activeStudents: [
      { id: 'student-nadia', name: 'Jules Kim', coach: 'Nadia' },
    ],
    activeStudentMap: {
      'student-nadia': { id: 'student-nadia', name: 'Jules Kim', coach: 'Nadia' },
    },
    activePersonalStatements: [
      {
        id: 'doc-1',
        studentId: 'student-nadia',
        type: 'review',
        status: 'submitted',
        docType: 'ps',
        revision: 2,
        createdAt: '2026-04-10T12:00:00.000Z',
      },
    ],
  })),
}));

describe('FarwaDocReviewPage', () => {
  it('renders student filters and review cards from the shared app-coach scope', () => {
    render(<FarwaDocReviewPage />);

    expect(screen.getByRole('option', { name: 'Jules Kim' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Ava Hart' })).not.toBeInTheDocument();
    expect(screen.getAllByText('Jules Kim').length).toBeGreaterThan(0);
    expect(screen.queryByText('Ava Hart')).not.toBeInTheDocument();
  });
});
