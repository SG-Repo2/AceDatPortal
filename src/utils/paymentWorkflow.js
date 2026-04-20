export function createTeamPaymentForm(overrides = {}, now = new Date()) {
  return {
    payee: '',
    date: now.toISOString().slice(0, 10),
    amount: '',
    note: '',
    ...overrides,
  };
}

export function validateTeamPaymentForm(form, { requirePayee = true } = {}) {
  const errors = {};

  if (requirePayee && !form?.payee?.trim()) errors.payee = 'Payee name is required';
  if (!form?.amount || Number(form.amount) <= 0) errors.amount = 'Enter a valid amount';
  if (!form?.date) errors.date = 'Date is required';

  return errors;
}

export function createTeamPaymentPayload(form, { payeeFallback = '', trimNote = false } = {}) {
  const note = typeof form?.note === 'string'
    ? (trimNote ? form.note.trim() : form.note)
    : '';

  return {
    ...form,
    payee: form?.payee || payeeFallback,
    amount: Number(form?.amount) || 0,
    note,
  };
}
