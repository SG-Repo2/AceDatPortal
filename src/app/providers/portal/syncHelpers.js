import {
  getStudentPaymentSummary,
  getStudentUsageSummary,
  isSessionCountedForUsage,
} from '../../../utils/selectors';
import { normalizeStudent } from './normalizers';

export function getLoggedUsageHoursForStudent(studentId, sessions = []) {
  return (Array.isArray(sessions) ? sessions : [])
    .filter((session) => session.studentId === studentId && isSessionCountedForUsage(session))
    .reduce((sum, session) => sum + (Number(session.hours ?? session.duration) || 0), 0);
}

export function getLoggedPaymentTotalForStudent(studentId, payments = []) {
  return (Array.isArray(payments) ? payments : [])
    .filter((payment) => payment.studentId === studentId)
    .reduce((sum, payment) => {
      const amount = Number(payment?.amount) || 0;
      if (!amount) return sum;
      const signedAmount = payment?.kind === 'Refund' || payment?.kind === 'Adjustment'
        ? -amount
        : amount;
      return sum + signedAmount;
    }, 0);
}

export function hasExplicitBaseline(student, ...keys) {
  return keys.some((key) => student[key] != null && student[key] !== '');
}

export function hydrateStudentBaselines(students, { sessions = [], payments = [] } = {}) {
  return (Array.isArray(students) ? students : []).map((student) => {
    const loggedUsageHours = getLoggedUsageHoursForStudent(student.id, sessions);
    const loggedPaymentTotal = getLoggedPaymentTotalForStudent(student.id, payments);

    // Only use an explicit baseline when the raw record actually has one.
    // normalizeStudent defaults missing baselines to 0, which hides the
    // "not set" state.  We must check the RAW fields before that happens.
    const usageBaselineHours = hasExplicitBaseline(student, 'usageBaselineHours', 'hoursUsedBaseline')
      ? (Number(student.usageBaselineHours ?? student.hoursUsedBaseline) || 0)
      : Math.max((Number(student.usedHours) || 0) - loggedUsageHours, 0);

    const paymentBaselinePaid = hasExplicitBaseline(student, 'paymentBaselinePaid', 'amountPaidBaseline')
      ? (Number(student.paymentBaselinePaid ?? student.amountPaidBaseline) || 0)
      : Math.max((Number(student.amountPaid) || 0) - loggedPaymentTotal, 0);

    return normalizeStudent({
      ...student,
      usageBaselineHours,
      paymentBaselinePaid,
    });
  });
}

export function getStudentUsageSyncUpdates(student, sessions = []) {
  const usage = getStudentUsageSummary(student, sessions);
  return {
    usedHours: usage.hoursUsed,
    remainingHours: usage.remainingHours,
  };
}

export function getStudentPaymentSyncUpdates(student, payments = []) {
  const payment = getStudentPaymentSummary(student, payments);
  return {
    amountPaid: payment.totalPaid,
    remainingBalance: payment.outstanding,
  };
}
