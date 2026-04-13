import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { getPlanId } from '../../features/schedules/utils';
import {
  DAT_SECTIONS,
  MQL_ERROR_TYPES,
  WEEKDAY_META,
  createEmptySectionScores,
} from '../../data/manualWorkflow';
import { SECTION_KEY_TO_CODE } from '../../features/schedules/utils';
import { compareByDateDesc, getStartOfWeek, toISODate } from '../../utils/date';
import { sessions as sessionSeeds } from '../../data/sessions';
import { normalizeStudentProgram } from '../../data/packageOptions';
import { seedLocalPortalStorage } from '../../lib/localSeedStorage';
import { STUDENT_FIELDS, SESSION_FIELDS, PAYMENT_FIELDS, MQL_ENTRY_FIELDS, sanitizeFields } from '../../config/fieldWhitelists';
import {
  COACH_SPECIALTIES,
  getCoachProfile,
  isMasterCoach,
} from '../../config/coachProfiles';
import {
  getCoachDashboardSnapshot,
  getStudentDirectory,
  getStudentUsageSummary,
  getStudentPaymentSummary,
  isSessionCountedForUsage,
} from '../../utils/selectors';

// ── Airtable imports ────────────────────────────────────────────────
import { isAirtableConfigured } from '../../lib/airtable/config';
import { createFarwaCrud } from '../../hooks/useFarwaData';
import { enqueueRetry, onQueueChange, getQueueState } from '../../lib/airtable/retryQueue';
import {
  Students as ATStudents,
  Sessions as ATSessions,
  Payments as ATPayments,
  MQLEntries as ATMQLEntries,
  WeeklyPlans as ATWeeklyPlans,
  Users as ATUsers,
  PracticeTests as ATPracticeTests,
  TaskCompletion as ATTaskCompletion,
  StudentNotes as ATStudentNotes,
  Applications as ATApplications,
  PersonalStatements as ATPersonalStatements,
  MeetingNotes as ATMeetingNotes,
  SchoolLists as ATSchoolLists,
  Milestones as ATMilestones,
  CoachFlags as ATCoachFlags,
  CycleStages as ATCycleStages,
  DocumentStatus as ATDocumentStatus,
  CoachSessionNotes as ATCoachSessionNotes,
  StudentIntakes as ATStudentIntakes,
  DraftSchoolLists as ATDraftSchoolLists,
  AppTracker as ATAppTracker,
  Flashcards as ATFlashcards,
  ReviewHistory as ATReviewHistory,
} from '../../lib/airtable/tables';
import { scheduleReview, getDueCards, getCardStats, createCard } from '../../lib/fsrs';
import { generateFlashcardsFromMQL } from '../../lib/mqlToFlashcard';

const PortalContext = createContext(null);

// ── Feature flags ───────────────────────────────────────────────────
const USE_AIRTABLE = isAirtableConfigured();
const IS_PRODUCTION = typeof window !== 'undefined' && window.location.hostname !== 'localhost';
const DEMO_DATA_ENABLED = import.meta.env.VITE_ENABLE_DEMO_DATA === 'true';

// ── Password Hashing with PBKDF2 (Web Crypto API) ────────────────
const PBKDF2_ITERATIONS = 100000;

function arrayBufferToHex(buffer) {
  return Array.from(new Uint8Array(buffer), b => b.toString(16).padStart(2, '0')).join('');
}

function hexToArrayBuffer(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
  }
  return bytes.buffer;
}

/**
 * Hash a password with PBKDF2.
 * Returns { hash, salt } where salt is a hex string.
 * If a salt is provided, it will be reused (for verification).
 */
async function hashPasswordPBKDF2(password, existingSalt) {
  const encoder = new TextEncoder();
  const salt = existingSalt
    ? new Uint8Array(hexToArrayBuffer(existingSalt))
    : crypto.getRandomValues(new Uint8Array(16));

  const keyMaterial = await crypto.subtle.importKey(
    'raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']
  );
  const hashBuffer = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    keyMaterial,
    256,
  );

  return {
    hash: arrayBufferToHex(hashBuffer),
    salt: arrayBufferToHex(salt.buffer),
  };
}

/**
 * Legacy SHA-256 hash for backwards compatibility during migration.
 * New passwords should always use hashPasswordPBKDF2.
 */
async function hashPasswordLegacy(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + 'acethedat-salt-2026');
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return arrayBufferToHex(hashBuffer);
}

/**
 * Verify a password against a stored credential.
 * Supports both legacy (SHA-256) and new (PBKDF2) formats.
 * PBKDF2 hashes are stored as "pbkdf2:<salt>:<hash>".
 */
async function verifyPassword(password, storedPassword) {
  // Plaintext match (Airtable stores plaintext for now)
  if (storedPassword === password) return true;

  // PBKDF2 format: "pbkdf2:<salt>:<hash>"
  if (storedPassword?.startsWith('pbkdf2:')) {
    const [, salt, hash] = storedPassword.split(':');
    const result = await hashPasswordPBKDF2(password, salt);
    return result.hash === hash;
  }

  // Legacy SHA-256 match
  const legacyHash = await hashPasswordLegacy(password);
  return storedPassword === legacyHash;
}

/**
 * Hash a password for storage using the new PBKDF2 format.
 * Returns a string like "pbkdf2:<salt>:<hash>".
 */
async function hashPasswordForStorage(password) {
  const { hash, salt } = await hashPasswordPBKDF2(password);
  return `pbkdf2:${salt}:${hash}`;
}

// ── Session timeout constants ────────────────────────────────────
const SESSION_TIMEOUT_MS = 4 * 60 * 60 * 1000; // 4 hours
const SESSION_IDLE_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes idle

// ── localStorage keys (fallback when Airtable is not configured) ───
const LS_SESSION = 'acethedat.session';
const LS_USERS = 'acethedat.users';
const LS_STUDENTS = 'acethedat.students';
const LS_SESSIONS = 'acethedat.sessions';
const LS_WEEKLY_PLANS = 'acethedat.weeklyPlans';
const LS_TASK_COMPLETION = 'acethedat.taskCompletion';
const LS_NOTES = 'acethedat.notes';
const LS_MQL_ENTRIES = 'acethedat.mqlEntries';
const LS_PRACTICE_TESTS = 'acethedat.practiceTests';
const LS_STUDENT_PAYMENTS = 'acethedat.studentPayments';
const LS_TEAM_PAYMENTS = 'acethedat.teamPayments';

// ── Coach names used to filter specialist students ──────
// Students with Coach = 'Farwa' in Airtable are application coaching students.
// Students with Coach = 'Sarah' in Airtable are PAT & QR coaching students.
// No more hardcoded IDs — just set the Coach field on the student record.
const APP_COACHING_COACH_NAME = 'Farwa';
const PAT_QR_COACH_NAME = 'Sarah';
const OFFICIAL_DAT_SCORE_KEYS = ['AA', 'TS', 'Bio', 'GChem', 'OChem', 'PAT', 'QR', 'RC'];

const LEGACY_DEMO_EMAIL_SUFFIX = '.demo';
// ── Validate required environment variables ─────────────────────────
const _requiredCoachEmail = import.meta.env.VITE_COACH_EMAIL;
const _requiredCoachPassword = import.meta.env.VITE_COACH_PASSWORD;
const _requiredCoachName = import.meta.env.VITE_COACH_NAME;

if (!_requiredCoachEmail || !_requiredCoachPassword || !_requiredCoachName) {
  console.error(
    '[AceTheDAT] FATAL: Missing required environment variables.\n' +
    'Set VITE_COACH_EMAIL, VITE_COACH_PASSWORD, and VITE_COACH_NAME in your .env file.\n' +
    'See .env.example for instructions.'
  );
}

const DEFAULT_BOOTSTRAP_COACH_PROFILE = getCoachProfile({
  name: _requiredCoachName || '',
  role: 'coach',
  homePath: '/coach/dashboard',
});

const BOOTSTRAP_COACH_ACCOUNT = Object.freeze({
  email: _requiredCoachEmail || '',
  password: _requiredCoachPassword || '',
  profileId: 'coach-thomas',
  role: 'coach',
  name: _requiredCoachName || '',
  studentId: null,
  homePath: DEFAULT_BOOTSTRAP_COACH_PROFILE.homePath,
  coachRoles: DEFAULT_BOOTSTRAP_COACH_PROFILE.roles,
  coachSpecialties: DEFAULT_BOOTSTRAP_COACH_PROFILE.specialties,
  coachScope: DEFAULT_BOOTSTRAP_COACH_PROFILE.scope,
});

function readLS(key) {
  if (typeof window === 'undefined') return null;
  try {
    return JSON.parse(window.localStorage.getItem(key));
  } catch {
    return null;
  }
}

function writeLS(key, value) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

function isPerfDebugEnabled() {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem('acedat.debugPerf') === '1';
  } catch {
    return false;
  }
}

function startPerfTimer() {
  if (typeof performance === 'undefined' || !isPerfDebugEnabled()) return null;
  return performance.now();
}

function endPerfTimer(label, start, meta) {
  if (start == null || typeof performance === 'undefined') return;
  const duration = performance.now() - start;
  if (meta) {
    console.info(`[AceTheDAT perf] ${label}: ${duration.toFixed(1)}ms`, meta);
    return;
  }
  console.info(`[AceTheDAT perf] ${label}: ${duration.toFixed(1)}ms`);
}

function scheduleNonCriticalWork(work, timeout = 1500) {
  if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(() => work(), { timeout });
    return;
  }
  setTimeout(work, timeout);
}

function getTodayLabel() {
  return new Date().toLocaleDateString('en-US', { weekday: 'long' });
}

function formatWeekLabel(weekStart) {
  if (!weekStart) return 'This Week';
  const start = new Date(`${weekStart}T00:00:00`);
  if (Number.isNaN(start.valueOf())) return 'This Week';
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  const startLabel = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const endLabel = end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  return `${startLabel} - ${endLabel}`;
}

function isLegacyDemoEmail(email) {
  return typeof email === 'string' && email.toLowerCase().endsWith(LEGACY_DEMO_EMAIL_SUFFIX);
}

function filterLegacyDemoStudents(students) {
  return (Array.isArray(students) ? students : []).filter((student) => !isLegacyDemoEmail(student?.email));
}

function getNextStudentId(students) {
  const nextNumber = (Array.isArray(students) ? students : []).reduce((max, student) => {
    const numericId = Number(String(student?.id || '').replace(/\D/g, ''));
    return Number.isFinite(numericId) ? Math.max(max, numericId) : max;
  }, 0) + 1;

  return `S${String(nextNumber).padStart(2, '0')}`;
}

function filterStudentScopedList(records, validStudentIds) {
  return (Array.isArray(records) ? records : []).filter((record) => validStudentIds.has(record?.studentId));
}

function filterStudentScopedMap(records, validStudentIds) {
  return Object.entries(records || {}).reduce((collection, [key, value]) => {
    const studentId = value?.studentId || key.split(':')[0] || key;
    if (validStudentIds.has(studentId)) {
      collection[key] = value;
    }
    return collection;
  }, {});
}

function normalizeUsers(users) {
  const list = Array.isArray(users) ? users : Object.values(users || {});
  const normalized = list.reduce((collection, user) => {
    if (!user?.email) return collection;
    collection[user.email.toLowerCase()] = {
      ...user,
      email: user.email.toLowerCase(),
      coachRoles: user.coachRoles ?? user.roles ?? [],
      coachSpecialties: user.coachSpecialties ?? user.specialties ?? [],
      coachFeatureFlags: user.coachFeatureFlags ?? user.featureFlags ?? [],
      coachScope: user.coachScope ?? user.scope ?? '',
      coachSlug: user.coachSlug ?? user.slug ?? '',
    };
    return collection;
  }, {});

  if (!normalized[BOOTSTRAP_COACH_ACCOUNT.email]) {
    normalized[BOOTSTRAP_COACH_ACCOUNT.email] = BOOTSTRAP_COACH_ACCOUNT;
  }

  return normalized;
}

function getCoachSessionFields(account) {
  if (account?.role !== 'coach') return {};

  return {
    coachRoles: account.coachRoles ?? account.roles ?? [],
    coachSpecialties: account.coachSpecialties ?? account.specialties ?? [],
    coachFeatureFlags: account.coachFeatureFlags ?? account.featureFlags ?? [],
    coachScope: account.coachScope ?? account.scope ?? '',
    coachSlug: account.coachSlug ?? account.slug ?? '',
  };
}

function getHomePathForAccount(account) {
  if (!account) return '/';
  if (account.homePath) return account.homePath;
  if (account.role === 'coach') return getCoachProfile(account).homePath;
  return '/student/dashboard';
}

function createSessionState(account, extra = {}) {
  return {
    email: account.email,
    profileId: account.profileId,
    role: account.role,
    name: account.name,
    studentId: account.studentId,
    homePath: getHomePathForAccount(account),
    ...getCoachSessionFields(account),
    ...extra,
  };
}

function createProfileState(account) {
  return {
    id: account.profileId,
    role: account.role,
    name: account.name,
    email: account.email || '',
    studentId: account.studentId || null,
    homePath: getHomePathForAccount(account),
    ...getCoachSessionFields(account),
    label: account.role === 'coach' ? 'Coach Workspace' : `${account.name} Portal`,
  };
}

function normalizeSession(session) {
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

function compareSessions(left, right) {
  return compareByDateDesc(left.date, right.date);
}

function normalizeStudent(student) {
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

function getLoggedUsageHoursForStudent(studentId, sessions = []) {
  return (Array.isArray(sessions) ? sessions : [])
    .filter((session) => session.studentId === studentId && isSessionCountedForUsage(session))
    .reduce((sum, session) => sum + (Number(session.hours ?? session.duration) || 0), 0);
}

function getLoggedPaymentTotalForStudent(studentId, payments = []) {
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

function hasExplicitBaseline(student, ...keys) {
  return keys.some((key) => student[key] != null && student[key] !== '');
}

function hydrateStudentBaselines(students, { sessions = [], payments = [] } = {}) {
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

function getStudentUsageSyncUpdates(student, sessions = []) {
  const usage = getStudentUsageSummary(student, sessions);
  return {
    usedHours: usage.hoursUsed,
    remainingHours: usage.remainingHours,
  };
}

function getStudentPaymentSyncUpdates(student, payments = []) {
  const payment = getStudentPaymentSummary(student, payments);
  return {
    amountPaid: payment.totalPaid,
    remainingBalance: payment.outstanding,
  };
}

function getPlanTimestamp(plan) {
  return new Date(
    plan?.publishedAt
      || plan?.savedAt
      || plan?.createdAt
      || plan?.weekStart
      || plan?.weekOf
      || 0,
  ).getTime();
}

function getPlanWeekStart(plan) {
  return plan?.weekStart || plan?.weekOf || toISODate(getStartOfWeek());
}

function createEmptyPlanTask(dayKey, taskIndex = 0) {
  return {
    id: `${dayKey.toLowerCase()}-${Date.now()}-${taskIndex}`,
    text: '',
    minutes: 45,
    mins: 45,
    note: '',
  };
}

function normalizePlanTask(task, dayKey, taskIndex) {
  const minutes = Number(task?.minutes ?? task?.mins ?? 45) || 45;
  return {
    ...task,
    id: task?.id || `${dayKey.toLowerCase()}-${taskIndex}`,
    text: task?.text || task?.title || task?.topic || '',
    minutes,
    mins: minutes,
    note: task?.note || '',
  };
}

function normalizePlanDay(day, index) {
  const meta = WEEKDAY_META[index];
  const dayKey = day?.id || meta.key;
  const label = day?.label || meta.label;

  return {
    ...meta,
    ...day,
    id: dayKey,
    label,
    short: day?.short || meta.short,
    isToday: label === getTodayLabel(),
    tasks: (day?.tasks || []).map((task, taskIndex) => normalizePlanTask(task, dayKey, taskIndex)),
  };
}

function createEmptyWeeklyPlan(studentId, weekStart = toISODate(getStartOfWeek())) {
  return {
    id: getPlanId(studentId, weekStart),
    studentId,
    weekStart,
    weekOf: weekStart,
    weekLabel: formatWeekLabel(weekStart),
    status: 'draft',
    days: WEEKDAY_META.map((day, index) => normalizePlanDay(day, index)),
  };
}

function normalizeWeeklyPlan(plan) {
  if (!plan) return null;

  const weekStart = getPlanWeekStart(plan);
  const basePlan = createEmptyWeeklyPlan(plan.studentId, weekStart);

  if (Array.isArray(plan.days)) {
    return {
      ...basePlan,
      ...plan,
      id: getPlanId(plan.studentId, weekStart),
      weekStart,
      weekOf: plan.weekOf || weekStart,
      weekLabel: plan.weekLabel || formatWeekLabel(weekStart),
      status: plan.status || 'draft',
      days: WEEKDAY_META.map((meta, index) => normalizePlanDay(plan.days[index] || meta, index)),
    };
  }

  if (plan.days && typeof plan.days === 'object') {
    return {
      ...basePlan,
      ...plan,
      id: getPlanId(plan.studentId, weekStart),
      weekStart,
      weekOf: plan.weekOf || weekStart,
      weekLabel: plan.weekLabel || formatWeekLabel(weekStart),
      status: plan.status || 'draft',
      days: WEEKDAY_META.map((meta, index) => normalizePlanDay({
        ...meta,
        tasks: plan.days[meta.key] || [],
      }, index)),
    };
  }

  return basePlan;
}

function normalizeStoredWeeklyPlans(plans, validStudentIds) {
  return Object.entries(plans || {}).reduce((collection, [, plan]) => {
    const studentId = plan?.studentId;
    if (!studentId || (validStudentIds && !validStudentIds.has(studentId))) return collection;
    const normalizedPlan = normalizeWeeklyPlan(plan);
    if (!normalizedPlan) return collection;
    collection[normalizedPlan.id] = normalizedPlan;
    return collection;
  }, {});
}

function buildWeeklyPlanHistory(plans) {
  const history = {};

  Object.values(plans || {}).forEach((plan) => {
    if (!plan?.studentId) return;
    if (!history[plan.studentId]) {
      history[plan.studentId] = [];
    }
    history[plan.studentId].push(plan);
  });

  Object.keys(history).forEach((studentId) => {
    history[studentId].sort((left, right) => getPlanTimestamp(right) - getPlanTimestamp(left));
  });

  return history;
}

function getCurrentWeeklyPlanRecord(weeklyPlans, studentId, weekStart = toISODate(getStartOfWeek())) {
  if (!weeklyPlans || !studentId) return null;
  return weeklyPlans[getPlanId(studentId, weekStart)] || null;
}

function getLatestWeeklyPlanRecord(weeklyPlans, studentId) {
  return Object.values(weeklyPlans || {})
    .filter((plan) => plan?.studentId === studentId)
    .sort((left, right) => getPlanTimestamp(right) - getPlanTimestamp(left))[0] || null;
}

function getLatestPublishedPlanRecord(weeklyPlans, studentId) {
  return Object.values(weeklyPlans || {})
    .filter((plan) => plan?.studentId === studentId && plan?.status === 'published')
    .sort((left, right) => getPlanTimestamp(right) - getPlanTimestamp(left))[0] || null;
}

function getPreferredStudentPlan(weeklyPlans, studentId) {
  return (
    getCurrentWeeklyPlanRecord(weeklyPlans, studentId)
    || getLatestPublishedPlanRecord(weeklyPlans, studentId)
    || getLatestWeeklyPlanRecord(weeklyPlans, studentId)
    || null
  );
}

function normalizeMqlEntry(entry) {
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

function normalizePracticeTest(record) {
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

function comparePracticeTests(left, right) {
  if (left.testNumber !== right.testNumber) {
    return left.testNumber - right.testNumber;
  }
  return new Date(left.takenOn).getTime() - new Date(right.takenOn).getTime();
}

function normalizeStudentPayment(payment) {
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

function normalizeTeamPayment(payment) {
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


// ════════════════════════════════════════════════════════════════════
// PROVIDER COMPONENT
// ════════════════════════════════════════════════════════════════════

export function PortalProvider({ children }) {
  const [session, setSession] = useState(null);
  const [currentProfile, setCurrentProfile] = useState(null);
  const [usersByEmail, setUsersByEmail] = useState({});
  const [currentStudent, setCurrentStudent] = useState(null);
  const [students, setStudents] = useState([]);
  const [weeklyPlans, setWeeklyPlans] = useState({});
  const [weeklyPlanHistory, setWeeklyPlanHistory] = useState({});
  const [taskCompletion, setTaskCompletion] = useState({});
  const [notes, setNotes] = useState({});
  const [mqlEntries, setMqlEntries] = useState([]);
  const [practiceTests, setPracticeTests] = useState([]);
  const [studentPayments, setStudentPayments] = useState([]);
  const [teamPayments, setTeamPayments] = useState([]);
  const [sessions, setSessions] = useState([]);
  // ── Farwa application coaching state ──────────────────────────
  const [applications, setApplications] = useState([]);
  const [personalStatements, setPersonalStatements] = useState([]);
  const [meetingNotes, setMeetingNotes] = useState([]);
  const [schoolLists, setSchoolLists] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [coachFlags, setCoachFlags] = useState([]);
  const [cycleStages, setCycleStages] = useState([]);
  const [documentStatus, setDocumentStatus] = useState([]);
  const [coachSessionNotes, setCoachSessionNotes] = useState([]);
  const [studentIntakes, setStudentIntakes] = useState([]);
  const [draftSchoolLists, setDraftSchoolLists] = useState([]);
  const [appTracker, setAppTracker] = useState([]);
  const [flashcards, setFlashcards] = useState([]);
  const [reviewHistory, setReviewHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dataLoadError, setDataLoadError] = useState(null);
  const [dataIntegrityWarnings, setDataIntegrityWarnings] = useState([]);
  const [syncPending, setSyncPending] = useState(0);

  // ── Track retry queue state ───────────────────────────────────────
  useEffect(() => {
    setSyncPending(getQueueState().pending);
    return onQueueChange(({ pending }) => setSyncPending(pending));
  }, []);

  // ── Load all data from Airtable or localStorage ─────────────────
  // sessionHint: { role, studentId } — used to scope queries for students
  const loadAllData = useCallback(async (sessionHint) => {
    const loadTimer = startPerfTimer();

    if (USE_AIRTABLE) {
      // ── AIRTABLE PATH ──────────────────────────────────────────
      try {
        const isStudentLogin = sessionHint?.role === 'student' && sessionHint?.studentId;
        const studentId = isStudentLogin ? sessionHint.studentId : null;
        const coreTimer = startPerfTimer();
        const [
          atStudents,
          atSessions,
          atMqlEntries,
          atStudentPay,
          atTeamPay,
          atPlans,
          atUsers,
        ] = await Promise.all([
          isStudentLogin
            ? ATStudents.getByPortalId(studentId).then((student) => (student ? [student] : []))
            : ATStudents.list(),
          isStudentLogin ? ATSessions.listForStudent(studentId) : ATSessions.list(),
          isStudentLogin ? ATMQLEntries.listForStudent(studentId) : ATMQLEntries.list(),
          isStudentLogin ? ATPayments.listForStudent(studentId) : ATPayments.listStudentPayments(),
          isStudentLogin ? Promise.resolve([]) : ATPayments.listTeamPayments(),
          isStudentLogin ? ATWeeklyPlans.listForStudent(studentId) : ATWeeklyPlans.list(),
          ATUsers.list(),
        ]);
        endPerfTimer('portal.loadAllData.core', coreTimer, {
          role: sessionHint?.role || 'anonymous',
          students: atStudents.length,
          sessions: atSessions.length,
          payments: atStudentPay.length,
        });

        // Raw Airtable records — do NOT normalizeStudent before hydration.
        // hydrateStudentBaselines needs the raw fields to detect whether
        // baseline values are explicitly set vs. absent.
        //
        // COACH DATA SCOPING: If a coach is logged in, only show their students
        // — UNLESS they are a master coach (portal owner), who sees ALL students.
        const isCoachLogin = sessionHint?.role === 'coach';
        const coachName = sessionHint?.name || BOOTSTRAP_COACH_ACCOUNT.name;
        const rawStudents = isCoachLogin && !isMasterCoach(sessionHint)
          ? atStudents.filter(s => s.coach === coachName)
          : atStudents;
        const loadedUsers = normalizeUsers(atUsers);
        setUsersByEmail(loadedUsers);
        writeLS(LS_USERS, loadedUsers);

        const loadedSessions = atSessions
          .map(normalizeSession)
          .filter(Boolean)
          .sort(compareSessions);
        setSessions(loadedSessions);
        writeLS(LS_SESSIONS, loadedSessions);

        const loadedMql = atMqlEntries
          .map(normalizeMqlEntry)
          .filter(Boolean);
        setMqlEntries(loadedMql);

        const loadedStudentPayments = atStudentPay
          .map(normalizeStudentPayment)
          .filter(Boolean);
        setStudentPayments(loadedStudentPayments);

        // Hydrate baselines from raw records, then normalize inside.
        const hydratedStudents = hydrateStudentBaselines(rawStudents, {
          sessions: loadedSessions,
          payments: loadedStudentPayments,
        }).filter(Boolean);
        setStudents(hydratedStudents);

        scheduleNonCriticalWork(() => {
          hydratedStudents.forEach((student) => {
            const raw = rawStudents.find((record) => record._id === student._id);
            if (!raw?._id) return;
            const needsBaselineWrite =
              raw.usageBaselineHours == null || raw.paymentBaselinePaid == null;
            if (!needsBaselineWrite) return;

            ATStudents.update(raw._id, {
              usageBaselineHours: student.usageBaselineHours,
              paymentBaselinePaid: student.paymentBaselinePaid,
            }).catch((err) => {
              console.error(`[AceTheDAT] Baseline back-fill failed for ${student.name}:`, err);
            });
          });
        });

        const loadedTeamPayments = atTeamPay
          .map(normalizeTeamPayment);
        setTeamPayments(loadedTeamPayments);

        // Convert plans list → keyed map
        const plansMap = {};
        atPlans.forEach((plan) => {
          const normalizedPlan = normalizeWeeklyPlan(plan);
          if (normalizedPlan) {
            plansMap[normalizedPlan.id] = normalizedPlan;
          }
        });
        setWeeklyPlans(plansMap);
        writeLS(LS_WEEKLY_PLANS, plansMap);
        setWeeklyPlanHistory(buildWeeklyPlanHistory(plansMap));

        const supplementalTimer = startPerfTimer();
        const [
          taskResult,
          notesResult,
          practiceTestsResult,
          flashcardsResult,
          farwaResult,
          farwaV3Result,
          appStrategyResult,
        ] = await Promise.allSettled([
          isStudentLogin ? ATTaskCompletion.listForStudent(studentId) : ATTaskCompletion.list(),
          isStudentLogin ? ATStudentNotes.listForStudent(studentId) : ATStudentNotes.list(),
          isStudentLogin ? ATPracticeTests.listForStudent(studentId) : ATPracticeTests.list(),
          (async () => {
            const [atCards, atReviews] = await Promise.all([
              isStudentLogin ? ATFlashcards.listForStudent(studentId) : ATFlashcards.list(),
              isStudentLogin ? ATReviewHistory.listForStudent(studentId) : Promise.resolve([]),
            ]);
            return { atCards, atReviews };
          })(),
          (async () => {
            const [atApps, atStatements, atMeetings, atSchools, atMilestones] = await Promise.all([
              isStudentLogin ? ATApplications.listForStudent(studentId) : ATApplications.list(),
              isStudentLogin ? ATPersonalStatements.listForStudent(studentId) : ATPersonalStatements.list(),
              isStudentLogin ? ATMeetingNotes.listForStudent(studentId) : ATMeetingNotes.list(),
              isStudentLogin ? ATSchoolLists.listForStudent(studentId) : ATSchoolLists.list(),
              isStudentLogin ? ATMilestones.listForStudent(studentId) : ATMilestones.list(),
            ]);
            return { atApps, atStatements, atMeetings, atSchools, atMilestones };
          })(),
          (async () => {
            const [atFlags, atCycle, atDocs, atSessNotes] = await Promise.all([
              isStudentLogin ? Promise.resolve([]) : ATCoachFlags.list(),
              isStudentLogin ? ATCycleStages.listForStudent(studentId) : ATCycleStages.list(),
              isStudentLogin ? ATDocumentStatus.listForStudent(studentId) : ATDocumentStatus.list(),
              isStudentLogin ? ATCoachSessionNotes.listForStudent(studentId) : ATCoachSessionNotes.list(),
            ]);
            return { atFlags, atCycle, atDocs, atSessNotes };
          })(),
          (async () => {
            const [atIntakes, atDrafts, atTracker] = await Promise.all([
              isStudentLogin ? ATStudentIntakes.listForStudent(studentId) : ATStudentIntakes.list(),
              isStudentLogin ? ATDraftSchoolLists.listForStudent(studentId) : ATDraftSchoolLists.list(),
              isStudentLogin ? ATAppTracker.listForStudent(studentId) : ATAppTracker.list(),
            ]);
            return { atIntakes, atDrafts, atTracker };
          })(),
        ]);
        endPerfTimer('portal.loadAllData.supplemental', supplementalTimer, {
          role: sessionHint?.role || 'anonymous',
        });

        const taskMap = {};
        if (taskResult.status === 'fulfilled') {
          taskResult.value.forEach((task) => {
            if (task.key) taskMap[task.key] = task.completed;
          });
          setTaskCompletion(taskMap);
          writeLS(LS_TASK_COMPLETION, taskMap);
        } else {
          console.error('[AceTheDAT] Airtable load task completion failed:', taskResult.reason);
          setTaskCompletion(readLS(LS_TASK_COMPLETION) || {});
        }

        const notesMap = {};
        if (notesResult.status === 'fulfilled') {
          notesResult.value.forEach((note) => {
            if (note.key) notesMap[note.key] = note.text;
          });
          setNotes(notesMap);
          writeLS(LS_NOTES, notesMap);
        } else {
          console.error('[AceTheDAT] Airtable load notes failed:', notesResult.reason);
          setNotes(readLS(LS_NOTES) || {});
        }

        if (practiceTestsResult.status === 'fulfilled') {
          const normalizedPTs = practiceTestsResult.value
            .map(normalizePracticeTest)
            .filter(Boolean)
            .sort(comparePracticeTests);
          setPracticeTests(normalizedPTs);
        } else {
          console.error('[AceTheDAT] Airtable load practice tests failed:', practiceTestsResult.reason);
          setPracticeTests([]);
        }

        if (flashcardsResult.status === 'fulfilled') {
          setFlashcards(flashcardsResult.value.atCards);
          setReviewHistory(flashcardsResult.value.atReviews);
        } else {
          console.error('[AceTheDAT] Airtable load flashcards failed:', flashcardsResult.reason);
        }

        if (farwaResult.status === 'fulfilled') {
          setApplications(farwaResult.value.atApps);
          setPersonalStatements(farwaResult.value.atStatements);
          setMeetingNotes(farwaResult.value.atMeetings);
          setSchoolLists(farwaResult.value.atSchools);
          setMilestones(farwaResult.value.atMilestones);
        } else {
          console.error('[AceTheDAT] Airtable load Farwa data failed:', farwaResult.reason);
        }

        if (farwaV3Result.status === 'fulfilled') {
          setCoachFlags(farwaV3Result.value.atFlags);
          setCycleStages(farwaV3Result.value.atCycle);
          setDocumentStatus(farwaV3Result.value.atDocs);
          setCoachSessionNotes(farwaV3Result.value.atSessNotes);
        } else {
          console.error('[AceTheDAT] Airtable load Farwa v3 data failed:', farwaV3Result.reason);
        }

        if (appStrategyResult.status === 'fulfilled') {
          setStudentIntakes(appStrategyResult.value.atIntakes);
          setDraftSchoolLists(appStrategyResult.value.atDrafts);
          setAppTracker(appStrategyResult.value.atTracker);
        } else {
          console.error('[AceTheDAT] Airtable load App Strategy data failed:', appStrategyResult.reason);
        }

        // ── Data integrity checks ─────────────────────────────────
        const warnings = [];
        const studentIds = new Set(hydratedStudents.map((s) => s.id));

        // Check for duplicate student IDs
        const idCounts = {};
        hydratedStudents.forEach((s) => { idCounts[s.id] = (idCounts[s.id] || 0) + 1; });
        Object.entries(idCounts).forEach(([id, count]) => {
          if (count > 1) warnings.push(`Duplicate student ID: ${id} (${count} records)`);
        });

        // Check for MQL entries referencing non-existent students
        const orphanMql = loadedMql.filter((e) => e.studentId && !studentIds.has(e.studentId));
        if (orphanMql.length > 0) {
          warnings.push(`${orphanMql.length} MQL entries reference missing students`);
        }

        // Check for plans referencing non-existent students
        const orphanPlans = Object.values(plansMap).filter((p) => p.studentId && !studentIds.has(p.studentId));
        if (orphanPlans.length > 0) {
          warnings.push(`${orphanPlans.length} weekly plans reference missing students`);
        }

        // Check for duplicate MQL entries (same student + question source + section)
        const mqlFingerprints = new Map();
        loadedMql.forEach((e) => {
          const key = `${e.studentId}|${e.section}|${e.questionReference}`;
          mqlFingerprints.set(key, (mqlFingerprints.get(key) || 0) + 1);
        });
        const dupeCount = [...mqlFingerprints.values()].filter((c) => c > 1).length;
        if (dupeCount > 0) {
          warnings.push(`${dupeCount} duplicate MQL entries detected`);
        }

        // Check for duplicate payments (same student + amount + date + kind)
        const paymentFingerprints = new Map();
        loadedStudentPayments.forEach((p) => {
          const key = `${p.studentId}|${p.amount}|${p.date}|${p.kind || 'Payment'}`;
          paymentFingerprints.set(key, (paymentFingerprints.get(key) || 0) + 1);
        });
        const dupePayments = [...paymentFingerprints.values()].filter((c) => c > 1).length;
        if (dupePayments > 0) {
          warnings.push(`${dupePayments} duplicate payment records detected`);
        }

        // Check for duplicate sessions (same student + date + hours)
        const sessionFingerprints = new Map();
        loadedSessions.forEach((s) => {
          const key = `${s.studentId}|${s.date}|${s.hours}`;
          sessionFingerprints.set(key, (sessionFingerprints.get(key) || 0) + 1);
        });
        const dupeSessions = [...sessionFingerprints.values()].filter((c) => c > 1).length;
        if (dupeSessions > 0) {
          warnings.push(`${dupeSessions} duplicate session records detected`);
        }

        // Store warnings for UI display
        if (warnings.length > 0) {
          console.warn('[AceTheDAT] Data integrity warnings:', warnings);
        }
        setDataLoadError(null);
        setDataIntegrityWarnings(warnings);
        endPerfTimer('portal.loadAllData.total', loadTimer, {
          role: sessionHint?.role || 'anonymous',
          warnings: warnings.length,
        });
        return { students: hydratedStudents, users: loadedUsers };
      } catch (error) {
        console.error('[AceTheDAT] Airtable load failed, falling back to localStorage:', error);
        // Fall through to localStorage path
      }
    }

    // ── LOCALSTORAGE PATH (fallback) ─────────────────────────────
    // In production, if Airtable failed, show an error instead of loading demo data
    if (IS_PRODUCTION) {
      console.error('[AceTheDAT] Airtable is unavailable and demo data is disabled in production.');
      setStudents([]);
      setSessions([]);
      setWeeklyPlans({});
      setWeeklyPlanHistory({});
      setTaskCompletion({});
      setNotes({});
      setMqlEntries([]);
      setPracticeTests([]);
      setStudentPayments([]);
      setTeamPayments([]);
      // Signal the UI to show an error banner
      setDataLoadError?.('Unable to connect to the database. Please try again later or contact support.');
      return { students: [], users: {} };
    }

    // Only seed demo data if explicitly enabled via env var
    if (DEMO_DATA_ENABLED) {
      seedLocalPortalStorage();
    }

    const users = normalizeUsers(readLS(LS_USERS));
    writeLS(LS_USERS, users);
    setUsersByEmail(users);

    // Keep raw localStorage records for hydration — same fix as Airtable path.
    const rawStoredStudents = filterLegacyDemoStudents(readLS(LS_STUDENTS) || []);

    // We still need a quick ID set for scoping other tables.
    // Use raw .id (localStorage records already have portal IDs).
    const validStudentIds = new Set(
      rawStoredStudents.map((student) => student.id).filter(Boolean),
    );

    const storedSessions = filterStudentScopedList(readLS(LS_SESSIONS) || sessionSeeds, validStudentIds)
      .map(normalizeSession)
      .filter(Boolean)
      .sort(compareSessions);
    writeLS(LS_SESSIONS, storedSessions);
    setSessions(storedSessions);

    const storedPlans = normalizeStoredWeeklyPlans(readLS(LS_WEEKLY_PLANS) || {}, validStudentIds);
    writeLS(LS_WEEKLY_PLANS, storedPlans);
    setWeeklyPlans(storedPlans);
    setWeeklyPlanHistory(buildWeeklyPlanHistory(storedPlans));

    const storedTaskCompletion = filterStudentScopedMap(readLS(LS_TASK_COMPLETION) || {}, validStudentIds);
    const storedNotes = filterStudentScopedMap(readLS(LS_NOTES) || {}, validStudentIds);
    writeLS(LS_TASK_COMPLETION, storedTaskCompletion);
    writeLS(LS_NOTES, storedNotes);
    setTaskCompletion(storedTaskCompletion);
    setNotes(storedNotes);

    const storedMqlEntries = filterStudentScopedList(readLS(LS_MQL_ENTRIES) || [], validStudentIds)
      .map(normalizeMqlEntry)
      .filter(Boolean);
    writeLS(LS_MQL_ENTRIES, storedMqlEntries);
    setMqlEntries(storedMqlEntries);

    const storedPracticeTests = filterStudentScopedList(readLS(LS_PRACTICE_TESTS) || [], validStudentIds)
      .map(normalizePracticeTest)
      .filter(Boolean)
      .sort(comparePracticeTests);
    writeLS(LS_PRACTICE_TESTS, storedPracticeTests);
    setPracticeTests(storedPracticeTests);

    const storedStudentPayments = filterStudentScopedList(readLS(LS_STUDENT_PAYMENTS) || [], validStudentIds)
      .map(normalizeStudentPayment)
      .filter(Boolean)
      .sort((left, right) => compareByDateDesc(left.date, right.date));
    writeLS(LS_STUDENT_PAYMENTS, storedStudentPayments);
    setStudentPayments(storedStudentPayments);

    // Hydrate from raw records so baseline detection works correctly.
    const hydratedStudents = hydrateStudentBaselines(rawStoredStudents, {
      sessions: storedSessions,
      payments: storedStudentPayments,
    }).filter(Boolean);
    writeLS(LS_STUDENTS, hydratedStudents);
    setStudents(hydratedStudents);

    const storedTeamPayments = (Array.isArray(readLS(LS_TEAM_PAYMENTS)) ? readLS(LS_TEAM_PAYMENTS) : [])
      .map(normalizeTeamPayment)
      .sort((left, right) => compareByDateDesc(left.date, right.date));
    writeLS(LS_TEAM_PAYMENTS, storedTeamPayments);
    setTeamPayments(storedTeamPayments);

    endPerfTimer('portal.loadAllData.total', loadTimer, {
      role: sessionHint?.role || 'anonymous',
      fallback: 'localStorage',
      students: hydratedStudents.length,
    });
    return { students: hydratedStudents, users };
  }, []);

  // ── Bootstrap ─────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const storedSession = readLS(LS_SESSION);
        if (!storedSession?.role) {
          setLoading(false);
          return;
        }

        let loadedStudents = [];
        let loadedUsers = {};
        try {
          const result = await loadAllData(storedSession);
          loadedStudents = result?.students || [];
          loadedUsers = result?.users || {};
        } catch (loadErr) {
          console.error('[Bootstrap] Data load failed:', loadErr);
          // Continue with empty data so the app still renders
        }

        if (storedSession?.role) {
          // Check session expiration — 4 hour hard timeout, 30 min idle timeout
          const now = Date.now();
          const loginAge = now - (storedSession.loginAt || 0);
          const lastActivity = storedSession.lastActivity || storedSession.loginAt || 0;
          const idleTime = now - lastActivity;

          if (loginAge > SESSION_TIMEOUT_MS || idleTime > SESSION_IDLE_TIMEOUT_MS) {
            if (typeof window !== 'undefined') {
              window.localStorage.removeItem(LS_SESSION);
            }
            setLoading(false);
            return;
          }

          const restoredStudent = storedSession.studentId
            ? loadedStudents.find((student) => student.id === storedSession.studentId) || null
            : null;

          if (storedSession.role === 'student' && !restoredStudent) {
            if (typeof window !== 'undefined') {
              window.localStorage.removeItem(LS_SESSION);
            }
            setLoading(false);
            return;
          }

          const restoredCredential = storedSession.email
            ? loadedUsers[storedSession.email.toLowerCase()] || null
            : null;
          const restoredSession = restoredCredential
            ? {
                ...storedSession,
                ...getCoachSessionFields(restoredCredential),
                homePath: getHomePathForAccount({
                  ...storedSession,
                  ...restoredCredential,
                }),
              }
            : storedSession;

          setSession(restoredSession);
          setCurrentProfile(createProfileState({
            ...restoredSession,
            profileId: restoredSession.profileId,
          }));
          setCurrentStudent(restoredStudent);

          // Track last active timestamp
          const lastActiveKey = `acethedat.lastActive.${storedSession.email}`;
          localStorage.setItem(lastActiveKey, Date.now().toString());
        }
      } catch (err) {
        console.error('[Bootstrap] Unexpected error:', err);
      }

      setLoading(false);
    })();
  }, [loadAllData]);

  useEffect(() => {
    if (session?.role === 'student' && session.studentId) {
      setCurrentStudent(students.find((student) => student.id === session.studentId) || null);
    }
  }, [session, students]);

  // ── Activity-based session extension ──────────────────────────
  useEffect(() => {
    if (!session) return;
    const updateActivity = () => {
      const updated = { ...readLS(LS_SESSION), lastActivity: Date.now() };
      writeLS(LS_SESSION, updated);
    };
    const events = ['click', 'keydown', 'scroll', 'mousemove'];
    // Throttle to once per minute
    let lastUpdate = 0;
    const throttledUpdate = () => {
      const now = Date.now();
      if (now - lastUpdate > 60000) {
        lastUpdate = now;
        updateActivity();
      }
    };
    events.forEach(e => window.addEventListener(e, throttledUpdate, { passive: true }));
    return () => events.forEach(e => window.removeEventListener(e, throttledUpdate));
  }, [session]);

  // ── Auth ──────────────────────────────────────────────────────
  const loginWithCredentials = useCallback(async (email, password) => {
    const loginTimer = startPerfTimer();
    try {
      let credential = null;

      if (USE_AIRTABLE) {
        try {
          const user = await ATUsers.findByEmail(email.trim());
          if (user && await verifyPassword(password, user.password)) {
            credential = user;
            // Migrate to PBKDF2 if still using legacy format
            if (user._id && user.password && !user.password.startsWith('pbkdf2:')) {
              const upgraded = await hashPasswordForStorage(password);
              scheduleNonCriticalWork(() => {
                ATUsers.update(user._id, { password: upgraded }).catch(() => {});
              }, 2000);
            }
          }
        } catch (airtableErr) {
          console.error('[Login] Airtable auth lookup failed:', airtableErr);
          // Fall through to localStorage
        }
      }

      // Fall back to localStorage / bootstrap
      if (!credential) {
        const users = normalizeUsers(readLS(LS_USERS));
        writeLS(LS_USERS, users);
        credential = users[email.trim().toLowerCase()];
        if (!credential || !(await verifyPassword(password, credential.password))) {
          endPerfTimer('portal.loginWithCredentials', loginTimer, { failed: true, reason: 'invalid-credentials' });
          return { success: false, error: 'Invalid email or password' };
        }
      }

      const nextSession = createSessionState(credential, {
        loginAt: Date.now(),
        lastActivity: Date.now(),
      });

      writeLS(LS_SESSION, nextSession);
      setSession(nextSession);

      const profile = createProfileState(credential);
      setCurrentProfile(profile);

      let loadedStudents = [];
      try {
        const result = await loadAllData({ role: credential.role, studentId: credential.studentId, name: credential.name });
        loadedStudents = result?.students || [];
      } catch (loadErr) {
        console.error('[Login] Data load failed:', loadErr);
        // Continue with empty data — the student can still see the shell
      }

      if (credential.studentId) {
        const foundStudent = loadedStudents.find((student) => student.id === credential.studentId) || null;
        if (!foundStudent) {
          if (typeof window !== 'undefined') {
            window.localStorage.removeItem(LS_SESSION);
          }
          setSession(null);
          setCurrentProfile(null);
          setCurrentStudent(null);
          endPerfTimer('portal.loginWithCredentials', loginTimer, { failed: true, reason: 'inactive-student' });
          return { success: false, error: 'This student account is no longer active.' };
        }
        setCurrentStudent(foundStudent);
      } else {
        setCurrentStudent(null);
      }

      endPerfTimer('portal.loginWithCredentials', loginTimer, {
        role: credential.role,
        studentId: credential.studentId || null,
      });
      return { success: true, profile };
    } catch (err) {
      console.error('[Login] Unexpected error:', err);
      endPerfTimer('portal.loginWithCredentials', loginTimer, { failed: true });
      return { success: false, error: 'Something went wrong during login. Please try again.' };
    }
  }, [loadAllData]);

  const logout = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(LS_SESSION);
    }
    setSession(null);
    setCurrentProfile(null);
    setCurrentStudent(null);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const getLastActive = useCallback((email) => {
    const ts = localStorage.getItem(`acethedat.lastActive.${email}`);
    return ts ? Number(ts) : null;
  }, []);

  const changePassword = useCallback(async (currentPassword, newPassword) => {
    if (!session?.email) return { success: false, error: 'Not logged in' };

    if (USE_AIRTABLE) {
      const user = await ATUsers.findByEmail(session.email);
      if (!user) return { success: false, error: 'User not found' };
      if (!(await verifyPassword(currentPassword, user.password))) {
        return { success: false, error: 'Current password is incorrect' };
      }
      try {
        const newHashedPw = await hashPasswordForStorage(newPassword);
        await ATUsers.update(user._id, { password: newHashedPw });
      } catch (err) {
        return { success: false, error: 'Failed to update password' };
      }
    } else {
      const users = normalizeUsers(readLS(LS_USERS));
      const userEntry = users[session.email.toLowerCase()];
      if (!userEntry) return { success: false, error: 'User not found' };
      if (!(await verifyPassword(currentPassword, userEntry.password))) {
        return { success: false, error: 'Current password is incorrect' };
      }
      const newHashedPw = await hashPasswordForStorage(newPassword);
      users[session.email.toLowerCase()] = { ...userEntry, password: newHashedPw };
      writeLS(LS_USERS, users);
    }

    return { success: true };
  }, [session]);

  const resetStudentPassword = useCallback(async (studentEmail) => {
    if (session?.role !== 'coach') return { success: false, error: 'Not authorized' };
    const email = studentEmail.trim().toLowerCase();

    // Generate a random temporary password (12 chars, alphanumeric + symbols)
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%';
    const randomBytes = crypto.getRandomValues(new Uint8Array(12));
    const tempPassword = Array.from(randomBytes, (b) => chars[b % chars.length]).join('');

    if (USE_AIRTABLE) {
      try {
        const user = await ATUsers.findByEmail(email);
        if (!user) return { success: false, error: 'User not found' };
        await ATUsers.update(user._id, { password: tempPassword });
      } catch (err) {
        return { success: false, error: 'Failed to reset password in Airtable' };
      }
    } else {
      const users = normalizeUsers(readLS(LS_USERS));
      const userEntry = users[email];
      if (!userEntry) return { success: false, error: 'User not found' };
      users[email] = { ...userEntry, password: tempPassword };
      writeLS(LS_USERS, users);
    }
    return { success: true, tempPassword };
  }, [session]);

  // ── Students CRUD ─────────────────────────────────────────────
  const addStudent = useCallback(async (studentData) => {
    const email = (studentData.email || '').trim().toLowerCase();
    const password = studentData.password || '';

    if (!studentData.name?.trim()) {
      return { success: false, error: 'Name is required.' };
    }
    if (!email || !email.includes('@')) {
      return { success: false, error: 'Valid email is required.' };
    }
    if (isLegacyDemoEmail(email)) {
      return { success: false, error: 'Please use a real email address.' };
    }
    if (password.length < 6) {
      return { success: false, error: 'Password must be at least 6 characters.' };
    }

    // Check for duplicate
    if (USE_AIRTABLE) {
      const existing = await ATUsers.findByEmail(email);
      if (existing) {
        return { success: false, error: 'An account with this email already exists.' };
      }
    } else {
      const existingUsers = normalizeUsers(readLS(LS_USERS));
      if (existingUsers[email] || students.some((student) => student.email === email)) {
        return { success: false, error: 'An account with this email already exists.' };
      }
    }

    const id = getNextStudentId(students);
    const coachName = studentData.coach || 'Thomas';
    const studentPayload = {
      id,
      name: studentData.name,
      email,
      phone: studentData.phone || '',
      coach: coachName,
      program: normalizeStudentProgram(studentData.program || 'DAT Complete'),
      phase: studentData.phase || 'Foundation',
      testDate: studentData.testDate || '',
      totalPackageHours: studentData.totalPackageHours || 0,
      packagePrice: Number(studentData.packagePrice) || 0,
      usedHours: 0,
      remainingHours: studentData.totalPackageHours || 0,
      weeklyCommitmentHours: studentData.weeklyCommitmentHours || 15,
      status: 'Active',
      coachNote: '',
      amountPaid: 0,
      remainingBalance: Number(studentData.packagePrice) || 0,
      nextPaymentDate: '',
    };

    const student = normalizeStudent(studentPayload);

    // Hash password with PBKDF2 before storing
    const hashedPassword = await hashPasswordForStorage(password);
    const userPayload = {
      email,
      password: hashedPassword,
      profileId: `student-${id}`,
      role: 'student',
      name: student.name,
      studentId: id,
      homePath: '/student/dashboard',
    };

    if (USE_AIRTABLE) {
      try {
        const atStudent = await ATStudents.create(studentPayload);
        student._id = atStudent._id;
        // Store PBKDF2 hash in Airtable too — login uses verifyPassword which supports this format
        await ATUsers.create(userPayload);
      } catch (error) {
        console.error('[AceTheDAT] Airtable create student failed:', error);
        return { success: false, error: 'Failed to create student in Airtable.' };
      }
    } else {
      const existingUsers = normalizeUsers(readLS(LS_USERS));
      const nextUsers = {
        ...existingUsers,
        [email]: userPayload,
      };
      writeLS(LS_USERS, nextUsers);
    }

    const nextStudents = [...students, student];
    setStudents(nextStudents);
    writeLS(LS_STUDENTS, nextStudents);

    return { success: true, student, user: userPayload };
  }, [students]);

  const updateStudent = useCallback(async (studentId, updates) => {
    // Coach data scoping guard: verify the student belongs to this coach.
    // Master coaches (portal owners) bypass this check — they can edit any student.
    if (session?.role === 'coach' && !isMasterCoach(session)) {
      const target = students.find(s => s.id === studentId);
      if (target && target.coach !== session.name) {
        console.error(`[AceTheDAT] Coach ${session.name} attempted to update student ${studentId} belonging to ${target.coach}`);
        return;
      }
    }

    // Sanitize: only allow whitelisted fields
    const sanitizedUpdates = sanitizeFields(updates, STUDENT_FIELDS, 'updateStudent');

    let updatedStudent = null;

    setStudents((previousStudents) => {
      const nextStudents = previousStudents.map((student) => {
        if (student.id !== studentId) return student;
        updatedStudent = normalizeStudent({
          ...student,
          ...sanitizedUpdates,
          usageBaselineHours: updates.usageBaselineHours
            ?? updates.hoursUsedBaseline
            ?? (updates.usedHours !== undefined ? Number(updates.usedHours) || 0 : student.usageBaselineHours),
          paymentBaselinePaid: updates.paymentBaselinePaid
            ?? updates.amountPaidBaseline
            ?? (updates.amountPaid !== undefined ? Number(updates.amountPaid) || 0 : student.paymentBaselinePaid),
          amountPaid: updates.amountPaid ?? student.amountPaid,
          remainingBalance: updates.remainingBalance ?? updates.amountOwed ?? student.remainingBalance,
          nextPaymentDate: updates.nextPaymentDate ?? updates.nextPaymentDue ?? student.nextPaymentDate,
        });
        return updatedStudent;
      }).filter(Boolean);
      writeLS(LS_STUDENTS, nextStudents);
      return nextStudents;
    });

    // Airtable update with retry on failure
    if (USE_AIRTABLE && updatedStudent?._id) {
      const studentName = updatedStudent.name || studentId;
      ATStudents.update(updatedStudent._id, sanitizedUpdates).catch((err) => {
        console.error('[AceTheDAT] Airtable update student failed:', err);
        setError(`Failed to sync ${studentName}'s data. Retrying...`);
        enqueueRetry(`Update student ${studentName}`, () => ATStudents.update(updatedStudent._id, sanitizedUpdates));
      });
    }
  }, []);

  const updateStudentSections = useCallback((studentId, sections) => {
    updateStudent(studentId, { sections });
  }, [updateStudent]);

  // ── Sync derived usage fields (Used Hours, Remaining Hours) to Airtable ──
  // Keep session/hour sync separate from billing so schedule edits cannot
  // accidentally rewrite payment totals in the live Students table.
  const syncStudentUsageFields = useCallback((studentId, nextSessions = sessions) => {
    if (!USE_AIRTABLE) return;

    const student = students.find((s) => s.id === studentId);
    if (!student?._id) return;

    const updates = getStudentUsageSyncUpdates(student, nextSessions);

    ATStudents.update(student._id, updates).catch((err) => {
      console.error(`[AceTheDAT] Failed to sync usage fields for ${student.name}:`, err);
      enqueueRetry(`Sync ${student.name} usage fields`, () => ATStudents.update(student._id, updates));
    });
  }, [students, sessions]);

  // ── Sync derived billing fields (Amount Paid, Balance Due) to Airtable ──
  const syncStudentPaymentFields = useCallback((studentId, nextPayments = studentPayments) => {
    if (!USE_AIRTABLE) return;

    const student = students.find((s) => s.id === studentId);
    if (!student?._id) return;

    const updates = getStudentPaymentSyncUpdates(student, nextPayments);

    ATStudents.update(student._id, updates).catch((err) => {
      console.error(`[AceTheDAT] Failed to sync payment fields for ${student.name}:`, err);
      enqueueRetry(`Sync ${student.name} payment fields`, () => ATStudents.update(student._id, updates));
    });
  }, [students, studentPayments]);

  const saveSession = useCallback(async (sessionInput) => {
    const normalizedSession = normalizeSession(sessionInput);
    if (!normalizedSession) return null;

    // Guardrail: validate session hours are reasonable (0-24 range)
    if (normalizedSession.hours < 0 || normalizedSession.hours > 24) {
      console.warn(`[AceTheDAT] Session hours out of range: ${normalizedSession.hours}`);
      normalizedSession.hours = Math.max(0, Math.min(24, normalizedSession.hours));
      normalizedSession.duration = normalizedSession.hours;
    }

    // Guardrail: verify student exists
    const sessionStudent = students.find((student) => student.id === normalizedSession.studentId);
    if (!sessionStudent) {
      console.error(`[AceTheDAT] Cannot save session: student ${normalizedSession.studentId} not found`);
      return null;
    }

    if (!normalizedSession.studentName) {
      normalizedSession.studentName = sessionStudent.name || '';
    }

    if (USE_AIRTABLE) {
      try {
        const created = await ATSessions.create(normalizedSession);
        normalizedSession.id = created.id || created._id;
        normalizedSession._id = created._id;
      } catch (err) {
        console.error('[AceTheDAT] Airtable create session failed:', err);
        setError(`Failed to save session — retrying...`);
        enqueueRetry(`Save session ${normalizedSession.id}`, () => ATSessions.create(normalizedSession));
      }
    }

    let nextSessionsSnapshot = null;
    setSessions((previousSessions) => {
      const nextSessions = previousSessions
        .filter((existingSession) => existingSession.id !== normalizedSession.id)
        .concat(normalizedSession)
        .sort(compareSessions);
      writeLS(LS_SESSIONS, nextSessions);
      nextSessionsSnapshot = nextSessions;
      return nextSessions;
    });

    // Session saves should only update usage fields.
    if (nextSessionsSnapshot) {
      syncStudentUsageFields(normalizedSession.studentId, nextSessionsSnapshot);
    }

    return normalizedSession;
  }, [students, syncStudentUsageFields]);

  const deleteSession = useCallback(async (sessionId) => {
    let deletedSession = null;
    let nextSessionsSnapshot = null;

    setSessions((prev) => {
      deletedSession = prev.find((s) => s.id === sessionId || s._id === sessionId);
      const next = prev.filter((s) => s.id !== sessionId && s._id !== sessionId);
      writeLS(LS_SESSIONS, next);
      nextSessionsSnapshot = next;
      return next;
    });

    if (USE_AIRTABLE && deletedSession?._id) {
      try {
        await ATSessions.delete(deletedSession._id);
      } catch (err) {
        console.error('[AceTheDAT] Airtable delete session failed:', err);
        setError(`Failed to delete session — retrying...`);
        enqueueRetry(`Delete session ${deletedSession._id}`, () => ATSessions.delete(deletedSession._id));
      }
    }

    // Session deletes should only update usage fields.
    if (deletedSession?.studentId && nextSessionsSnapshot) {
      syncStudentUsageFields(deletedSession.studentId, nextSessionsSnapshot);
    }
  }, [syncStudentUsageFields]);

  // ── Task completion & notes (synced to Airtable) ──
  const toggleTask = useCallback((taskId) => {
    if (!currentStudent?.id) return;
    const key = `${currentStudent.id}:${taskId}`;
    setTaskCompletion((previousCompletion) => {
      const newValue = !previousCompletion[key];
      const nextCompletion = {
        ...previousCompletion,
        [key]: newValue,
      };
      writeLS(LS_TASK_COMPLETION, nextCompletion);

      if (USE_AIRTABLE) {
        ATTaskCompletion.upsert(key, {
          studentId: currentStudent.id,
          taskId,
          completed: newValue,
        }).catch((err) => {
          console.error('[AceTheDAT] Airtable toggle task failed:', err);
          enqueueRetry(`Sync task ${taskId}`, () => ATTaskCompletion.upsert(key, {
            studentId: currentStudent.id,
            taskId,
            completed: newValue,
          }));
        });
      }

      return nextCompletion;
    });
  }, [currentStudent]);

  const saveNote = useCallback((dayId, text) => {
    if (!currentStudent?.id) return;
    const key = `${currentStudent.id}:${dayId}`;
    setNotes((previousNotes) => {
      const nextNotes = {
        ...previousNotes,
        [key]: text,
      };
      writeLS(LS_NOTES, nextNotes);

      if (USE_AIRTABLE) {
        ATStudentNotes.upsert(key, {
          studentId: currentStudent.id,
          dayId,
          text,
        }).catch((err) => {
          console.error('[AceTheDAT] Airtable save note failed:', err);
          enqueueRetry(`Sync note for ${dayId}`, () => ATStudentNotes.upsert(key, {
            studentId: currentStudent.id,
            dayId,
            text,
          }));
        });
      }

      return nextNotes;
    });
  }, [currentStudent]);

  // ── Weekly Plans ──────────────────────────────────────────────
  const saveWeeklyPlan = useCallback(async (studentId, plan) => {
    const normalizedPlan = normalizeWeeklyPlan({
      ...plan,
      studentId,
    });
    const savedPlan = {
      ...normalizedPlan,
      savedAt: new Date().toISOString(),
    };

    setWeeklyPlans((previousPlans) => {
      const nextPlans = {
        ...previousPlans,
        [savedPlan.id]: savedPlan,
      };
      writeLS(LS_WEEKLY_PLANS, nextPlans);
      return nextPlans;
    });

    setWeeklyPlanHistory((previousHistory) => {
      const existingPlans = (previousHistory[studentId] || []).filter((existingPlan) => existingPlan.id !== savedPlan.id);
      return {
        ...previousHistory,
        [studentId]: [savedPlan, ...existingPlans].sort((left, right) => getPlanTimestamp(right) - getPlanTimestamp(left)),
      };
    });

    if (USE_AIRTABLE) {
      try {
        await ATWeeklyPlans.upsert(savedPlan);
      } catch (err) {
        console.error('[AceTheDAT] Airtable save plan failed:', err);
        setError(`Failed to save weekly plan — retrying...`);
        enqueueRetry(`Save weekly plan ${savedPlan.id}`, () => ATWeeklyPlans.upsert(savedPlan));
      }
    }

    return savedPlan;
  }, []);

  const updateWeeklyPlan = useCallback(async (planId, updater) => {
    let savedPlan = null;

    setWeeklyPlans((previousPlans) => {
      const currentPlan = previousPlans[planId];
      if (!currentPlan) return previousPlans;
      const nextPlan = normalizeWeeklyPlan({
        ...updater(currentPlan),
        studentId: currentPlan.studentId,
      });
      savedPlan = {
        ...nextPlan,
        savedAt: new Date().toISOString(),
      };
      const nextPlans = {
        ...previousPlans,
        [planId]: savedPlan,
      };
      writeLS(LS_WEEKLY_PLANS, nextPlans);
      return nextPlans;
    });

    if (USE_AIRTABLE && savedPlan) {
      try {
        await ATWeeklyPlans.upsert(savedPlan);
      } catch (err) {
        console.error('[AceTheDAT] Airtable update plan failed:', err);
        setError(`Failed to update weekly plan — retrying...`);
        enqueueRetry(`Update plan ${planId}`, () => ATWeeklyPlans.upsert(savedPlan));
      }
    }

    setWeeklyPlanHistory((previousHistory) => {
      const historyEntries = Object.entries(previousHistory).reduce((collection, [studentId, plans]) => {
        collection[studentId] = plans.map((plan) => (
          plan.id === planId
            ? {
              ...normalizeWeeklyPlan(updater(plan)),
              savedAt: new Date().toISOString(),
            }
            : plan
        )).sort((left, right) => getPlanTimestamp(right) - getPlanTimestamp(left));
        return collection;
      }, {});
      return historyEntries;
    });
  }, []);

  const publishWeeklyPlan = useCallback(async (studentId, planId) => {
    let publishedPlan = null;

    setWeeklyPlans((previousPlans) => {
      const currentPlan = previousPlans[planId]
        || getCurrentWeeklyPlanRecord(previousPlans, studentId)
        || getLatestWeeklyPlanRecord(previousPlans, studentId);
      if (!currentPlan) return previousPlans;

      publishedPlan = {
        ...currentPlan,
        status: 'published',
        publishedAt: currentPlan.publishedAt || new Date().toISOString(),
        savedAt: new Date().toISOString(),
      };

      const nextPlans = {
        ...previousPlans,
        [publishedPlan.id]: publishedPlan,
      };
      writeLS(LS_WEEKLY_PLANS, nextPlans);
      return nextPlans;
    });

    if (USE_AIRTABLE && publishedPlan) {
      try {
        await ATWeeklyPlans.upsert(publishedPlan);
      } catch (err) {
        console.error('[AceTheDAT] Airtable publish plan failed:', err);
        setError(`Failed to publish weekly plan — retrying...`);
        enqueueRetry(`Publish plan ${publishedPlan.id}`, () => ATWeeklyPlans.upsert(publishedPlan));
      }
    }

    if (publishedPlan) {
      setWeeklyPlanHistory((previousHistory) => {
        const existingPlans = (previousHistory[studentId] || []).filter((plan) => plan.id !== publishedPlan.id);
        return {
          ...previousHistory,
          [studentId]: [publishedPlan, ...existingPlans].sort((left, right) => getPlanTimestamp(right) - getPlanTimestamp(left)),
        };
      });
    }

    return publishedPlan;
  }, []);

  const getWeeklyPlan = useCallback((studentId, weekStart) => {
    if (!studentId) return null;
    if (weekStart) {
      return normalizeWeeklyPlan(getCurrentWeeklyPlanRecord(weeklyPlans, studentId, weekStart));
    }
    return normalizeWeeklyPlan(getPreferredStudentPlan(weeklyPlans, studentId));
  }, [weeklyPlans]);

  const createWeeklyPlanDraft = useCallback((studentId, weekStart = toISODate(getStartOfWeek())) => (
    createEmptyWeeklyPlan(studentId, weekStart)
  ), []);

  // ── MQL ───────────────────────────────────────────────────────
  const addMqlError = useCallback(async (entry) => {
    const studentId = entry.studentId || currentStudent?.id;
    if (!studentId) return null;

    const normalizedEntry = normalizeMqlEntry({
      ...entry,
      studentId,
      date: entry.date || toISODate(new Date()),
      createdAt: new Date().toISOString(),
    });
    if (!normalizedEntry) return null;

    if (USE_AIRTABLE) {
      try {
        const atEntry = await ATMQLEntries.create(normalizedEntry);
        normalizedEntry.id = atEntry.id || atEntry._id;
        normalizedEntry._id = atEntry._id;
      } catch (err) {
        console.error('[AceTheDAT] Airtable create MQL failed:', err);
        setError(`Failed to save MQL entry — retrying...`);
        enqueueRetry(`Save MQL entry ${normalizedEntry.id}`, () => ATMQLEntries.create(normalizedEntry));
      }
    }

    setMqlEntries((previousEntries) => {
      const nextEntries = [normalizedEntry, ...previousEntries];
      writeLS(LS_MQL_ENTRIES, nextEntries);
      return nextEntries;
    });

    return normalizedEntry;
  }, [currentStudent]);

  const addMqlErrorForStudent = useCallback((studentId, entry) => {
    return addMqlError({ ...entry, studentId });
  }, [addMqlError]);

  const updateMqlError = useCallback(async (entryId, updates) => {
    let airtableId = null;

    setMqlEntries((previousEntries) => {
      const nextEntries = previousEntries.map((entry) => {
        if (entry.id !== entryId) return entry;
        airtableId = entry._id;
        return normalizeMqlEntry({ ...entry, ...updates });
      }).filter(Boolean);
      writeLS(LS_MQL_ENTRIES, nextEntries);
      return nextEntries;
    });

    if (USE_AIRTABLE && airtableId) {
      try {
        await ATMQLEntries.update(airtableId, updates);
      } catch (err) {
        console.error('[AceTheDAT] Airtable update MQL failed:', err);
        setError(`Failed to update MQL entry — retrying...`);
        enqueueRetry(`Update MQL entry ${entryId}`, () => ATMQLEntries.update(airtableId, updates));
      }
    }
  }, []);

  const deleteMqlError = useCallback(async (entryId) => {
    let airtableId = null;

    setMqlEntries((previousEntries) => {
      const target = previousEntries.find((e) => e.id === entryId);
      airtableId = target?._id;
      const nextEntries = previousEntries.filter((entry) => entry.id !== entryId);
      writeLS(LS_MQL_ENTRIES, nextEntries);
      return nextEntries;
    });

    if (USE_AIRTABLE && airtableId) {
      try {
        await ATMQLEntries.delete(airtableId);
      } catch (err) {
        console.error('[AceTheDAT] Airtable delete MQL failed:', err);
        setError(`Failed to delete MQL entry — retrying...`);
        enqueueRetry(`Delete MQL entry ${entryId}`, () => ATMQLEntries.delete(airtableId));
      }
    }
  }, []);

  const getStudentMqlEntries = useCallback((studentId) => (
    mqlEntries
      .filter((entry) => entry.studentId === studentId)
      .sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime())
  ), [mqlEntries]);

  // ── Practice Tests (synced to Airtable) ──
  const savePracticeTest = useCallback(async (studentId, record) => {
    const normalizedRecord = normalizePracticeTest({
      ...record,
      studentId,
    });
    if (!normalizedRecord) return null;

    if (USE_AIRTABLE) {
      try {
        // Check if we're updating an existing test (by testNumber for same student)
        const existing = practiceTests.find(
          (t) => t.studentId === studentId && t.testNumber === normalizedRecord.testNumber
        );
        if (existing && existing._id) {
          const updated = await ATPracticeTests.update(existing._id, normalizedRecord);
          normalizedRecord.id = updated.id || updated._id;
          normalizedRecord._id = updated._id;
        } else {
          const created = await ATPracticeTests.create(normalizedRecord);
          normalizedRecord.id = created.id || created._id;
          normalizedRecord._id = created._id;
        }
      } catch (err) {
        console.error('[AceTheDAT] Airtable save practice test failed:', err);
        setError(`Failed to save practice test — retrying...`);
        enqueueRetry(`Save practice test ${normalizedRecord.testNumber}`, () => {
          const existing2 = practiceTests.find(
            (t) => t.studentId === studentId && t.testNumber === normalizedRecord.testNumber
          );
          if (existing2 && existing2._id) {
            return ATPracticeTests.update(existing2._id, normalizedRecord);
          }
          return ATPracticeTests.create(normalizedRecord);
        });
      }
    }

    setPracticeTests((previousTests) => {
      const nextTests = previousTests
        .filter((test) => !(test.studentId === studentId && (
          test.id === normalizedRecord.id || test.testId === normalizedRecord.testId || test.testNumber === normalizedRecord.testNumber
        )))
        .concat(normalizedRecord)
        .sort(comparePracticeTests);
      writeLS(LS_PRACTICE_TESTS, nextTests);
      return nextTests;
    });

    return normalizedRecord;
  }, [practiceTests]);

  const updatePracticeTest = useCallback((studentId, record) => {
    return savePracticeTest(studentId, record);
  }, [savePracticeTest]);

  const deletePracticeTest = useCallback(async (recordId) => {
    if (USE_AIRTABLE) {
      try {
        // Find the record to get its Airtable _id
        const record = practiceTests.find((t) => t.id === recordId);
        if (record && record._id) {
          await ATPracticeTests.delete(record._id);
        }
      } catch (err) {
        console.error('[AceTheDAT] Airtable delete practice test failed:', err);
        setError(`Failed to delete practice test — retrying...`);
        if (record?._id) {
          enqueueRetry(`Delete practice test ${recordId}`, () => ATPracticeTests.delete(record._id));
        }
      }
    }

    setPracticeTests((previousTests) => {
      const nextTests = previousTests.filter((test) => test.id !== recordId);
      writeLS(LS_PRACTICE_TESTS, nextTests);
      return nextTests;
    });
  }, [practiceTests]);

  const getStudentPracticeTests = useCallback((studentId) => (
    practiceTests
      .filter((test) => test.studentId === studentId)
      .sort(comparePracticeTests)
  ), [practiceTests]);

  // ── Payments ──────────────────────────────────────────────────
  const saveStudentPayment = useCallback(async (studentId, payment) => {
    const normalizedPayment = normalizeStudentPayment({
      ...payment,
      studentId,
    });
    if (!normalizedPayment) return null;

    // Guardrail: validate payment amount is reasonable
    if (normalizedPayment.amount < 0) {
      console.warn(`[AceTheDAT] Negative payment amount: ${normalizedPayment.amount}. Use kind='Refund' for returns.`);
      normalizedPayment.amount = Math.abs(normalizedPayment.amount);
    }
    if (normalizedPayment.amount > 50000) {
      console.warn(`[AceTheDAT] Unusually large payment amount: ${normalizedPayment.amount}`);
    }

    if (USE_AIRTABLE) {
      try {
        const atPay = await ATPayments.create({
          ...normalizedPayment,
          isTeamPayout: false,
        });
        normalizedPayment.id = atPay.id || atPay._id;
        normalizedPayment._id = atPay._id;
      } catch (err) {
        console.error('[AceTheDAT] Airtable create payment failed:', err);
        setError(`Failed to save payment — retrying...`);
        enqueueRetry(`Save payment ${normalizedPayment.id}`, () => ATPayments.create({ ...normalizedPayment, isTeamPayout: false }));
      }
    }

    let nextPaymentsSnapshot = null;
    setStudentPayments((previousPayments) => {
      const nextPayments = previousPayments
        .filter((existingPayment) => existingPayment.id !== normalizedPayment.id)
        .concat(normalizedPayment)
        .sort((left, right) => compareByDateDesc(left.date, right.date));
      writeLS(LS_STUDENT_PAYMENTS, nextPayments);
      nextPaymentsSnapshot = nextPayments;
      return nextPayments;
    });

    // Payment saves are the only mutations that should rewrite billing fields.
    if (nextPaymentsSnapshot) {
      syncStudentPaymentFields(studentId, nextPaymentsSnapshot);
    }

    return normalizedPayment;
  }, [syncStudentPaymentFields]);

  const deleteStudentPayment = useCallback(async (paymentId) => {
    let airtableId = null;
    let deletedStudentId = null;
    let nextPaymentsSnapshot = null;
    setStudentPayments((previousPayments) => {
      const target = previousPayments.find((p) => p.id === paymentId);
      airtableId = target?._id;
      deletedStudentId = target?.studentId;
      const nextPayments = previousPayments.filter((payment) => payment.id !== paymentId);
      writeLS(LS_STUDENT_PAYMENTS, nextPayments);
      nextPaymentsSnapshot = nextPayments;
      return nextPayments;
    });

    if (USE_AIRTABLE && airtableId) {
      try {
        await ATPayments.delete(airtableId);
      } catch (err) {
        console.error('[AceTheDAT] Airtable delete payment failed:', err);
        setError(`Failed to delete payment — retrying...`);
        enqueueRetry(`Delete payment ${airtableId}`, () => ATPayments.delete(airtableId));
      }
    }

    // Payment deletes are the only mutations that should rewrite billing fields.
    if (deletedStudentId && nextPaymentsSnapshot) {
      syncStudentPaymentFields(deletedStudentId, nextPaymentsSnapshot);
    }
  }, [syncStudentPaymentFields]);

  const saveTeamPayment = useCallback(async (payment) => {
    const normalizedPayment = normalizeTeamPayment(payment);

    if (USE_AIRTABLE) {
      try {
        const atPay = await ATPayments.create({
          ...normalizedPayment,
          isTeamPayout: true,
        });
        normalizedPayment.id = atPay.id || atPay._id;
        normalizedPayment._id = atPay._id;
      } catch (err) {
        console.error('[AceTheDAT] Airtable create team payment failed:', err);
        setError(`Failed to save team payment — retrying...`);
        enqueueRetry(`Save team payment ${normalizedPayment.id}`, () => ATPayments.create({ ...normalizedPayment, isTeamPayout: true }));
      }
    }

    setTeamPayments((previousPayments) => {
      const nextPayments = previousPayments
        .filter((existingPayment) => existingPayment.id !== normalizedPayment.id)
        .concat(normalizedPayment)
        .sort((left, right) => compareByDateDesc(left.date, right.date));
      writeLS(LS_TEAM_PAYMENTS, nextPayments);
      return nextPayments;
    });
    return normalizedPayment;
  }, []);

  const deleteTeamPayment = useCallback(async (paymentId) => {
    let airtableId = null;

    setTeamPayments((previousPayments) => {
      const target = previousPayments.find((p) => p.id === paymentId);
      airtableId = target?._id;
      const nextPayments = previousPayments.filter((payment) => payment.id !== paymentId);
      writeLS(LS_TEAM_PAYMENTS, nextPayments);
      return nextPayments;
    });

    if (USE_AIRTABLE && airtableId) {
      try {
        await ATPayments.delete(airtableId);
      } catch (err) {
        console.error('[AceTheDAT] Airtable delete team payment failed:', err);
        setError(`Failed to delete team payment — retrying...`);
        enqueueRetry(`Delete team payment ${airtableId}`, () => ATPayments.delete(airtableId));
      }
    }
  }, []);

  const getStudentPayments = useCallback((studentId) => (
    studentPayments
      .filter((payment) => payment.studentId === studentId)
      .sort((left, right) => compareByDateDesc(left.date, right.date))
  ), [studentPayments]);

  const derivedStudents = useMemo(() => (
    getStudentDirectory(students, {
      payments: studentPayments,
      weeklyPlans,
      practiceTests,
      mqlEntries,
      sessions,
    })
  ), [students, studentPayments, weeklyPlans, practiceTests, mqlEntries, sessions]);

  const derivedCurrentStudent = useMemo(() => {
    if (!currentStudent?.id) return null;
    return derivedStudents.find((student) => student.id === currentStudent.id) || null;
  }, [currentStudent, derivedStudents]);

  const coachDashboard = useMemo(() => (
    getCoachDashboardSnapshot({
      students,
      roster: derivedStudents,
      sessions,
      payments: studentPayments,
      weeklyPlans,
      practiceTests,
      mqlEntries,
    })
  ), [students, derivedStudents, sessions, studentPayments, weeklyPlans, practiceTests, mqlEntries]);

  const coachProfile = useMemo(() => (
    session?.role === 'coach'
      ? getCoachProfile({
          ...currentProfile,
          ...session,
        })
      : null
  ), [currentProfile, session]);

  const coachDirectory = useMemo(() => (
    Object.values(usersByEmail || {}).reduce((collection, user) => {
      if (!user?.name) return collection;
      const profile = getCoachProfile(user);
      collection[profile.name] = {
        ...user,
        ...profile,
      };
      return collection;
    }, {})
  ), [usersByEmail]);

  const specialtyCoachNames = useMemo(() => {
    const bySpecialty = {
      [COACH_SPECIALTIES.DAT_COACH]: new Set(),
      [COACH_SPECIALTIES.APP_COACH]: new Set(),
      [COACH_SPECIALTIES.SUBJECT_COACH]: new Set(),
    };

    const registerCoach = (coachName) => {
      if (!coachName) return;
      const resolvedProfile = coachDirectory[coachName] || getCoachProfile({ name: coachName, role: 'coach' });
      resolvedProfile.specialties.forEach((specialty) => {
        if (bySpecialty[specialty]) bySpecialty[specialty].add(resolvedProfile.name);
      });
    };

    Object.keys(coachDirectory).forEach(registerCoach);
    derivedStudents.forEach((student) => registerCoach(student.coach));

    return {
      datCoachNames: [...bySpecialty[COACH_SPECIALTIES.DAT_COACH]],
      appCoachNames: [...bySpecialty[COACH_SPECIALTIES.APP_COACH]],
      subjectCoachNames: [...bySpecialty[COACH_SPECIALTIES.SUBJECT_COACH]],
    };
  }, [coachDirectory, derivedStudents]);

  const appCoachingStudents = useMemo(() => (
    derivedStudents.filter((student) => {
      const resolvedProfile = coachDirectory[student.coach] || getCoachProfile({ name: student.coach, role: 'coach' });
      return resolvedProfile.specialties.includes(COACH_SPECIALTIES.APP_COACH);
    })
  ), [coachDirectory, derivedStudents]);

  const subjectCoachingStudents = useMemo(() => (
    derivedStudents.filter((student) => {
      const resolvedProfile = coachDirectory[student.coach] || getCoachProfile({ name: student.coach, role: 'coach' });
      return resolvedProfile.specialties.includes(COACH_SPECIALTIES.SUBJECT_COACH);
    })
  ), [coachDirectory, derivedStudents]);

  const myAssignedStudents = useMemo(() => {
    if (session?.role !== 'coach') return [];
    if (coachProfile?.isMaster) return derivedStudents;
    return derivedStudents.filter((student) => student.coach === session.name);
  }, [coachProfile, derivedStudents, session]);

  const myAssignedStudentIds = useMemo(() => (
    myAssignedStudents.map((student) => student.id)
  ), [myAssignedStudents]);

  const appCoachingStudentIds = useMemo(() => (
    appCoachingStudents.map((student) => student.id)
  ), [appCoachingStudents]);

  const subjectCoachingStudentIds = useMemo(() => (
    subjectCoachingStudents.map((student) => student.id)
  ), [subjectCoachingStudents]);

  const appCoachingStudentIdSet = useMemo(() => (
    new Set(appCoachingStudentIds)
  ), [appCoachingStudentIds]);

  const subjectCoachingStudentIdSet = useMemo(() => (
    new Set(subjectCoachingStudentIds)
  ), [subjectCoachingStudentIds]);

  const myAppCoachingStudents = useMemo(() => (
    (coachProfile?.isMaster ? appCoachingStudents : myAssignedStudents)
      .filter((student) => appCoachingStudentIdSet.has(student.id))
  ), [appCoachingStudentIdSet, appCoachingStudents, coachProfile, myAssignedStudents]);

  const mySubjectCoachingStudents = useMemo(() => (
    (coachProfile?.isMaster ? subjectCoachingStudents : myAssignedStudents)
      .filter((student) => subjectCoachingStudentIdSet.has(student.id))
  ), [coachProfile, myAssignedStudents, subjectCoachingStudentIdSet, subjectCoachingStudents]);

  const myAppCoachingStudentIds = useMemo(() => (
    myAppCoachingStudents.map((student) => student.id)
  ), [myAppCoachingStudents]);

  const mySubjectCoachingStudentIds = useMemo(() => (
    mySubjectCoachingStudents.map((student) => student.id)
  ), [mySubjectCoachingStudents]);

  const farwaStudentIds = useMemo(() => (
    appCoachingStudentIds
  ), [appCoachingStudentIds]);

  const sarahStudentIds = useMemo(() => (
    subjectCoachingStudentIds
  ), [subjectCoachingStudentIds]);

  const legacyCoachAliases = useMemo(() => ({
    Farwa: appCoachingStudentIds,
    Sarah: subjectCoachingStudentIds,
  }), [appCoachingStudentIds, subjectCoachingStudentIds]);

  const legacyCoachAliasSets = useMemo(() => ({
    Farwa: new Set(appCoachingStudentIds),
    Sarah: new Set(subjectCoachingStudentIds),
  }), [appCoachingStudentIds, subjectCoachingStudentIds]);

  const getCoachProfileByName = useCallback((coachName) => (
    coachDirectory[coachName] || getCoachProfile({ name: coachName, role: 'coach' })
  ), [coachDirectory]);

  const getAssignedStudentsForCoach = useCallback((coachName) => (
    derivedStudents.filter((student) => student.coach === coachName)
  ), [derivedStudents]);

  const getStudentIdsForSpecialty = useCallback((specialty) => {
    if (specialty === COACH_SPECIALTIES.APP_COACH) return appCoachingStudentIds;
    if (specialty === COACH_SPECIALTIES.SUBJECT_COACH) return subjectCoachingStudentIds;
    return [];
  }, [appCoachingStudentIds, subjectCoachingStudentIds]);

  const getStudentsForSpecialty = useCallback((specialty) => {
    if (specialty === COACH_SPECIALTIES.APP_COACH) return appCoachingStudents;
    if (specialty === COACH_SPECIALTIES.SUBJECT_COACH) return subjectCoachingStudents;
    return [];
  }, [appCoachingStudents, subjectCoachingStudents]);

  const getMyStudentsForSpecialty = useCallback((specialty) => {
    if (specialty === COACH_SPECIALTIES.APP_COACH) return myAppCoachingStudents;
    if (specialty === COACH_SPECIALTIES.SUBJECT_COACH) return mySubjectCoachingStudents;
    return [];
  }, [myAppCoachingStudents, mySubjectCoachingStudents]);

  const getMyStudentIdsForSpecialty = useCallback((specialty) => {
    if (specialty === COACH_SPECIALTIES.APP_COACH) return myAppCoachingStudentIds;
    if (specialty === COACH_SPECIALTIES.SUBJECT_COACH) return mySubjectCoachingStudentIds;
    return [];
  }, [myAppCoachingStudentIds, mySubjectCoachingStudentIds]);

  const getLegacyStudentIds = useCallback((coachName) => (
    legacyCoachAliases[coachName] || getAssignedStudentsForCoach(coachName).map((student) => student.id)
  ), [getAssignedStudentsForCoach, legacyCoachAliases]);

  const getLegacyStudentIdSet = useCallback((coachName) => (
    legacyCoachAliasSets[coachName] || new Set(getLegacyStudentIds(coachName))
  ), [getLegacyStudentIds, legacyCoachAliasSets]);

  const farwaStudentIdsLegacy = useMemo(() => (
    derivedStudents
      .filter((student) => student.coach === APP_COACHING_COACH_NAME)
      .map((student) => student.id)
  ), [derivedStudents]);

  const sarahStudentIdsLegacy = useMemo(() => (
    derivedStudents
      .filter((student) => student.coach === PAT_QR_COACH_NAME)
      .map((student) => student.id)
  ), [derivedStudents]);

  // ── Farwa CRUD (extracted to useFarwaData.js) ──────────────────
  const farwaCrud = useMemo(() => createFarwaCrud({
    setApplications, setPersonalStatements, setMeetingNotes, setSchoolLists, setMilestones,
    setCoachFlags, setCycleStages, setDocumentStatus, setCoachSessionNotes,
    setStudentIntakes, setDraftSchoolLists, setAppTracker,
    setError,
  }), []);
  const {
    saveApplication, updateApplication, deleteApplication,
    savePersonalStatement, updatePersonalStatement, deletePersonalStatement,
    saveMeetingNote, updateMeetingNote, deleteMeetingNote,
    saveSchoolListEntry, updateSchoolListEntry, deleteSchoolListEntry,
    saveMilestone, updateMilestone, deleteMilestone,
    saveCoachFlag, updateCoachFlag, deleteCoachFlag,
    saveCycleStage, updateCycleStage, deleteCycleStage,
    saveDocumentStatus, updateDocumentStatus, deleteDocumentStatus,
    saveCoachSessionNote, updateCoachSessionNote, deleteCoachSessionNote,
    saveStudentIntake, updateStudentIntake, deleteStudentIntake,
    saveDraftSchoolList, updateDraftSchoolList, deleteDraftSchoolList,
    saveAppTrackerEntry, updateAppTrackerEntry, deleteAppTrackerEntry,
  } = farwaCrud;

  // ── Flashcard CRUD (FSRS spaced repetition) ───────────────────
  const saveFlashcard = useCallback(async (cardData) => {
    const card = createCard(cardData);
    setFlashcards(prev => [...prev, card]);

    if (USE_AIRTABLE) {
      try {
        const atCard = await ATFlashcards.create(card);
        card._id = atCard._id;
        setFlashcards(prev => prev.map(c => c.id === card.id ? { ...c, _id: atCard._id } : c));
      } catch (err) {
        console.error('[AceTheDAT] Airtable create flashcard failed:', err);
        enqueueRetry(`Create flashcard`, () => ATFlashcards.create(card));
      }
    }
    return { success: true, card };
  }, []);

  const reviewFlashcard = useCallback(async (cardId, rating) => {
    let updatedCard = null;

    setFlashcards(prev => prev.map(card => {
      if (card.id !== cardId) return card;
      updatedCard = scheduleReview(card, rating);
      return updatedCard;
    }));

    if (!updatedCard) return { success: false, error: 'Card not found' };

    // Log the review in history
    const reviewEntry = {
      cardId: updatedCard.id,
      studentId: updatedCard.studentId,
      rating,
      section: updatedCard.section,
      elapsedDays: updatedCard.lastReview
        ? (Date.now() - new Date(updatedCard.lastReview).getTime()) / (24 * 60 * 60 * 1000)
        : 0,
      scheduledDays: updatedCard.stability ? Math.round(9 * updatedCard.stability * (1 / 0.9 - 1)) : 0,
      retrievability: 0,
      reviewedAt: new Date().toISOString(),
    };
    setReviewHistory(prev => [reviewEntry, ...prev]);

    // Sync to Airtable
    if (USE_AIRTABLE) {
      if (updatedCard._id) {
        ATFlashcards.update(updatedCard._id, updatedCard).catch(err => {
          console.error('[AceTheDAT] Airtable update flashcard failed:', err);
          enqueueRetry(`Update flashcard ${cardId}`, () => ATFlashcards.update(updatedCard._id, updatedCard));
        });
      }
      ATReviewHistory.create(reviewEntry).catch(err => {
        console.error('[AceTheDAT] Airtable save review failed:', err);
      });
    }

    return { success: true, card: updatedCard };
  }, []);

  const deleteFlashcard = useCallback(async (cardId) => {
    let airtableId = null;
    setFlashcards(prev => {
      const target = prev.find(c => c.id === cardId);
      airtableId = target?._id;
      return prev.filter(c => c.id !== cardId);
    });

    if (USE_AIRTABLE && airtableId) {
      ATFlashcards.delete(airtableId).catch(err => {
        console.error('[AceTheDAT] Airtable delete flashcard failed:', err);
      });
    }
    return { success: true };
  }, []);

  const generateFlashcardsFromMQLEntries = useCallback(async (studentId) => {
    const studentMql = mqlEntries.filter(e => e.studentId === studentId);
    const studentCards = flashcards.filter(c => c.studentId === studentId);
    const newCards = generateFlashcardsFromMQL(studentMql, studentCards, studentId);

    if (newCards.length === 0) return { success: true, count: 0 };

    setFlashcards(prev => [...prev, ...newCards]);

    if (USE_AIRTABLE) {
      for (const card of newCards) {
        ATFlashcards.create(card).catch(err => {
          console.error('[AceTheDAT] Airtable create flashcard failed:', err);
        });
      }
    }

    return { success: true, count: newCards.length };
  }, [mqlEntries, flashcards]);

  const getStudentDueCards = useCallback((studentId, opts = {}) => {
    const studentCards = flashcards.filter(c => c.studentId === studentId);
    return getDueCards(studentCards, opts);
  }, [flashcards]);

  const getStudentCardStats = useCallback((studentId) => {
    const studentCards = flashcards.filter(c => c.studentId === studentId);
    return getCardStats(studentCards);
  }, [flashcards]);

  // ── Derived state ─────────────────────────────────────────────
  const weeklyPlan = useMemo(() => {
    if (!derivedCurrentStudent?.id) return null;
    const plan = getPreferredStudentPlan(weeklyPlans, derivedCurrentStudent.id);
    return normalizeWeeklyPlan(plan);
  }, [derivedCurrentStudent, weeklyPlans]);

  const paymentSummaries = useMemo(() => (
    derivedStudents.reduce((collection, student) => {
      const outstanding = Number(student.remainingBalance || student.amountOwed) || 0;
      collection[student.id] = {
        studentId: student.id,
        packagePrice: Number(student.packagePrice) || 0,
        totalPaid: Number(student.amountPaid) || 0,
        amountPaid: Number(student.amountPaid) || 0,
        outstanding,
        remainingBalance: outstanding,
        amountDue: outstanding,
        amountOwed: outstanding,
        paymentCount: Number(student.paymentCount) || 0,
        latestPayment: student.latestPayment || null,
        nextPaymentDate: student.nextPaymentDate || '',
      };
      return collection;
    }, {})
  ), [derivedStudents]);

  // ── Context value ─────────────────────────────────────────────
  const value = useMemo(() => ({
    session,
    loading,
    dataLoadError,
    dataIntegrityWarnings,
    isDemoMode: DEMO_DATA_ENABLED && !USE_AIRTABLE,
    coachProfile,
    currentProfile,
    usersByEmail,
    coachDirectory,
    currentStudent: derivedCurrentStudent,
    students: derivedStudents,
    coachDashboard,
    sessions,
    weeklyPlan,
    weeklyPlans,
    weeklyPlanHistory,
    taskCompletion,
    notes,
    mqlEntries,
    mqlErrors: mqlEntries,
    practiceTests,
    payments: studentPayments,
    paymentSummaries,
    studentPayments,
    teamPayments,
    myAssignedStudents,
    myAssignedStudentIds,
    appCoachingStudents,
    appCoachingStudentIds,
    myAppCoachingStudents,
    myAppCoachingStudentIds,
    subjectCoachingStudents,
    subjectCoachingStudentIds,
    mySubjectCoachingStudents,
    mySubjectCoachingStudentIds,
    appCoachNames: specialtyCoachNames.appCoachNames,
    subjectCoachNames: specialtyCoachNames.subjectCoachNames,
    datCoachNames: specialtyCoachNames.datCoachNames,
    getCoachProfileByName,
    getAssignedStudentsForCoach,
    getStudentsForSpecialty,
    getStudentIdsForSpecialty,
    getMyStudentsForSpecialty,
    getMyStudentIdsForSpecialty,
    getLegacyStudentIds,
    getLegacyStudentIdSet,
    // ── Farwa application coaching data ──
    farwaStudentIds,
    // ── Sarah PAT & QR coaching data ──
    sarahStudentIds,
    // ── Application Strategy data ──
    studentIntakes,
    draftSchoolLists,
    appTracker,
    applications,
    personalStatements,
    meetingNotes,
    schoolLists,
    milestones,
    coachFlags,
    cycleStages,
    documentStatus,
    coachSessionNotes,
    // ── Flashcard / spaced repetition data ──
    flashcards,
    reviewHistory,
    error,
    syncPending,
    clearError,
    loginWithCredentials,
    logout,
    getLastActive,
    changePassword,
    addStudent,
    updateStudent,
    updateStudentSections,
    saveSession,
    deleteSession,
    toggleTask,
    saveNote,
    saveWeeklyPlan,
    updateWeeklyPlan,
    publishWeeklyPlan,
    getWeeklyPlan,
    createWeeklyPlanDraft,
    addMqlError,
    addMqlErrorForStudent,
    updateMqlError,
    deleteMqlError,
    getStudentMqlEntries,
    savePracticeTest,
    updatePracticeTest,
    deletePracticeTest,
    getStudentPracticeTests,
    saveStudentPayment,
    deleteStudentPayment,
    getStudentPayments,
    saveTeamPayment,
    deleteTeamPayment,
    resetStudentPassword,
    createEmptySectionScores,
    // ── Farwa CRUD methods ──
    saveApplication,
    updateApplication,
    deleteApplication,
    savePersonalStatement,
    updatePersonalStatement,
    deletePersonalStatement,
    saveMeetingNote,
    updateMeetingNote,
    deleteMeetingNote,
    saveSchoolListEntry,
    updateSchoolListEntry,
    deleteSchoolListEntry,
    saveMilestone,
    updateMilestone,
    deleteMilestone,
    saveCoachFlag,
    updateCoachFlag,
    deleteCoachFlag,
    saveCycleStage,
    updateCycleStage,
    deleteCycleStage,
    saveDocumentStatus,
    updateDocumentStatus,
    deleteDocumentStatus,
    saveCoachSessionNote,
    updateCoachSessionNote,
    deleteCoachSessionNote,
    // Application Strategy CRUD
    saveStudentIntake, updateStudentIntake, deleteStudentIntake,
    saveDraftSchoolList, updateDraftSchoolList, deleteDraftSchoolList,
    saveAppTrackerEntry, updateAppTrackerEntry, deleteAppTrackerEntry,
    // Compatibility alias: AppStrategyTrackerPage uses removeAppTrackerEntry
    removeAppTrackerEntry: deleteAppTrackerEntry,
    // Flashcard / spaced repetition CRUD
    saveFlashcard,
    reviewFlashcard,
    deleteFlashcard,
    generateFlashcardsFromMQLEntries,
    getStudentDueCards,
    getStudentCardStats,
  }), [
    session,
    loading,
    dataLoadError,
    dataIntegrityWarnings,
    coachProfile,
    currentProfile,
    usersByEmail,
    coachDirectory,
    derivedCurrentStudent,
    derivedStudents,
    coachDashboard,
    sessions,
    weeklyPlan,
    weeklyPlans,
    getLastActive,
    myAssignedStudents,
    myAssignedStudentIds,
    appCoachingStudents,
    appCoachingStudentIds,
    myAppCoachingStudents,
    myAppCoachingStudentIds,
    farwaStudentIds,
    subjectCoachingStudents,
    subjectCoachingStudentIds,
    mySubjectCoachingStudents,
    mySubjectCoachingStudentIds,
    sarahStudentIds,
    specialtyCoachNames,
    weeklyPlanHistory,
    taskCompletion,
    notes,
    mqlEntries,
    practiceTests,
    studentPayments,
    paymentSummaries,
    teamPayments,
    getCoachProfileByName,
    getAssignedStudentsForCoach,
    getStudentsForSpecialty,
    getStudentIdsForSpecialty,
    getMyStudentsForSpecialty,
    getMyStudentIdsForSpecialty,
    getLegacyStudentIds,
    getLegacyStudentIdSet,
    applications,
    personalStatements,
    meetingNotes,
    schoolLists,
    milestones,
    coachFlags,
    cycleStages,
    documentStatus,
    coachSessionNotes,
    studentIntakes,
    draftSchoolLists,
    appTracker,
    error,
    syncPending,
    clearError,
    loginWithCredentials,
    logout,
    changePassword,
    resetStudentPassword,
    addStudent,
    updateStudent,
    updateStudentSections,
    saveSession,
    deleteSession,
    toggleTask,
    saveNote,
    saveWeeklyPlan,
    updateWeeklyPlan,
    publishWeeklyPlan,
    getWeeklyPlan,
    createWeeklyPlanDraft,
    addMqlError,
    addMqlErrorForStudent,
    updateMqlError,
    deleteMqlError,
    getStudentMqlEntries,
    savePracticeTest,
    updatePracticeTest,
    deletePracticeTest,
    getStudentPracticeTests,
    saveStudentPayment,
    deleteStudentPayment,
    getStudentPayments,
    saveTeamPayment,
    deleteTeamPayment,
    saveApplication,
    updateApplication,
    deleteApplication,
    savePersonalStatement,
    updatePersonalStatement,
    deletePersonalStatement,
    saveMeetingNote,
    updateMeetingNote,
    deleteMeetingNote,
    saveSchoolListEntry,
    updateSchoolListEntry,
    deleteSchoolListEntry,
    saveMilestone,
    updateMilestone,
    deleteMilestone,
    saveCoachFlag,
    updateCoachFlag,
    deleteCoachFlag,
    saveCycleStage,
    updateCycleStage,
    deleteCycleStage,
    saveDocumentStatus,
    updateDocumentStatus,
    deleteDocumentStatus,
    saveCoachSessionNote,
    updateCoachSessionNote,
    deleteCoachSessionNote,
    saveStudentIntake, updateStudentIntake, deleteStudentIntake,
    saveDraftSchoolList, updateDraftSchoolList, deleteDraftSchoolList,
    saveAppTrackerEntry, updateAppTrackerEntry, deleteAppTrackerEntry,
    flashcards,
    reviewHistory,
    saveFlashcard,
    reviewFlashcard,
    deleteFlashcard,
    generateFlashcardsFromMQLEntries,
    getStudentDueCards,
    getStudentCardStats,
  ]);

  return (
    <PortalContext.Provider value={value}>
      {children}
    </PortalContext.Provider>
  );
}

export function usePortal() {
  const context = useContext(PortalContext);
  if (!context) {
    throw new Error('usePortal must be used inside PortalProvider');
  }
  return context;
}

export const __testables = {
  normalizeStudent,
  normalizeMqlEntry,
  hydrateStudentBaselines,
  getStudentUsageSyncUpdates,
  getStudentPaymentSyncUpdates,
};
