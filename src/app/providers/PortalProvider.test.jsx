import { describe, expect, it } from 'vitest';
import { __testables } from './PortalProvider';

const {
  normalizeStudent,
  normalizeMqlEntry,
  hydrateStudentBaselines,
  getStudentUsageSyncUpdates,
  getStudentPaymentSyncUpdates,
} = __testables;

describe('PortalProvider contract normalizers', () => {
  it('preserves official DAT score fields on normalized students', () => {
    const student = normalizeStudent({
      id: 'S01',
      name: 'Arianna',
      email: 'Arianna@Example.com',
      packagePrice: '2500',
      datScores: {
        AA: '430',
        TS: 410,
        Bio: '',
        GChem: null,
        OChem: '390',
        PAT: undefined,
        QR: '500',
        RC: 'not-a-number',
      },
      datDate: '2026-03-29',
    });

    expect(student).toMatchObject({
      id: 'S01',
      email: 'arianna@example.com',
      packagePrice: 2500,
      datDate: '2026-03-29',
      datScores: {
        AA: 430,
        TS: 410,
        Bio: null,
        GChem: null,
        OChem: 390,
        PAT: null,
        QR: 500,
        RC: null,
      },
    });
  });

  it('preserves rich active MQL fields and explicit error types', () => {
    const entry = normalizeMqlEntry({
      id: 'mql-1',
      studentId: 'S01',
      createdAt: '2026-03-30T18:45:00.000Z',
      section: 'Bio',
      errorType: 'Type 2 - Mixed it up',
      questionRef: 'Q12 on PT3',
      explanation: 'I confused mitosis with meiosis.',
      correctReasoning: 'Track chromosome number changes across each phase.',
      actionItem: 'Redo 10 cell cycle questions.',
      myAnswer: 'B',
      correctAnswer: 'D',
      concept: 'Cell cycle checkpoints',
      patternFlag: '3rd+ time - PRIORITY',
      confidence: '2',
      resolved: false,
    });

    expect(entry).toMatchObject({
      id: 'mql-1',
      studentId: 'S01',
      section: 'Bio',
      errorType: 'Type 2 - Mixed it up',
      questionReference: 'Q12 on PT3',
      questionRef: 'Q12 on PT3',
      myAnswer: 'B',
      correctAnswer: 'D',
      concept: 'Cell cycle checkpoints',
      patternFlag: '3rd+ time - PRIORITY',
      confidence: 2,
      resolved: false,
    });
    expect(entry.date).toBe('2026-03-30');
  });

  it('keeps the legacy category fallback for older MQL entries', () => {
    const entry = normalizeMqlEntry({
      studentId: 'S01',
      category: 'brain fart',
      description: 'Rushed a familiar setup.',
    });

    expect(entry.errorType).toBe('Brain Fart');
    expect(entry.explanation).toBe('Rushed a familiar setup.');
  });
});

describe('hydrateStudentBaselines', () => {
  it('infers baselines from stale usedHours/amountPaid when no explicit baselines exist', () => {
    // Simulates a raw Airtable student with no baseline fields.
    const raw = [
      { id: 'S01', name: 'Arianna', usedHours: 10, amountPaid: 1500, totalPackageHours: 20, packagePrice: 3000 },
    ];
    const sessions = [
      { id: 'SES-1', studentId: 'S01', date: '2026-04-01', hours: 3, status: 'Completed' },
    ];
    const payments = [
      { id: 'PAY-1', studentId: 'S01', date: '2026-04-01', amount: 500, kind: 'Payment' },
    ];

    const [student] = hydrateStudentBaselines(raw, { sessions, payments });

    // Baseline = stale value minus what's already in the ledger.
    expect(student.usageBaselineHours).toBe(7);   // 10 - 3
    expect(student.paymentBaselinePaid).toBe(1000); // 1500 - 500
  });

  it('uses explicit baselines when they exist on the raw record', () => {
    const raw = [
      {
        id: 'S01', name: 'Arianna',
        usedHours: 10, amountPaid: 1500,
        totalPackageHours: 20, packagePrice: 3000,
        usageBaselineHours: 4,
        paymentBaselinePaid: 800,
      },
    ];
    const sessions = [
      { id: 'SES-1', studentId: 'S01', date: '2026-04-01', hours: 3, status: 'Completed' },
    ];
    const payments = [
      { id: 'PAY-1', studentId: 'S01', date: '2026-04-01', amount: 500, kind: 'Payment' },
    ];

    const [student] = hydrateStudentBaselines(raw, { sessions, payments });

    // Explicit baselines win over inference.
    expect(student.usageBaselineHours).toBe(4);
    expect(student.paymentBaselinePaid).toBe(800);
  });

  it('does not let baselines go negative when ledger exceeds stale totals', () => {
    const raw = [
      { id: 'S01', name: 'Arianna', usedHours: 2, amountPaid: 100, totalPackageHours: 20, packagePrice: 3000 },
    ];
    const sessions = [
      { id: 'SES-1', studentId: 'S01', date: '2026-04-01', hours: 5, status: 'Completed' },
    ];
    const payments = [
      { id: 'PAY-1', studentId: 'S01', date: '2026-04-01', amount: 500, kind: 'Payment' },
    ];

    const [student] = hydrateStudentBaselines(raw, { sessions, payments });

    expect(student.usageBaselineHours).toBe(0);   // max(2 - 5, 0)
    expect(student.paymentBaselinePaid).toBe(0);   // max(100 - 500, 0)
  });

  it('infers baselines correctly when student has zero stale values and no ledger entries', () => {
    const raw = [
      { id: 'S01', name: 'Arianna', usedHours: 0, amountPaid: 0, totalPackageHours: 20, packagePrice: 3000 },
    ];

    const [student] = hydrateStudentBaselines(raw, { sessions: [], payments: [] });

    expect(student.usageBaselineHours).toBe(0);
    expect(student.paymentBaselinePaid).toBe(0);
  });

  it('treats normalizeStudent-defaulted 0 differently from explicit 0 baseline', () => {
    // This is the exact bug we fixed: normalizeStudent was converting
    // undefined baselines to 0, which prevented hydration from inferring
    // the correct values.
    const normalizedFirst = normalizeStudent({
      id: 'S01', name: 'Arianna', usedHours: 10, amountPaid: 1500,
      totalPackageHours: 20, packagePrice: 3000,
      // No usageBaselineHours or paymentBaselinePaid — simulates missing from Airtable.
    });

    // After normalization, baselines are 0 — indistinguishable from "not set".
    expect(normalizedFirst.usageBaselineHours).toBe(0);

    // If we hydrate the normalized record, we get 0 baseline (wrong!).
    const [hydFromNormalized] = hydrateStudentBaselines([normalizedFirst], {
      sessions: [{ id: 'SES-1', studentId: 'S01', date: '2026-04-01', hours: 3, status: 'Completed' }],
      payments: [],
    });
    // normalizeStudent set usageBaselineHours to 0, so hydration sees it as "explicitly 0".
    expect(hydFromNormalized.usageBaselineHours).toBe(0);

    // If we hydrate the RAW record (correct approach), we get the right baseline.
    const [hydFromRaw] = hydrateStudentBaselines([{
      id: 'S01', name: 'Arianna', usedHours: 10, amountPaid: 1500,
      totalPackageHours: 20, packagePrice: 3000,
    }], {
      sessions: [{ id: 'SES-1', studentId: 'S01', date: '2026-04-01', hours: 3, status: 'Completed' }],
      payments: [],
    });
    expect(hydFromRaw.usageBaselineHours).toBe(7); // 10 - 3
  });
});

describe('student sync payload helpers', () => {
  it('keeps usage sync separate from billing sync', () => {
    const student = normalizeStudent({
      id: 'S01',
      name: 'Arianna',
      totalPackageHours: 20,
      usedHours: 2,
      usageBaselineHours: 2,
      packagePrice: 1000,
      amountPaid: 100,
      paymentBaselinePaid: 100,
    });

    const updates = getStudentUsageSyncUpdates(student, [
      { id: 'SES-1', studentId: 'S01', date: '2026-04-01', hours: 3, status: 'Completed' },
      { id: 'SES-2', studentId: 'S01', date: '2026-04-03', hours: 2, status: 'Scheduled' },
    ]);

    expect(updates).toEqual({
      usedHours: 5,
      remainingHours: 15,
    });
    expect(updates).not.toHaveProperty('amountPaid');
    expect(updates).not.toHaveProperty('remainingBalance');
  });

  it('keeps billing sync separate from usage sync', () => {
    const student = normalizeStudent({
      id: 'S01',
      name: 'Arianna',
      totalPackageHours: 20,
      packagePrice: 1000,
      amountPaid: 100,
      paymentBaselinePaid: 100,
      usedHours: 4,
      usageBaselineHours: 4,
    });

    const updates = getStudentPaymentSyncUpdates(student, [
      { id: 'PAY-1', studentId: 'S01', date: '2026-04-01', amount: 250, kind: 'Payment' },
      { id: 'PAY-2', studentId: 'S01', date: '2026-04-03', amount: 50, kind: 'Refund' },
    ]);

    expect(updates).toEqual({
      amountPaid: 300,
      remainingBalance: 700,
    });
    expect(updates).not.toHaveProperty('usedHours');
    expect(updates).not.toHaveProperty('remainingHours');
  });
});
