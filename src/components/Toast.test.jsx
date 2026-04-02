import { describe, it, expect } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { ToastProvider, useToast } from './Toast';

function TestComponent() {
  const { showToast } = useToast();
  return <button onClick={() => showToast('Test message', 'success')}>Show Toast</button>;
}

describe('Toast', () => {
  it('renders toast when showToast is called', async () => {
    render(
      <ToastProvider>
        <TestComponent />
      </ToastProvider>
    );
    await act(async () => {
      screen.getByText('Show Toast').click();
    });
    expect(screen.getByText('Test message')).toBeInTheDocument();
  });
});
