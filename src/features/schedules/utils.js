import { getStartOfWeek, toISODate } from '../../utils/date';

export const DAY_KEYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const SUBJECTS = {
  Bio: { label: 'Biology', color: '#4ade80', surface: 'rgba(74,222,128,0.08)' },
  GChem: { label: 'General Chemistry', color: '#60a5fa', surface: 'rgba(96,165,250,0.08)' },
  OChem: { label: 'Organic Chemistry', color: '#c084fc', surface: 'rgba(192,132,252,0.08)' },
  PAT: { label: 'Perceptual Ability', color: '#fbbf24', surface: 'rgba(251,191,36,0.08)' },
  RC: { label: 'Reading Comprehension', color: '#2dd4bf', surface: 'rgba(45,212,191,0.08)' },
  QR: { label: 'Quantitative Reasoning', color: '#fb7185', surface: 'rgba(251,113,133,0.08)' },
  Strategy: { label: 'Strategy', color: '#c9a84c', surface: 'rgba(201,168,76,0.08)' },
  App: { label: 'Application Support', color: '#a78bfa', surface: 'rgba(167,139,250,0.08)' },
};

export const DAT_SECTION_CODES = ['BIO', 'GCH', 'OCH', 'PAT', 'RCT', 'QRT'];

export const SECTION_CODE_TO_KEY = {
  BIO: 'Bio',
  GCH: 'GChem',
  OCH: 'OChem',
  PAT: 'PAT',
  RCT: 'RC',
  QRT: 'QR',
};

export const SECTION_KEY_TO_CODE = Object.entries(SECTION_CODE_TO_KEY).reduce((collection, [code, key]) => {
  collection[key] = code;
  return collection;
}, {});

export const DEFAULT_DAT_WEEKLY_HOURS = 15;
export const DAT_BASELINE_TOTAL_HOURS = 225;
export const DAT_BASELINE_WEEKS = 15;

export function getPlanId(studentId, weekStart) {
  return `${studentId}-${typeof weekStart === 'string' ? weekStart : toISODate(weekStart)}`;
}

function getPlanItems(plan) {
  if (!plan?.days) return [];
  if (Array.isArray(plan.days)) {
    return plan.days.flatMap((day) => day.tasks || []);
  }
  return Object.values(plan.days).flatMap((dayItems) => dayItems || []);
}

function getTaskHours(task) {
  if (typeof task?.hours === 'number') return task.hours;
  if (typeof task?.minutes === 'number') return task.minutes / 60;
  if (typeof task?.mins === 'number') return task.mins / 60;
  return 0;
}

function getTaskSection(task) {
  return task?.section || 'Strategy';
}

function getSectionCodeFromLabel(section) {
  if (!section) return null;
  if (SECTION_CODE_TO_KEY[section]) return section;
  return SECTION_KEY_TO_CODE[section] || null;
}

function getSectionScoreFromTest(test, code) {
  if (!test) return null;
  const key = SECTION_CODE_TO_KEY[code];
  const value = test.sectionScores?.[code]
    ?? test.sectionScores?.[key]
    ?? test.sections?.[key]
    ?? test.sections?.[code]
    ?? test[key]
    ?? null;
  if (value === '' || value === null || value === undefined) return null;
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : null;
}

function getSectionErrorCount(entries, code) {
  const key = SECTION_CODE_TO_KEY[code];
  return (Array.isArray(entries) ? entries : []).filter((entry) => {
    const sectionCode = getSectionCodeFromLabel(entry.section);
    return sectionCode === code || entry.section === key;
  }).length;
}

export function summarizeWeeklyPlan(plan) {
  const items = getPlanItems(plan);
  const totalHours = items.reduce((sum, item) => sum + getTaskHours(item), 0);
  const completedItems = items.filter((item) => item.completed);
  const completedHours = completedItems.reduce((sum, item) => sum + getTaskHours(item), 0);
  const sectionHours = items.reduce((collection, item) => {
    const section = getTaskSection(item);
    collection[section] = (collection[section] || 0) + getTaskHours(item);
    return collection;
  }, {});

  return {
    completionRate: items.length ? (completedItems.length / items.length) * 100 : 0,
    completedHours,
    totalHours,
    totalBlocks: items.length,
    completedBlocks: completedItems.length,
    sectionHours,
  };
}

/**
 * Normalizes a practice-test section score to a 0-1 deficit scale.
 * Handles multiple input ranges:
 *   15-30  (raw DAT section scores from prep companies)
 *   1-30   (some question-bank scoring)
 *   200-600 (official DAT scaled scores)
 *
 * Returns a deficit: 0 = perfect, 1 = lowest possible.
 * Higher deficit = more study time needed.
 */
function normalizeScoreToDeficit(score) {
  if (score === null || score === undefined || !Number.isFinite(score)) return 0.5; // unknown = moderate
  if (score >= 100) {
    // Official DAT scale (200-600). Perfect = 600 (30 raw equivalent).
    const clamped = Math.max(200, Math.min(600, score));
    return Math.max(0, (600 - clamped) / 400);
  }
  // Raw section score scale (15-30 from prep tests, or 1-30 from question banks).
  const clamped = Math.max(1, Math.min(30, score));
  return Math.max(0, (30 - clamped) / 30);
}

/**
 * Applies exponential recency weighting to an array of values.
 * Most recent items get the highest weight.
 * decay controls how quickly older items lose influence (0.5 = half per step).
 */
function recencyWeightedAverage(values, decay = 0.5) {
  if (!values.length) return null;
  let totalWeight = 0;
  let weightedSum = 0;
  for (let i = 0; i < values.length; i++) {
    const recencyIndex = values.length - 1 - i; // 0 = most recent
    const w = Math.pow(decay, recencyIndex);
    weightedSum += values[i] * w;
    totalWeight += w;
  }
  return weightedSum / totalWeight;
}

export function calculateStudyAllocation(student, coachOverrides = {}) {
  const practiceTests = Array.isArray(student?.practiceTests) ? student.practiceTests : [];
  const mqlEntries = Array.isArray(student?.mqlEntries) ? student.mqlEntries : [];
  const weeklyHours = Number(student?.weeklyCommitmentHours || student?.weeklyHours || DEFAULT_DAT_WEEKLY_HOURS) || DEFAULT_DAT_WEEKLY_HOURS;

  // Use last 5 tests with recency weighting instead of flat average of last 3
  const recentTests = practiceTests.slice(-5);
  const totalErrors = mqlEntries.length || 1;

  // Count recent errors (last 30 days) separately from all-time for recency signal
  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const recentMqlEntries = mqlEntries.filter((e) => {
    const d = e.date || e.createdAt;
    return d && new Date(d).getTime() > thirtyDaysAgo;
  });
  const recentErrorTotal = recentMqlEntries.length || 1;

  const rawWeights = DAT_SECTION_CODES.reduce((collection, code) => {
    // Score-based deficit (recency-weighted)
    const scores = recentTests
      .map((test) => getSectionScoreFromTest(test, code))
      .filter((value) => value !== null);
    const avgScore = scores.length ? recencyWeightedAverage(scores) : null;
    const scoreDeficit = avgScore !== null ? normalizeScoreToDeficit(avgScore) : 0.4; // no data = moderate priority

    // Error-based weight (recent errors weighted more heavily)
    const allErrorCount = getSectionErrorCount(mqlEntries, code);
    const recentErrorCount = getSectionErrorCount(recentMqlEntries, code);
    const errorWeight = (recentErrorCount / recentErrorTotal) * 0.7 + (allErrorCount / totalErrors) * 0.3;

    // Combined weight: base 1.0 ensures every section gets some time
    // scoreDeficit scaled by 2.0, errorWeight by 1.5
    const weight = 1.0 + (scoreDeficit * 2.0) + (errorWeight * 1.5);

    collection[code] = {
      averageScore: avgScore,
      scoreDeficit,
      errorCount: allErrorCount,
      recentErrorCount,
      weight,
    };
    return collection;
  }, {});

  const totalWeight = Object.values(rawWeights).reduce((sum, entry) => sum + entry.weight, 0) || 1;

  // Apply coach overrides: if a section is locked, use the override hours
  // and distribute remaining hours among unlocked sections
  const lockedHours = DAT_SECTION_CODES.reduce((sum, code) => {
    return sum + (coachOverrides[code] != null ? Number(coachOverrides[code]) : 0);
  }, 0);
  const availableHours = Math.max(0, weeklyHours - lockedHours);
  const unlockedWeight = DAT_SECTION_CODES.reduce((sum, code) => {
    return sum + (coachOverrides[code] != null ? 0 : rawWeights[code].weight);
  }, 0) || 1;

  return DAT_SECTION_CODES.reduce((collection, code) => {
    if (coachOverrides[code] != null) {
      collection[code] = Number(coachOverrides[code]);
    } else {
      collection[code] = Number(((rawWeights[code].weight / unlockedWeight) * availableHours).toFixed(1));
    }
    return collection;
  }, {});
}

export function getStudyAllocationDetails(student) {
  const allocation = calculateStudyAllocation(student);
  return DAT_SECTION_CODES.map((code) => ({
    code,
    key: SECTION_CODE_TO_KEY[code],
    label: SUBJECTS[SECTION_CODE_TO_KEY[code]].label,
    hours: allocation[code],
  }));
}

export function createCustomPlanItem(dayKey, position = 0) {
  return {
    id: `${dayKey}-manual-${Date.now()}-${position}`,
    section: 'Bio',
    topic: 'Manual study task',
    description: 'Manual study task',
    hours: 1,
    completed: false,
  };
}

export function generateWeeklyPlan({ student, weekStart }) {
  const start = toISODate(getStartOfWeek(weekStart));
  return {
    id: getPlanId(student?.id || 'student', start),
    studentId: student?.id || null,
    weekStart: start,
    published: false,
    days: DAY_KEYS.reduce((collection, dayKey) => {
      collection[dayKey] = [];
      return collection;
    }, {}),
    suggestedHours: student ? calculateStudyAllocation(student) : {},
  };
}

export function createSeedWeeklyPlans() {
  return {};
}
