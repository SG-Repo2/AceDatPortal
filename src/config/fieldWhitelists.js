/**
 * Field whitelists for Airtable CRUD operations.
 * Only fields listed here are allowed to be written to Airtable.
 * Any unlisted fields are silently stripped and logged.
 */

export const STUDENT_FIELDS = new Set([
  'name', 'email', 'phone', 'coach', 'testDate', 'program', 'phase',
  'totalPackageHours', 'packagePrice', 'usedHours', 'remainingHours',
  'status', 'amountPaid', 'remainingBalance', 'nextPaymentDate',
  'installmentCount', 'installmentAmount', 'nextInstallmentDate',
  'weeklyCommitmentHours', 'coachNote', 'color', 'sections',
  'usageBaselineHours', 'paymentBaselinePaid',
  // DAT score fields
  'datScores',
]);

export const SESSION_FIELDS = new Set([
  'studentId', 'studentName', 'coach', 'date', 'hours', 'duration',
  'topicSummary', 'sessionType', 'homework', 'note', 'nextSteps', 'status',
]);

export const PAYMENT_FIELDS = new Set([
  'studentId', 'studentName', 'date', 'amount', 'kind', 'note',
  'payee', 'isTeamPayout',
]);

export const MQL_ENTRY_FIELDS = new Set([
  'studentId', 'section', 'topic', 'subtopic', 'questionReference',
  'errorType', 'confidence', 'patternFlag', 'retryResult', 'notes',
  'date', 'practiceTestId', 'questionNumber',
]);

export const WEEKLY_PLAN_FIELDS = new Set([
  'id', 'studentId', 'weekStart', 'days', 'status', 'summary',
  'coachNote', 'goals',
]);

/**
 * Strip any fields not on the whitelist.
 * Logs stripped fields to console for debugging.
 *
 * @param {Object} data — the data to sanitize
 * @param {Set} whitelist — allowed field names
 * @param {string} label — label for logging (e.g. "updateStudent")
 * @returns {Object} — sanitized data with only whitelisted fields
 */
export function sanitizeFields(data, whitelist, label = '') {
  if (!data || typeof data !== 'object') return data;

  const sanitized = {};
  const stripped = [];

  for (const [key, value] of Object.entries(data)) {
    // Always allow internal fields (_id, id)
    if (key === '_id' || key === 'id') {
      sanitized[key] = value;
      continue;
    }
    if (whitelist.has(key)) {
      sanitized[key] = value;
    } else {
      stripped.push(key);
    }
  }

  if (stripped.length > 0) {
    console.warn(`[AceTheDAT] ${label}: stripped non-whitelisted fields:`, stripped);
  }

  return sanitized;
}
