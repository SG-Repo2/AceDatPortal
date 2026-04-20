import { describe, expect, it } from 'vitest';
import {
  filterRecordsByStudentIds,
  filterTeamPaymentsByCoachNames,
  getCoachDashboardSnapshot,
  getDerivedStudent,
  getStudentPaymentSummary,
  getStudentSessions,
  getStudentUsageSummary,
  sumDeliveredHours,
  sumPaymentAmounts,
} from './selectors';

describe('derived student summaries', () => {
  it('filters record collections by scoped student ids', () => {
    const records = filterRecordsByStudentIds([
      { id: 'rec-1', studentId: 'S01' },
      { id: 'rec-2', studentId: 'S02' },
      { id: 'rec-3', studentId: 'S03' },
    ], new Set(['S01', 'S03']));

    expect(records.map((record) => record.id)).toEqual(['rec-1', 'rec-3']);
  });

  it('filters coach payouts by coach name and sorts newest-first', () => {
    const payouts = filterTeamPaymentsByCoachNames([
      { id: 'team-1', payee: 'Farwa', date: '2026-04-01', amount: 100 },
      { id: 'team-2', payee: 'Nadia bonus', date: '2026-04-03', amount: 120 },
      { id: 'team-3', payee: 'Coach NAdia', date: '2026-04-02', amount: 90 },
    ], ['nadia']);

    expect(payouts.map((payment) => payment.id)).toEqual(['team-2', 'team-3']);
  });

  it('falls back to stored package usage when no sessions exist', () => {
    const summary = getStudentUsageSummary({
      id: 'S01',
      totalPackageHours: 20,
      usedHours: 6,
      remainingHours: 14,
    }, []);

    expect(summary).toMatchObject({
      totalPackageHours: 20,
      hoursUsed: 6,
      remainingHours: 14,
      sessionCount: 0,
    });
  });

  it('derives package usage from sessions when session history exists', () => {
    const summary = getStudentUsageSummary(
      { id: 'S01', totalPackageHours: 20, usedHours: 1, remainingHours: 19 },
      [
        { id: 'SES-1', studentId: 'S01', date: '2026-04-02', hours: 1.5 },
        { id: 'SES-2', studentId: 'S01', date: '2026-04-01', hours: 2 },
      ],
    );

    expect(summary).toMatchObject({
      hoursUsed: 3.5,
      remainingHours: 16.5,
      sessionCount: 2,
    });
  });

  it('does not consume package hours for scheduled sessions', () => {
    const summary = getStudentUsageSummary(
      { id: 'S01', totalPackageHours: 20, usedHours: 6, remainingHours: 14 },
      [
        { id: 'SES-1', studentId: 'S01', date: '2026-04-03', hours: 2, status: 'Scheduled' },
      ],
    );

    expect(summary).toMatchObject({
      hoursUsed: 6,
      remainingHours: 14,
      sessionCount: 0,
      scheduledSessionCount: 1,
    });
  });

  it('adds new completed sessions on top of an explicit usage baseline', () => {
    const summary = getStudentUsageSummary(
      {
        id: 'S01',
        totalPackageHours: 20,
        usedHours: 6,
        remainingHours: 14,
        usageBaselineHours: 6,
      },
      [
        { id: 'SES-1', studentId: 'S01', date: '2026-04-03', hours: 2, status: 'Completed' },
      ],
    );

    expect(summary).toMatchObject({
      hoursUsed: 8,
      remainingHours: 12,
      sessionCount: 1,
    });
  });

  it('derives payment summary from payments when payment history exists', () => {
    const summary = getStudentPaymentSummary(
      { id: 'S01', amountPaid: 1200, remainingBalance: 800 },
      [
        { id: 'PAY-1', studentId: 'S01', date: '2026-04-02', amount: 300, kind: 'Payment' },
        { id: 'PAY-2', studentId: 'S01', date: '2026-04-01', amount: 500, kind: 'Payment' },
      ],
    );

    expect(summary).toMatchObject({
      packagePrice: 2000,
      amountPaid: 800,
      remainingBalance: 1200,
      paymentCount: 2,
    });
  });

  it('does not show a negative outstanding balance when package price is unknown', () => {
    const summary = getStudentPaymentSummary(
      { id: 'S01', amountPaid: 0, remainingBalance: 0 },
      [
        { id: 'PAY-1', studentId: 'S01', date: '2026-04-02', amount: 500, kind: 'Payment' },
      ],
    );

    expect(summary).toMatchObject({
      packagePrice: 500,
      amountPaid: 500,
      remainingBalance: 0,
      outstanding: 0,
    });
  });

  it('adds new payments on top of an explicit payment baseline', () => {
    const summary = getStudentPaymentSummary(
      {
        id: 'S01',
        packagePrice: 2000,
        amountPaid: 1200,
        remainingBalance: 800,
        paymentBaselinePaid: 1200,
      },
      [
        { id: 'PAY-1', studentId: 'S01', date: '2026-04-02', amount: 300, kind: 'Payment' },
      ],
    );

    expect(summary).toMatchObject({
      amountPaid: 1500,
      remainingBalance: 500,
      paymentCount: 1,
    });
  });

  it('returns sessions sorted newest-first for a student', () => {
    const sessions = getStudentSessions([
      { id: 'SES-1', studentId: 'S01', date: '2026-04-01', hours: 1 },
      { id: 'SES-2', studentId: 'S01', date: '2026-04-03', hours: 1 },
      { id: 'SES-3', studentId: 'S02', date: '2026-04-02', hours: 1 },
    ], 'S01');

    expect(sessions.map((session) => session.id)).toEqual(['SES-2', 'SES-1']);
  });

  it('overlays derived usage and payment metrics onto a student record', () => {
    const student = getDerivedStudent(
      {
        id: 'S01',
        name: 'Arianna',
        totalPackageHours: 20,
        usedHours: 2,
        remainingHours: 18,
        amountPaid: 1200,
        remainingBalance: 800,
      },
      {
        sessions: [
          { id: 'SES-1', studentId: 'S01', date: '2026-04-02', hours: 1.5 },
          { id: 'SES-2', studentId: 'S01', date: '2026-04-01', hours: 2 },
        ],
        payments: [
          { id: 'PAY-1', studentId: 'S01', date: '2026-04-01', amount: 500, kind: 'Payment' },
        ],
      },
    );

    expect(student).toMatchObject({
      hoursUsed: 3.5,
      remainingHours: 16.5,
      packagePrice: 2000,
      amountPaid: 500,
      remainingBalance: 1500,
    });
  });

  it('increases outstanding when a Charge is logged', () => {
    const summary = getStudentPaymentSummary(
      { id: 'S01', packagePrice: 2000, amountPaid: 0, remainingBalance: 0, paymentBaselinePaid: 0 },
      [
        { id: 'PAY-1', studentId: 'S01', date: '2026-04-01', amount: 500, kind: 'Payment' },
        { id: 'CHG-1', studentId: 'S01', date: '2026-04-02', amount: 200, kind: 'Charge' },
      ],
    );

    // Charge adds to effective package price, not to totalPaid.
    expect(summary).toMatchObject({
      packagePrice: 2200,    // 2000 + 200 charge
      amountPaid: 500,       // only the Payment counts
      outstanding: 1700,     // 2200 - 500
      totalCharges: 200,
    });
  });

  it('handles mixed payments and charges correctly', () => {
    const summary = getStudentPaymentSummary(
      { id: 'S01', packagePrice: 3000, paymentBaselinePaid: 1000 },
      [
        { id: 'PAY-1', studentId: 'S01', date: '2026-04-01', amount: 500, kind: 'Payment' },
        { id: 'CHG-1', studentId: 'S01', date: '2026-04-02', amount: 300, kind: 'Charge' },
        { id: 'PAY-2', studentId: 'S01', date: '2026-04-03', amount: 100, kind: 'Refund' },
      ],
    );

    expect(summary).toMatchObject({
      packagePrice: 3300,    // 3000 + 300 charge
      amountPaid: 1400,      // 1000 baseline + 500 payment - 100 refund
      outstanding: 1900,     // 3300 - 1400
      totalCharges: 300,
    });
  });

  it('sums delivered hours excluding scheduled sessions', () => {
    expect(sumDeliveredHours([
      { hours: 2, status: 'Completed' },
      { hours: 1.5, status: 'Scheduled' },
      { hours: 3 },
    ])).toBe(5);
  });

  it('returns 0 for empty or missing session lists', () => {
    expect(sumDeliveredHours([])).toBe(0);
    expect(sumDeliveredHours(null)).toBe(0);
  });

  it('sums payment amounts', () => {
    expect(sumPaymentAmounts([
      { amount: 300 },
      { amount: 200 },
      { amount: '150' },
    ])).toBe(650);
  });

  it('returns 0 for empty or missing payment lists', () => {
    expect(sumPaymentAmounts([])).toBe(0);
    expect(sumPaymentAmounts(null)).toBe(0);
  });

  it('handles string amounts in sumPaymentAmounts', () => {
    expect(sumPaymentAmounts([{ amount: '0' }, { amount: '' }])).toBe(0);
  });

  it('derives coach dashboard payment totals from payment records', () => {
    const snapshot = getCoachDashboardSnapshot({
      students: [
        { id: 'S01', name: 'Arianna', totalPackageHours: 20, amountPaid: 1200, remainingBalance: 800 },
        { id: 'S02', name: 'Jared', totalPackageHours: 15, amountPaid: 500, remainingBalance: 1000 },
      ],
      sessions: [
        { id: 'SES-1', studentId: 'S01', date: '2026-04-02', hours: 2 },
      ],
      payments: [
        { id: 'PAY-1', studentId: 'S01', date: '2026-04-02', amount: 300, kind: 'Payment' },
        { id: 'PAY-2', studentId: 'S02', date: '2026-04-01', amount: 200, kind: 'Payment' },
      ],
      weeklyPlans: {},
      practiceTests: [],
      mqlEntries: [],
    });

    expect(snapshot.metrics).toEqual([
      expect.objectContaining({ label: 'Student roster', value: 2 }),
      expect.objectContaining({ label: 'Collected to date', value: 500 }),
      expect.objectContaining({ label: 'Outstanding balance', value: 3000 }),
      expect.objectContaining({ label: 'Practice tests logged', value: 0 }),
    ]);
    expect(snapshot.roster[0]).toEqual(expect.objectContaining({
      hoursUsed: 2,
      remainingHours: 18,
    }));
  });
});
