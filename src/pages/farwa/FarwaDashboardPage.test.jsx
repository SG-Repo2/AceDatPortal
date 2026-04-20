import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { FarwaDashboardPage } from './FarwaDashboardPage';

vi.mock('../../hooks/useDashboardData', () => ({
  useDashboardData: vi.fn(() => ({
    loading: false,
    stats: {
      activeStudentCount: 1,
      totalUpcoming: 1,
      pendingDocs: 1,
      unresolvedActions: 1,
    },
    urgentItems: [],
    studentSnapshots: [
      {
        id: 'student-123',
        name: 'Ava Hart',
        currentStage: 'Verified',
        totalMilestones: 2,
        completedMilestones: 1,
        milestonePercent: 50,
        schools: 3,
        lastSession: '2026-04-10',
        daysSinceSession: 2,
        isAtRisk: false,
      },
    ],
    recentActivity: [],
    earnings: {
      sessionsThisMonth: 0,
      hoursThisMonth: 0,
      totalEarnings: 0,
      thisMonthEarnings: 0,
      directPayouts: 0,
    },
  })),
}));

vi.mock('../../app/providers/PortalProvider', () => ({
  usePortal: vi.fn(() => ({
    coachProfile: { displayName: 'Farwa', isMaster: false },
    session: { name: 'Farwa' },
  })),
}));

describe('FarwaDashboardPage', () => {
  it('links each snapshot card to the selected student progress view', () => {
    render(
      <MemoryRouter>
        <FarwaDashboardPage />
      </MemoryRouter>,
    );

    const studentLink = screen.getByRole('link', { name: /ava hart/i });
    expect(studentLink).toHaveAttribute('href', '/coach/farwa/progress?studentId=student-123');
  });
});
