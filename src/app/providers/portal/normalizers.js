import { MQL_ERROR_TYPES } from '../../../data/manualWorkflow';
import { DAT_SECTIONS } from '../../../data/manualWorkflow';
import { SECTION_KEY_TO_CODE } from '../../../features/schedules/utils';
import { compareByDateDesc, toISODate } from '../../../utils/date';
import { normalizeStudentProgram } from '../../../data/packageOptions';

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

/** Normalize a session record to the provider contract. */
export function normalizeSession(session) {
  if (!session?.studentId) return null;
  const hours = Number(session.hours ?? session.duration) || 0;
  return {
    _id: session._id || null,
    id: session.id || session._id || `session-${Date.now()}`,
    studentId: session.studentId,
    studentName: session.studentName || '',
    coach: session.coach || 'Thomas',
    date: session.date || toISODate(new Date()),
    hours,
    duration: hours,
    topicSummary: session.topicSummary || session.summary || 'Coaching session',
    sessionType: session.sessionType || 'Tutoring',
    homework: session.homework || '',
    note: session.note || '',
    nextSteps: session.nextSteps || '',
    status: session.status || 'Completed',
  };
}

export function compareSessions(left, right) {
  return compareByDateDesc(left.date, right.date);
}

/** Normalize a practice-test payload from Airtable/local storage. */
export function normalizePracticeTest(record) {
  if (!record?.studentId) return null;
  const generatedId = record.id || record.testId || `pt-${Date.now()}`;

  const sections = DAT_SECTIONS.reduce((collection, section) => {
    const code = SECTION_KEY_TO_CODE[section];
    const rawValue = record.sections?.[section]
      ?? record.sectionScores?.[code]
      ?? record.sectionScores?.[section]
      ?? record[section]
      ?? record[code]
      ?? null;
    if (rawValue === '' || rawValue === null || rawValue === undefined) {
      collection[section] = null;
      return collection;
    }
    const numericValue = Number(rawValue);
    collection[section] = Number.isFinite(numericValue) ? numericValue : null;
    return collection;
  }, {});

  const sectionScores = Object.entries(SECTION_KEY_TO_CODE).reduce((collection, [sectionKey, code]) => {
    collection[code] = sections[sectionKey] ?? null;
    return collection;
  }, {});

  return {
    _id: record._id || null,
    id: generatedId,
    testId: generatedId,
    studentId: record.studentId,
    testNumber: Math.min(15, Math.max(1, Number(record.testNumber) || 1)),
    date: record.date || record.takenOn || toISODate(new Date()),
    takenOn: record.takenOn || record.date || toISODate(new Date()),
    sections,
    sectionScores,
    notes: record.notes || '',
    createdAt: record.createdAt || new Date().toISOString(),
  };
}

export function comparePracticeTests(left, right) {
  if (left.testNumber !== right.testNumber) {
    return left.testNumber - right.testNumber;
  }
  return new Date(left.takenOn).getTime() - new Date(right.takenOn).getTime();
}

/** Normalize student payment rows from Airtable/local storage. */
export function normalizeStudentPayment(payment) {
  if (!payment?.studentId) return null;
  return {
    id: payment.id || payment._id || `pay-${Date.now()}`,
    _id: payment._id || null,
    studentId: payment.studentId,
    date: payment.date || toISODate(new Date()),
    amount: Number(payment.amount) || 0,
    method: payment.method || 'Manual',
    note: payment.note || '',
    kind: payment.kind || 'Payment',
  };
}

export function normalizeTeamPayment(payment) {
  return {
    id: payment.id || payment._id || `team-${Date.now()}`,
    _id: payment._id || null,
    payee: payment.payee || '',
    date: payment.date || toISODate(new Date()),
    amount: Number(payment.amount) || 0,
    method: payment.method || 'Manual',
    note: payment.note || '',
    isTeamPayout: true,
  };
}
