import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { StudentMQLPage } from './StudentMQLPage';

const portalMocks = vi.hoisted(() => ({
  usePortal: vi.fn(),
}));

const toastMocks = vi.hoisted(() => ({
  useToast: vi.fn(),
}));

vi.mock('../../app/providers/PortalProvider', () => ({
  usePortal: portalMocks.usePortal,
}));

vi.mock('../../components/Toast', () => ({
  useToast: toastMocks.useToast,
}));

describe('StudentMQLPage save contract', () => {
  beforeEach(() => {
    portalMocks.usePortal.mockReset();
    toastMocks.useToast.mockReset();
  });

  it('updates existing MQL entries instead of creating duplicates', async () => {
    const getStudentMqlEntries = vi.fn()
      .mockResolvedValueOnce([
        {
          id: 'mql-1',
          studentId: 'S01',
          section: 'Bio',
          errorType: 'Type 2 - Mixed it up',
          questionReference: 'Q12 on PT3',
          explanation: 'Initial explanation',
        },
      ])
      .mockResolvedValueOnce([
        {
          id: 'mql-1',
          studentId: 'S01',
          section: 'Bio',
          errorType: 'Type 2 - Mixed it up',
          questionReference: 'Q12 on PT3',
          explanation: 'Initial explanation',
        },
      ]);
    const addMqlError = vi.fn().mockResolvedValue({});
    const updateMqlError = vi.fn().mockResolvedValue({});
    const showToast = vi.fn();

    portalMocks.usePortal.mockReturnValue({
      currentStudent: { id: 'S01', name: 'Arianna' },
      getStudentMqlEntries,
      addMqlError,
      updateMqlError,
    });
    toastMocks.useToast.mockReturnValue({ showToast });

    render(<StudentMQLPage />);

    await screen.findByDisplayValue('Q12 on PT3');
    fireEvent.click(screen.getByRole('button', { name: /all saved/i }));

    await waitFor(() => {
      expect(updateMqlError).toHaveBeenCalledWith('mql-1', expect.objectContaining({
        studentId: 'S01',
        section: 'Bio',
        errorType: 'Type 2 - Mixed it up',
        questionReference: 'Q12 on PT3',
      }));
    });

    expect(addMqlError).not.toHaveBeenCalled();
    expect(showToast).toHaveBeenCalledWith('All entries saved!', 'success');
  });

  it('creates new MQL entries for unsaved rows', async () => {
    const getStudentMqlEntries = vi.fn()
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        {
          id: 'mql-2',
          studentId: 'S01',
          section: 'Bio',
          errorType: 'Type 1 - Never learned it',
          questionReference: '',
        },
      ]);
    const addMqlError = vi.fn().mockResolvedValue({});
    const updateMqlError = vi.fn().mockResolvedValue({});
    const showToast = vi.fn();

    portalMocks.usePortal.mockReturnValue({
      currentStudent: { id: 'S01', name: 'Arianna' },
      getStudentMqlEntries,
      addMqlError,
      updateMqlError,
    });
    toastMocks.useToast.mockReturnValue({ showToast });

    render(<StudentMQLPage />);

    await screen.findByText(/how to use this log/i);
    fireEvent.click(screen.getAllByRole('button', { name: 'Bio' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Never learned it' }));
    fireEvent.click(screen.getByRole('button', { name: /save all entries/i }));

    await waitFor(() => {
      expect(addMqlError).toHaveBeenCalledWith(expect.objectContaining({
        studentId: 'S01',
        section: 'Bio',
        errorType: 'Type 1 - Never learned it',
      }));
    });

    expect(updateMqlError).not.toHaveBeenCalled();
    expect(showToast).toHaveBeenCalledWith('All entries saved!', 'success');
  });
});
