import { MQL_ERROR_TYPES } from '../../../data/manualWorkflow';
import { normalizeStudentProgram } from '../../../data/packageOptions';
import { toISODate } from '../../../utils/date';

const OFFICIAL_DAT_SCORE_KEYS = ['AA', 'TS', 'Bio', 'GChem', 'OChem', 'PAT', 'QR', 'RC'];

export function normalizeStudent(student) {
  if (!student?.id || !student?.name) return null;

  const amountPaid = Number(student.amountPaid ?? student.paymentSummary?.amountPaid ?? 0) || 0;
  const remainingBalance = Number(
    student.remainingBalance
      ?? student.amountOwed
      ?? student.paymentSummary?.remainingBalance
      ?? 0,
  ) || 0;
  const nextPaymentDate = student.nextPaymentDate
    || student.nextPaymentDue
    || student.paymentSummary?.nextPaymentDate
    || '';
  const packagePrice = Number(
    student.packagePrice
      ?? student.paymentSummary?.packagePrice
      ?? (amountPaid + remainingBalance),
  ) || 0;
  const datScores = OFFICIAL_DAT_SCORE_KEYS.reduce((collection, key) => {
    const value = student.datScores?.[key];
    if (value === '' || value === null || value === undefined) {
      collection[key] = null;
      return collection;
    }
    const numericValue = Number(value);
    collection[key] = Number.isFinite(numericValue) ? numericValue : null;
    return collection;
  }, {});

  return {
    _id: student._id || null,
    id: student.id,
    name: student.name.trim(),
    email: (student.email || '').trim().toLowerCase(),
    initials: student.initials
      || student.name
        .split(' ')
        .map((word) => word[0])
        .join('')
        .slice(0, 2)
        .toUpperCase(),
    color: student.color || student.accentColor || '#C9A84C',
    phone: student.phone || '',
    coach: student.coach || 'Thomas',
    status: student.status || 'Active',
    program: normalizeStudentProgram(student.program || student.focusArea || 'DAT Complete'),
    phase: student.phase || 'Foundation',
    testDate: student.testDate || student.targetExamDate || '',
    targetExamDate: student.testDate || student.targetExamDate || '',
    coachNote: student.coachNote || '',
    totalPackageHours: Number(student.totalPackageHours || 0) || 0,
    usedHours: Number(student.usedHours || 0) || 0,
    remainingHours: Number(student.remainingHours || 0) || 0,
    usageBaselineHours: Number(student.usageBaselineHours ?? student.hoursUsedBaseline ?? 0) || 0,
    weeklyCommitmentHours: Number(
      student.weeklyCommitmentHours
        ?? student.weeklyStudyHours
        ?? student.weeklyHours
        ?? 15,
    ) || 15,
    packagePrice,
    amountPaid,
    paymentBaselinePaid: Number(student.paymentBaselinePaid ?? student.amountPaidBaseline ?? 0) || 0,
    remainingBalance,
    amountDue: remainingBalance,
    amountOwed: remainingBalance,
    nextPaymentDate,
    nextPaymentDue: nextPaymentDate,
    installmentCount: Number(student.installmentCount || 0) || 0,
    installmentAmount: Number(student.installmentAmount || 0) || 0,
    nextInstallmentDate: student.nextInstallmentDate || '',
    datScores,
    datDate: student.datDate || '',
  };
}

export function normalizeMqlEntry(entry) {
  if (!entry?.studentId) return null;

  const rawErrorType = typeof entry.errorType === 'string' ? entry.errorType.trim() : '';
  const errorType = rawErrorType
    || (typeof entry.errorType === 'number' && entry.errorType > 0 ? `Type ${entry.errorType}` : '')
    || (MQL_ERROR_TYPES.find((type) => type.toLowerCase() === String(entry.category || '').toLowerCase()) || '');
  const confidence = entry.confidence === '' || entry.confidence === null || entry.confidence === undefined
    ? null
    : Number(entry.confidence);
  const questionReference = entry.questionReference
    || entry.questionRef
    || [entry.examNumber, entry.questionNumber].filter(Boolean).join(' #')
    || '';

  return {
    id: entry.id || entry._id || `mql-${Date.now()}`,
    _id: entry._id || null,
    studentId: entry.studentId,
    date: entry.date || (entry.createdAt ? entry.createdAt.split('T')[0] : toISODate(new Date())),
    createdAt: entry.createdAt || new Date().toISOString(),
    section: entry.section || '',
    errorType,
    questionReference,
    questionRef: questionReference,
    explanation: entry.explanation || entry.description || entry.whyMissed || entry.reasoning || '',
    description: entry.description || entry.explanation || entry.whyMissed || entry.reasoning || '',
    correctReasoning: entry.correctReasoning || entry.correction || entry.takeaway || '',
    correction: entry.correction || entry.correctReasoning || entry.takeaway || '',
    actionItem: entry.actionItem || entry.intervention || '',
    myAnswer: entry.myAnswer || '',
    correctAnswer: entry.correctAnswer || '',
    concept: entry.concept || '',
    patternFlag: entry.patternFlag || '',
    confidence: Number.isFinite(confidence) ? confidence : null,
    resolved: entry.resolved || false,
  };
}
