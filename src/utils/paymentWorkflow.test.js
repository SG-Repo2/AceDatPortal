import { describe, expect, it } from 'vitest';
import {
  createTeamPaymentForm,
  validateTeamPaymentForm,
  createTeamPaymentPayload,
} from './paymentWorkflow';

describe('paymentWorkflow', () => {
  it('creates the shared team payment defaults and accepts page-specific overrides', () => {
    expect(createTeamPaymentForm({ payee: 'Farwa', method: 'Zelle' }, new Date('2026-04-13T12:00:00.000Z'))).toEqual({
      payee: 'Farwa',
      date: '2026-04-13',
      amount: '',
      note: '',
      method: 'Zelle',
    });
  });

  it('validates required team payment fields and can skip payee checks for fixed-payee pages', () => {
    expect(validateTeamPaymentForm({ payee: '', amount: '', date: '' })).toEqual({
      payee: 'Payee name is required',
      amount: 'Enter a valid amount',
      date: 'Date is required',
    });

    expect(validateTeamPaymentForm({ payee: '', amount: '', date: '' }, { requirePayee: false })).toEqual({
      amount: 'Enter a valid amount',
      date: 'Date is required',
    });
  });

  it('builds a team payment payload while preserving page-specific note semantics', () => {
    expect(createTeamPaymentPayload({
      payee: '',
      date: '2026-04-13',
      amount: '150.50',
      note: '  payout note  ',
      method: 'Zelle',
    }, {
      payeeFallback: 'Farwa',
      trimNote: true,
    })).toEqual({
      payee: 'Farwa',
      date: '2026-04-13',
      amount: 150.5,
      note: 'payout note',
      method: 'Zelle',
    });

    expect(createTeamPaymentPayload({
      payee: 'Sarah',
      date: '2026-04-13',
      amount: '80',
      note: '  keep spacing  ',
    })).toEqual({
      payee: 'Sarah',
      date: '2026-04-13',
      amount: 80,
      note: '  keep spacing  ',
    });
  });
});
