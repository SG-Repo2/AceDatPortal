import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FarwaActionItemsPage } from './FarwaActionItemsPage';

vi.mock('../../app/providers/PortalProvider', () => ({
  usePortal: vi.fn(() => ({
    students: [
      { id: 'student-farwa', name: 'Ava Hart', coach: 'Farwa' },
      { id: 'student-nadia', name: 'Jules Kim', coach: 'Nadia' },
    ],
    saveCoachFlag: vi.fn(),
    updateCoachFlag: vi.fn(),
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
    activeCoachFlags: [
      {
        id: 'flag-1',
        studentId: 'student-nadia',
        studentName: 'Jules Kim',
        description: 'Draft follow-up essay',
        status: 'open',
        type: 'action_item',
        date: '2026-04-10',
      },
    ],
    activeCoachSessionNotes: [
      {
        id: 'coach-note-1',
        studentId: 'student-nadia',
        date: '2026-04-11',
        deliverable: 'Share school list revision',
      },
    ],
  })),
}));

describe('FarwaActionItemsPage', () => {
  it('renders student filters and detected items from the shared app-coach scope', () => {
    render(<FarwaActionItemsPage />);

    expect(screen.getByRole('option', { name: 'Jules Kim' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Ava Hart' })).not.toBeInTheDocument();
    expect(screen.getAllByText('Jules Kim').length).toBeGreaterThan(0);
    expect(screen.getByText(/auto-detected from sessions/i)).toBeInTheDocument();
    expect(screen.queryByText('Ava Hart')).not.toBeInTheDocument();
  });
});
