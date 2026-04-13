import {
  DAT_SECTION_CODES,
  SECTION_CODE_TO_KEY,
  calculateStudyAllocation,
  getPlanId,
  summarizeWeeklyPlan,
} from '../features/schedules/utils';
import { compareByDateAsc, compareByDateDesc, formatMonthKey, getStartOfWeek, toISODate } from './date';

function comparePracticeTests(left, right) {
  if (left.testNumber !== right.testNumber) return left.testNumber - right.testNumber;
  return compareByDateAsc(left.date || left.takenOn, right.date || right.takenOn);
}

function buildStudentRecordMap(records, sorter) {
  const byStudentId = new Map();

  (Array.isArray(records) ? records : []).forEach((record) => {
    const studentId = record?.studentId;
    if (!studentId) return;
    const existing = byStudentId.get(studentId);
    if (existing) {
      existing.push(record);
      return;
    }
    byStudentId.set(studentId, [record]);
  });

  if (typeof sorter === 'function') {
    byStudentId.forEach((items) => items.sort(sorter));
  }

  return byStudentId;
}

function normalizeStringList(values) {
  return [...new Set(
    (Array.isArray(values) ? values : [values])
      .map((value) => String(value || '').trim().toLowerCase())
      .filter(Boolean),
  )];
}

function getMqlStatsFromEntries(entries = []) {
  return entries.reduce((collection, entry) => {
    collection[entry.section] = (collection[entry.section] || 0) + 1;
    return collection;
  }, {});
}

function getStudentUsageSummaryFromSessions(student, studentSessions = []) {
  const totalPackageHours = Number(student?.totalPackageHours) || 0;
  const deliveredSessions = studentSessions.filter(isSessionCountedForUsage);
  const baselineHoursUsed = Number(
    student?.usageBaselineHours
      ?? student?.hoursUsedBaseline
      ?? (deliveredSessions.length === 0 ? student?.usedHours : 0),
  ) || 0;
  const loggedHoursUsed = deliveredSessions.reduce((sum, session) => (
    sum + (Number(session.hours ?? session.duration) || 0)
  ), 0);
  const hoursUsed = baselineHoursUsed + loggedHoursUsed;
  const fallbackRemainingHours = Number(student?.remainingHours) || 0;
  const remainingHours = totalPackageHours > 0
    ? Math.max(totalPackageHours - hoursUsed, 0)
    : fallbackRemainingHours;

  return {
    totalPackageHours,
    hoursUsed,
    usedHours: hoursUsed,
    remainingHours,
    sessionCount: deliveredSessions.length,
    scheduledSessionCount: Math.max(studentSessions.length - deliveredSessions.length, 0),
    latestSession: studentSessions[0] || null,
    latestDeliveredSession: deliveredSessions[0] || null,
  };
}

function getStudentPaymentSummaryFromPayments(student, studentPayments = []) {
  const dedupedStudentPayments = deduplicatePayments(studentPayments);
  const legacyAmountPaid = Number(student?.amountPaid) || 0;
  const legacyOutstanding = Number(student?.remainingBalance ?? student?.amountOwed) || 0;
  const basePackagePrice = Number(student?.packagePrice ?? (legacyAmountPaid + legacyOutstanding)) || 0;
  const baselinePaid = Number(
    student?.paymentBaselinePaid
      ?? student?.amountPaidBaseline
      ?? (dedupedStudentPayments.length === 0 ? legacyAmountPaid : 0),
  ) || 0;
  const loggedPaid = dedupedStudentPayments.reduce((sum, payment) => sum + getNetPaymentAmount(payment), 0);
  const totalPaid = baselinePaid + loggedPaid;
  const totalCharges = dedupedStudentPayments
    .filter(isCharge)
    .reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0);
  const packagePrice = Math.max(basePackagePrice + totalCharges, totalPaid);
  const outstanding = Math.max(packagePrice - totalPaid, 0);

  return {
    packagePrice,
    totalPaid,
    amountPaid: totalPaid,
    outstanding,
    remainingBalance: outstanding,
    amountDue: outstanding,
    amountOwed: outstanding,
    totalCharges,
    paymentCount: dedupedStudentPayments.length,
    latestPayment: dedupedStudentPayments[0] || null,
  };
}

export function getStudentMap(students) {
  return (Array.isArray(students) ? students : []).reduce((collection, student) => {
    collection[student.id] = student;
    return collection;
  }, {});
}

export function filterRecordsByStudentIds(records, studentIds) {
  const studentIdSet = studentIds instanceof Set
    ? studentIds
    : new Set(Array.isArray(studentIds) ? studentIds : []);

  if (studentIdSet.size === 0) return [];

  return (Array.isArray(records) ? records : []).filter((record) => studentIdSet.has(record?.studentId));
}

export function filterTeamPaymentsByCoachNames(teamPayments, coachNames) {
  const normalizedCoachNames = normalizeStringList(coachNames);

  if (normalizedCoachNames.length === 0) return [];

  return [...(Array.isArray(teamPayments) ? teamPayments : []).filter((payment) => {
    const payee = String(payment?.payee || '').toLowerCase();
    return normalizedCoachNames.some((coachName) => payee.includes(coachName));
  })].sort((left, right) => compareByDateDesc(left.date, right.date));
}

export function getStudentPayments(payments, studentId) {
  return (Array.isArray(payments) ? payments : [])
    .filter((payment) => payment.studentId === studentId)
    .sort((left, right) => compareByDateDesc(left.date, right.date));
}

export function getStudentSessions(sessions, studentId) {
  return (Array.isArray(sessions) ? sessions : [])
    .filter((session) => session.studentId === studentId)
    .sort((left, right) => compareByDateDesc(left.date, right.date));
}

export function isSessionCountedForUsage(session) {
  const status = String(session?.status || 'Completed').trim().toLowerCase();
  return status !== 'scheduled';
}

/** Return the next upcoming scheduled session for a student (date >= today). */
export function getNextScheduledSession(sessions, studentId) {
  const today = toISODate(new Date());
  return (Array.isArray(sessions) ? sessions : [])
    .filter((s) => s.studentId === studentId && String(s.status).toLowerCase() === 'scheduled' && s.date >= today)
    .sort((a, b) => compareByDateAsc(a.date, b.date))[0] || null;
}

export function getCurrentWeeklyPlan(weeklyPlans, studentId, weekStart = getStartOfWeek()) {
  if (!weeklyPlans || !studentId) return null;
  const key = getPlanId(studentId, typeof weekStart === 'string' ? weekStart : toISODate(weekStart));
  return weeklyPlans[key] || weeklyPlans[studentId] || null;
}

export function getStudentPracticeTests(practiceTests, studentId) {
  return (Array.isArray(practiceTests) ? practiceTests : [])
    .filter((test) => test.studentId === studentId)
    .sort(comparePracticeTests);
}

export function getLastPracticeTest(practiceTests, studentId) {
  const tests = getStudentPracticeTests(practiceTests, studentId);
  return tests[tests.length - 1] || null;
}

function getSectionScore(test, code) {
  const key = SECTION_CODE_TO_KEY[code];
  const value = test.sectionScores?.[code]
    ?? test.sectionScores?.[key]
    ?? test.sections?.[key]
    ?? test.sections?.[code]
    ?? null;
  if (value === null || value === undefined || value === '') return null;
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : null;
}

export function getStudentTrendSeries(practiceTests, studentId) {
  return getStudentPracticeTests(practiceTests, studentId).map((test) => ({
    label: `PT ${test.testNumber}`,
    ...DAT_SECTION_CODES.reduce((collection, code) => {
      collection[code] = getSectionScore(test, code);
      return collection;
    }, {}),
  }));
}

export function getStudentProgressSeries(student, practiceTests = []) {
  const tests = getStudentPracticeTests(practiceTests, student?.id);
  return tests.map((test) => ({
    label: `PT ${test.testNumber}`,
    score: (() => {
      const scores = DAT_SECTION_CODES
        .map((code) => getSectionScore(test, code))
        .filter((value) => value !== null);
      return scores.length > 0
        ? scores.reduce((sum, value) => sum + value, 0) / scores.length
        : 0;
    })(),
  }));
}

export function getRevenueSeries(payments) {
  const grouped = (Array.isArray(payments) ? payments : [])
    .sort((left, right) => compareByDateAsc(left.date, right.date))
    .reduce((collection, payment) => {
      const key = formatMonthKey(payment.date);
      collection[key] = (collection[key] || 0) + payment.amount;
      return collection;
    }, {});

  return Object.entries(grouped).map(([month, revenue]) => ({ month, revenue }));
}

function isCharge(payment) {
  return payment?.kind === 'Charge';
}

function getNetPaymentAmount(payment) {
  const amount = Number(payment?.amount) || 0;
  if (!amount) return 0;
  // Charges increase what's owed, not what's paid — handled separately.
  if (isCharge(payment)) return 0;
  return payment?.kind === 'Refund' || payment?.kind === 'Adjustment' ? -amount : amount;
}

/**
 * Detect and flag duplicate sessions (same student, same date, same hours).
 */
export function flagDuplicateSessions(sessions) {
  const seen = new Map();
  return sessions.map(session => {
    const key = `${session.studentId}|${session.date}|${session.hours || session.duration}`;
    if (seen.has(key)) {
      return { ...session, _isDuplicate: true };
    }
    seen.set(key, true);
    return { ...session, _isDuplicate: false };
  });
}

export function getStudentUsageSummary(student, sessions = []) {
  return getStudentUsageSummaryFromSessions(student, getStudentSessions(sessions, student?.id));
}

/**
 * Create a deduplication key for a payment record.
 * Two payments are considered duplicates if they have the same student, amount, date, and kind.
 */
function getPaymentDedupKey(payment) {
  return `${payment.studentId}|${payment.amount}|${payment.date}|${payment.kind || 'Payment'}`;
}

/**
 * Detect and flag duplicate payments.
 * Returns the same array with a `_isDuplicate` flag on duplicates.
 */
export function flagDuplicatePayments(payments) {
  const seen = new Map();
  return payments.map(payment => {
    const key = getPaymentDedupKey(payment);
    if (seen.has(key)) {
      return { ...payment, _isDuplicate: true };
    }
    seen.set(key, true);
    return { ...payment, _isDuplicate: false };
  });
}

/**
 * Deduplicate payments for calculation purposes.
 * Only keeps the first occurrence of each unique payment.
 */
function deduplicatePayments(payments) {
  const seen = new Set();
  return payments.filter(payment => {
    const key = getPaymentDedupKey(payment);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function getStudentPaymentSummary(student, payments = []) {
  return getStudentPaymentSummaryFromPayments(student, getStudentPayments(payments, student?.id));
}

export function getDerivedStudent(student, { sessions = [], payments = [] } = {}) {
  const usageSummary = getStudentUsageSummary(student, sessions);
  const paymentSummary = getStudentPaymentSummary(student, payments);

  return {
    ...student,
    packagePrice: paymentSummary.packagePrice,
    ...usageSummary,
    ...paymentSummary,
  };
}

export function getStudentInvoiceStatus(student) {
  if (!(student?.remainingBalance || student?.amountOwed) && (student?.amountPaid || 0) > 0) return 'Paid';
  if ((student?.amountPaid || 0) > 0 && (student?.remainingBalance || student?.amountOwed || 0) > 0) return 'Partial';
  if ((student?.remainingBalance || student?.amountOwed || 0) > 0) return 'Outstanding';
  return 'Not started';
}

export function getMqlStatsBySection(mqlEntries, studentId) {
  return getMqlStatsFromEntries(
    (Array.isArray(mqlEntries) ? mqlEntries : []).filter((entry) => entry.studentId === studentId),
  );
}

export function getMqlStatsBySectionAndErrorType(mqlEntries, studentId) {
  return (Array.isArray(mqlEntries) ? mqlEntries : [])
    .filter((entry) => entry.studentId === studentId)
    .reduce((collection, entry) => {
      if (!collection[entry.section]) collection[entry.section] = {};
      collection[entry.section][entry.errorType] = (collection[entry.section][entry.errorType] || 0) + 1;
      return collection;
    }, {});
}

export function getStudentDirectory(students, {
  payments = [],
  weeklyPlans = {},
  practiceTests = [],
  mqlEntries = [],
  sessions = [],
} = {}) {
  const sessionsByStudent = buildStudentRecordMap(sessions, compareByDateDesc);
  const paymentsByStudent = buildStudentRecordMap(payments, compareByDateDesc);
  const practiceTestsByStudent = buildStudentRecordMap(practiceTests, comparePracticeTests);
  const mqlEntriesByStudent = buildStudentRecordMap(mqlEntries);

  return (Array.isArray(students) ? students : []).map((student) => {
    const studentSessions = sessionsByStudent.get(student.id) || [];
    const studentPayments = paymentsByStudent.get(student.id) || [];
    const studentPracticeTests = practiceTestsByStudent.get(student.id) || [];
    const studentMqlEntries = mqlEntriesByStudent.get(student.id) || [];
    const dedupedStudentPayments = deduplicatePayments(studentPayments);
    const usageSummary = getStudentUsageSummaryFromSessions(student, studentSessions);
    const paymentSummary = getStudentPaymentSummaryFromPayments(student, studentPayments);
    const derivedStudent = {
      ...student,
      packagePrice: paymentSummary.packagePrice,
      ...usageSummary,
      ...paymentSummary,
    };
    const currentPlan = getCurrentWeeklyPlan(weeklyPlans, student.id);
    const latestPracticeTest = studentPracticeTests[studentPracticeTests.length - 1] || null;

    return {
      ...derivedStudent,
      paymentCount: dedupedStudentPayments.length,
      latestPayment: dedupedStudentPayments[0] || null,
      latestPracticeTest,
      invoiceStatus: getStudentInvoiceStatus(derivedStudent),
      currentPlan,
      currentPlanSummary: summarizeWeeklyPlan(currentPlan),
      mqlStats: getMqlStatsFromEntries(studentMqlEntries),
      studyAllocation: calculateStudyAllocation({
        ...derivedStudent,
        practiceTests: studentPracticeTests,
        mqlEntries: studentMqlEntries,
      }),
    };
  });
}

export function getCoachDashboardSnapshot({
  students,
  sessions = [],
  payments,
  weeklyPlans,
  practiceTests = [],
  mqlEntries = [],
  roster,
}) {
  const resolvedRoster = Array.isArray(roster)
    ? roster
    : getStudentDirectory(students, {
      payments,
      weeklyPlans,
      practiceTests,
      mqlEntries,
      sessions,
    });
  const totalCollected = resolvedRoster.reduce((sum, student) => sum + (Number(student.amountPaid) || 0), 0);
  const totalOutstanding = resolvedRoster.reduce((sum, student) => (
    sum + (Number(student.remainingBalance || student.amountOwed) || 0)
  ), 0);

  return {
    metrics: [
      { label: 'Student roster', value: resolvedRoster.length, helper: 'active student profiles' },
      { label: 'Collected to date', value: totalCollected, helper: 'derived from payment records' },
      { label: 'Outstanding balance', value: totalOutstanding, helper: `${resolvedRoster.filter((student) => (student.remainingBalance || student.amountOwed || 0) > 0).length} open balances` },
      { label: 'Practice tests logged', value: (Array.isArray(practiceTests) ? practiceTests.length : 0), helper: 'manual DAT test entries' },
    ],
    revenueSeries: getRevenueSeries(payments),
    roster: resolvedRoster,
  };
}

export function getCoachNotifications() {
  return [];
}
