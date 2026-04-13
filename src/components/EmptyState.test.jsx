import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { EmptyState as CanonicalEmptyState } from './EmptyState';
import { EmptyState as CommonEmptyState } from './common/EmptyState';

describe('EmptyState', () => {
  it('keeps the canonical component action object behavior', () => {
    const onClick = vi.fn();

    render(
      <CanonicalEmptyState
        action={{ label: 'Reload', onClick }}
        subtitle="Still wired"
        title="Nothing here yet"
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Reload' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Still wired')).toBeInTheDocument();
  });

  it('keeps the common import path as a compatibility alias', () => {
    render(
      <CommonEmptyState
        action={<button type="button">Retry</button>}
        compact
        description="Legacy consumers still render through the shared component."
        title="Page not found"
      />,
    );

    expect(screen.getByText('Page not found')).toBeInTheDocument();
    expect(screen.getByText('Legacy consumers still render through the shared component.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });
});
