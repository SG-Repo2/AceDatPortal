import {
  DAT_SECTION_CODES,
  SECTION_CODE_TO_KEY,
  calculateStudyAllocation,
  getPlanId,
  summarizeWeeklyPlan,
} from '../features/schedules/utils';
import { compareByDateAsc, compareByDateDesc, formatMonthKey, getStartOfWeek, toISODate } from './date';

export function getStudentMap(students) {
  return (Array.isArray(students) ? students : []).reduce((collection, student) => {
    collection[student.id] = student;
    return collection;
  }, {});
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

export function getCurrentWeeklyPlan(weeklyPlans, studentId, weekStart = getStartOfWeek()) {
  if (!weeklyPlans || !studentId) return null;
  const key = getPlanId(studentId, typeof weekStart === 'string' ? weekStart : toISODate(weekStart));
  return weeklyPlans[key] || weeklyPlans[studentId] || null;
}

export function getStudentPracticeTests(practiceTests, studentId) {
  return (Array.isArray(practiceTests) ? practiceTests : [])
    .filter((test) => test.studentId === studentId)
    .sort((left, right) => {
      if (left.testNumber !== right.testNumber) return left.testNumber - right.testNumber;
      return compareByDateAsc(left.date || left.takenOn, right.date || right.takenOn);
    });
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
    score: DAT_SECTION_CODES
      .map((code) => getSectionScore(test, code))
      .filter((value) => value !== null)
      .reduce((sum, value, _, values) => sum + (value / values.length), 0),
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

function getNetPaymentAmount(payment) {
  const amount = Number(payment?.amount) || 0;
  if (!amount) return 0;
  return payment?.kind === 'Refund' || payment?.kind === 'Adjustment' ? -amount : amount;
}

export function getStudentUsageSummary(student, sessions = []) {
  const totalPackageHours = Number(student?.totalPackageHours) || 0;
  const studentSessions = getStudentSessions(sessions, student?.id);

  if (studentSessions.length === 0) {
    const hoursUsed = Number(student?.usedHours) || 0;
    const remainingHours = Number(student?.remainingHours) || Math.max(totalPackageHours - hoursUsed, 0);
    return {
      totalPackageHours,
      hoursUsed,
      usedHours: hoursUsed,
      remainingHours,
      sessionCount: 0,
      latestSession: null,
    };
  }

  const hoursUsed = studentSessions.reduce((sum, session) => (
    sum + (Number(session.hours ?? session.duration) || 0)
  ), 0);
  const remainingHours = Math.max(totalPackageHours - hoursUsed, 0);

  return {
    totalPackageHours,
    hoursUsed,
    usedHours: hoursUsed,
    remainingHours,
    sessionCount: studentSessions.length,
    latestSession: studentSessions[0] || null,
  };
}

export function getStudentPaymentSummary(student, payments = []) {
  const studentPayments = getStudentPayments(payments, student?.id);
  const legacyAmountPaid = Number(student?.amountPaid) || 0;
  const legacyOutstanding = Number(student?.remainingBalance ?? student?.amountOwed) || 0;
  const basePackagePrice = Number(student?.packagePrice ?? (legacyAmountPaid + legacyOutstanding)) || 0;

  if (studentPayments.length === 0) {
    return {
      packagePrice: basePackagePrice,
      totalPaid: legacyAmountPaid,
      amountPaid: legacyAmountPaid,
      outstanding: legacyOutstanding,
      remainingBalance: legacyOutstanding,
      amountDue: legacyOutstanding,
      amountOwed: legacyOutstanding,
      paymentCount: 0,
      latestPayment: null,
    };
  }

  const totalPaid = studentPayments.reduce((sum, payment) => sum + getNetPaymentAmount(payment), 0);
  // If package price is unknown for a student, never show a negative balance.
  const packagePrice = Math.max(basePackagePrice, totalPaid);
  const outstanding = Math.max(packagePrice - totalPaid, 0);

  return {
    packagePrice,
    totalPaid,
    amountPaid: totalPaid,
    outstanding,
    remainingBalance: outstanding,
    amountDue: outstanding,
    amountOwed: outstanding,
    paymentCount: studentPayments.length,
    latestPayment: studentPayments[0] || null,
  };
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
  return (Array.isArray(mqlEntries) ? mqlEntries : [])
    .filter((entry) => entry.studentId === studentId)
    .reduce((collection, entry) => {
      collection[entry.section] = (collection[entry.section] || 0) + 1;
      return collection;
    }, {});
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

export function getStudentDirectory(students, payments, weeklyPlans, practiceTests = [], mqlEntries = [], sessions = []) {
  return (Array.isArray(students) ? students : []).map((student) => {
    const derivedStudent = getDerivedStudent(student, { sessions, payments });
    const studentPayments = getStudentPayments(payments, student.id);
    const currentPlan = getCurrentWeeklyPlan(weeklyPlans, student.id);
    const latestPracticeTest = getLastPracticeTest(practiceTests, student.id);

    return {
      ...derivedStudent,
      paymentCount: studentPayments.length,
      latestPayment: studentPayments[0] || null,
      latestPracticeTest,
      invoiceStatus: getStudentInvoiceStatus(derivedStudent),
      currentPlan,
      currentPlanSummary: summarizeWeeklyPlan(currentPlan),
      mqlStats: getMqlStatsBySection(mqlEntries, student.id),
      studyAllocation: calculateStudyAllocation({
        ...derivedStudent,
        practiceTests: getStudentPracticeTests(practiceTests, student.id),
        mqlEntries: (Array.isArray(mqlEntries) ? mqlEntries : []).filter((entry) => entry.studentId === student.id),
      }),
    };
  });
}

export function getCoachDashboardSnapshot({ students, sessions = [], payments, weeklyPlans, practiceTests = [], mqlEntries = [] }) {
  const roster = getStudentDirectory(students, payments, weeklyPlans, practiceTests, mqlEntries, sessions);
  const totalCollected = roster.reduce((sum, student) => sum + (Number(student.amountPaid) || 0), 0);
  const totalOutstanding = roster.reduce((sum, student) => (
    sum + (Number(student.remainingBalance || student.amountOwed) || 0)
  ), 0);

  return {
    metrics: [
      { label: 'Student roster', value: roster.length, helper: 'active student profiles' },
      { label: 'Collected to date', value: totalCollected, helper: 'derived from payment records' },
      { label: 'Outstanding balance', value: totalOutstanding, helper: `${roster.filter((student) => (student.remainingBalance || student.amountOwed || 0) > 0).length} open balances` },
      { label: 'Practice tests logged', value: (Array.isArray(practiceTests) ? practiceTests.length : 0), helper: 'manual DAT test entries' },
    ],
    revenueSeries: getRevenueSeries(payments),
    roster,
  };
}

export function getCoachNotifications() {
  return [];
}
