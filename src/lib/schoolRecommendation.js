/**
 * School Recommendation Engine
 *
 * Generates strategic dental school recommendations based on student profile.
 * Uses a multi-factor scoring system that balances:
 * - Academic competitiveness (DAT + GPA fit)
 * - Geographic fit (state, region, OOS friendliness)
 * - Mission alignment (service, research, community, faith, etc.)
 * - Budget fit (tuition affordability)
 * - Strategic value (acceptance rate, class size, overall positioning)
 *
 * Schools are bucketed into: Reach, Target, Safer, Mission Fit, Strategic Wildcard
 * Each recommendation includes transparent reasoning.
 */

import { DENTAL_SCHOOLS } from '../data/dentalSchoolDatabase';

// ── SCORING WEIGHTS ──────────────────────────────────────────────────────────
const WEIGHTS = {
  academic: 0.35,     // DAT + GPA competitiveness
  geographic: 0.20,   // state match, region pref, OOS friendliness
  mission: 0.15,      // mission alignment with student preferences
  budget: 0.15,       // cost vs student budget sensitivity
  strategic: 0.15,    // acceptance rate, class size, overall value
};

// ── TIER THRESHOLDS ──────────────────────────────────────────────────────────
// Based on combined academic score (0-100 scale)
const TIER = {
  REACH_FLOOR: 65,     // above this = Reach (student below school average)
  TARGET_FLOOR: 35,    // 35-65 = Target (competitive match)
  SAFER_CEILING: 35,   // below 35 = Safer (student above school average)
};

// ── BUCKET DEFINITIONS ──────────────────────────────────────────────────────
export const BUCKETS = {
  REACH: 'Reach',
  TARGET: 'Target',
  SAFER: 'Safer',
  MISSION_FIT: 'Mission Fit',
  WILDCARD: 'Strategic Wildcard',
};

// ── ACADEMIC SCORING ─────────────────────────────────────────────────────────
function scoreAcademic(student, school) {
  // DAT component: how far is school avg from student score?
  const datDiff = school.avgDat - (student.datAA || 0);
  // GPA component
  const gpaDiff = school.avgGpa - (student.cumulativeGpa || 0);

  // Convert differences to a 0-100 difficulty score
  // Positive diff = school is harder, negative = student is above average
  let datScore = 50 + (datDiff * 15); // ~15 points per DAT point
  let gpaScore = 50 + (gpaDiff * 100); // ~100 points per 1.0 GPA

  // Clamp both to 0-100
  datScore = Math.max(0, Math.min(100, datScore));
  gpaScore = Math.max(0, Math.min(100, gpaScore));

  // Weight DAT slightly more (60/40)
  return datScore * 0.6 + gpaScore * 0.4;
}

// ── GEOGRAPHIC SCORING ───────────────────────────────────────────────────────
function scoreGeographic(student, school) {
  let score = 50; // neutral baseline

  const isHomeState = student.residencyState === school.state;
  const isPreferredRegion = (student.geographicPrefs || []).some(
    pref => pref.toLowerCase() === school.region?.toLowerCase() ||
            pref.toLowerCase() === school.state?.toLowerCase()
  );

  if (isHomeState) {
    // Home state is a huge advantage for public schools
    score -= school.isPrivate ? 10 : 30;
  } else {
    // OOS penalty based on in-state percentage
    if (school.instatePct >= 85) score += 25; // very hard OOS
    else if (school.instatePct >= 70) score += 15;
    else if (school.instatePct >= 50) score += 5;
    else score -= 5; // OOS-friendly schools get a slight boost
  }

  if (isPreferredRegion) score -= 10; // preferred region bonus

  // OOS-friendly schools are better for non-residents
  if (!isHomeState && school.oosFriendly) score -= 15;

  return Math.max(0, Math.min(100, score));
}

// ── MISSION SCORING ──────────────────────────────────────────────────────────
function scoreMission(student, school) {
  let score = 50;
  const prefs = (student.missionPrefs || []).map(p => p.toLowerCase());
  const tags = (school.missionTags || []).map(t => t.toLowerCase());

  if (prefs.length === 0 || tags.length === 0) return 50; // neutral if no data

  // Count matches
  const matches = prefs.filter(p => {
    return tags.some(t => t.includes(p) || p.includes(t));
  }).length;

  // Scale: each match reduces score (lower = better fit)
  score -= matches * 15;

  // Bonus for non-traditional applicants at friendly schools
  if (student.isNonTraditional && school.nonTradFriendly) score -= 10;
  // Bonus for reapplicants at friendly schools
  if (student.isReapplicant && school.reapplicantFriendly) score -= 10;

  return Math.max(0, Math.min(100, score));
}

// ── BUDGET SCORING ───────────────────────────────────────────────────────────
function scoreBudget(student, school) {
  if (!student.budgetSensitivity || student.budgetSensitivity === 'none') return 50;

  const isHomeState = student.residencyState === school.state;
  const tuition = isHomeState ? school.isAnnual : school.oosAnnual;
  const fourYearCost = tuition * 4.2; // ~4% annual increase

  let score = 50;

  if (student.budgetSensitivity === 'high') {
    // Heavily penalize expensive schools
    if (fourYearCost > 350000) score += 30;
    else if (fourYearCost > 280000) score += 20;
    else if (fourYearCost > 200000) score += 10;
    else score -= 10;
  } else if (student.budgetSensitivity === 'moderate') {
    if (fourYearCost > 380000) score += 20;
    else if (fourYearCost > 300000) score += 10;
    else score -= 5;
  }
  // 'low' budget sensitivity = minimal penalty

  return Math.max(0, Math.min(100, score));
}

// ── STRATEGIC SCORING ────────────────────────────────────────────────────────
function scoreStrategic(student, school) {
  let score = 50;

  // Higher acceptance rate = easier placement = better strategic value for the list
  if (school.acceptRate >= 15) score -= 15;
  else if (school.acceptRate >= 10) score -= 8;
  else if (school.acceptRate >= 7) score -= 3;
  else if (school.acceptRate < 4) score += 15;

  // Larger class size = more seats = slightly better odds
  if (school.classSize >= 150) score -= 5;
  else if (school.classSize <= 50) score += 5;

  return Math.max(0, Math.min(100, score));
}

// ── COMPOSITE SCORING ────────────────────────────────────────────────────────
function computeScore(student, school) {
  const academic = scoreAcademic(student, school);
  const geographic = scoreGeographic(student, school);
  const mission = scoreMission(student, school);
  const budget = scoreBudget(student, school);
  const strategic = scoreStrategic(student, school);

  const composite =
    academic * WEIGHTS.academic +
    geographic * WEIGHTS.geographic +
    mission * WEIGHTS.mission +
    budget * WEIGHTS.budget +
    strategic * WEIGHTS.strategic;

  return {
    composite: Math.round(composite * 10) / 10,
    breakdown: {
      academic: Math.round(academic),
      geographic: Math.round(geographic),
      mission: Math.round(mission),
      budget: Math.round(budget),
      strategic: Math.round(strategic),
    },
  };
}

// ── BUCKETING LOGIC ──────────────────────────────────────────────────────────
function assignBucket(student, school, scores) {
  const { academic } = scores.breakdown;

  // Mission Fit: strong mission alignment regardless of stats
  const prefs = (student.missionPrefs || []).map(p => p.toLowerCase());
  const tags = (school.missionTags || []).map(t => t.toLowerCase());
  const missionMatches = prefs.filter(p => tags.some(t => t.includes(p) || p.includes(t))).length;
  if (missionMatches >= 2 && academic >= TIER.TARGET_FLOOR && academic < TIER.REACH_FLOOR) {
    return BUCKETS.MISSION_FIT;
  }

  // Academic-based primary bucketing
  if (academic >= TIER.REACH_FLOOR) return BUCKETS.REACH;
  if (academic >= TIER.TARGET_FLOOR) return BUCKETS.TARGET;
  return BUCKETS.SAFER;
}

// ── REASON TAG GENERATION ────────────────────────────────────────────────────
function generateReasons(student, school, scores, bucket) {
  const reasons = [];
  const tags = [];
  const { academic, geographic, mission, budget } = scores.breakdown;
  const isHomeState = student.residencyState === school.state;

  // Academic reasons
  if (bucket === BUCKETS.REACH) {
    const datDiff = school.avgDat - (student.datAA || 0);
    if (datDiff >= 2) {
      tags.push('High academic bar');
      reasons.push(`School avg DAT (${school.avgDat}) is ${datDiff.toFixed(1)} points above your score — this is a genuine reach.`);
    } else {
      tags.push('Competitive stats');
      reasons.push('Your stats are close but below their average — a stretch that could pay off with strong materials.');
    }
  } else if (bucket === BUCKETS.SAFER) {
    tags.push('Stats advantage');
    reasons.push('Your DAT and GPA are above their class average — you have a statistical edge here.');
  } else if (bucket === BUCKETS.TARGET) {
    tags.push('Good stat match');
    reasons.push('Your academic profile aligns well with their admitted class averages.');
  }

  // Geographic reasons
  if (isHomeState && !school.isPrivate) {
    tags.push('In-state advantage');
    reasons.push(`As a ${school.state} resident, you get in-state tuition and admissions preference.`);
  } else if (!isHomeState && school.oosFriendly) {
    tags.push('OOS friendly');
    reasons.push(`This school accepts ${100 - school.instatePct}%+ out-of-state — no geographic penalty.`);
  } else if (!isHomeState && school.instatePct >= 80) {
    tags.push('OOS difficult');
    reasons.push(`Strong in-state preference (${school.instatePct}% in-state) — apply only if stats are well above average.`);
  }

  // Mission reasons
  const prefs = (student.missionPrefs || []).map(p => p.toLowerCase());
  const schoolTags = (school.missionTags || []).map(t => t.toLowerCase());
  const missionMatches = prefs.filter(p => schoolTags.some(t => t.includes(p) || p.includes(t)));
  if (missionMatches.length > 0) {
    tags.push('Mission aligned');
    reasons.push(`Aligns with your interest in: ${missionMatches.join(', ')}.`);
  }

  // Budget reasons
  if (budget <= 30) {
    tags.push('Budget conscious');
    const tuition = isHomeState ? school.isAnnual : school.oosAnnual;
    reasons.push(`Affordable option at ~$${(tuition / 1000).toFixed(0)}k/year${isHomeState ? ' (in-state rate)' : ''}.`);
  } else if (budget >= 70 && student.budgetSensitivity === 'high') {
    tags.push('Expensive');
    reasons.push('High cost relative to your budget preference.');
  }

  // Non-trad / reapplicant reasons
  if (student.isNonTraditional && school.nonTradFriendly) {
    tags.push('Non-trad friendly');
    reasons.push('This school values non-traditional applicants and uses holistic review.');
  }
  if (student.isReapplicant && school.reapplicantFriendly) {
    tags.push('Reapplicant friendly');
    reasons.push('Friendly to reapplicants — they value persistence and growth narrative.');
  }

  // Strategic value
  if (school.acceptRate >= 14) {
    tags.push('Higher acceptance rate');
  }
  if (school.classSize >= 150) {
    tags.push('Large class');
  }

  return { tags, reasons };
}

// ── MAIN RECOMMENDATION ENGINE ───────────────────────────────────────────────
/**
 * Generate school recommendations based on student profile.
 *
 * @param {Object} studentProfile - Student intake data
 * @param {Object} options - Configuration options
 * @returns {Object} Recommendation results with bucketed schools
 */
export function generateRecommendations(studentProfile, options = {}) {
  const {
    maxSchools = 25,
    excludeSlugs = [],
    includeOnlySlugs = null, // if set, only consider these schools
  } = options;

  // Get eligible schools
  let eligible = DENTAL_SCHOOLS.filter(school => {
    // Exclude specific schools
    if (excludeSlugs.includes(school.slug)) return false;
    // Include-only filter
    if (includeOnlySlugs && !includeOnlySlugs.includes(school.slug)) return false;
    // Exclude schools that are >95% in-state and student is OOS
    if (school.instatePct >= 95 && studentProfile.residencyState !== school.state) return false;
    return true;
  });

  // Score each school
  let scored = eligible.map(school => {
    const scores = computeScore(studentProfile, school);
    const bucket = assignBucket(studentProfile, school, scores);
    const { tags, reasons } = generateReasons(studentProfile, school, scores, bucket);

    return {
      school,
      scores,
      bucket,
      tags,
      reasons,
      priority: 0, // will be set after sorting
    };
  });

  // Sort by composite score (lower = better fit)
  scored.sort((a, b) => a.scores.composite - b.scores.composite);

  // Assign priority ranks
  scored.forEach((item, i) => { item.priority = i + 1; });

  // Bucket distribution
  const buckets = {
    [BUCKETS.REACH]: scored.filter(s => s.bucket === BUCKETS.REACH),
    [BUCKETS.TARGET]: scored.filter(s => s.bucket === BUCKETS.TARGET),
    [BUCKETS.SAFER]: scored.filter(s => s.bucket === BUCKETS.SAFER),
    [BUCKETS.MISSION_FIT]: scored.filter(s => s.bucket === BUCKETS.MISSION_FIT),
    [BUCKETS.WILDCARD]: [],
  };

  // Strategic Wildcards: pick 1-2 schools that are interesting strategic adds
  // Look for schools with unusual value: high acceptance rate + good stats + mission match
  const wildcardCandidates = scored
    .filter(s => s.bucket === BUCKETS.TARGET || s.bucket === BUCKETS.SAFER)
    .filter(s => s.school.acceptRate >= 10 || s.tags.includes('Mission aligned'))
    .filter(s => !buckets[BUCKETS.MISSION_FIT].some(m => m.school.slug === s.school.slug))
    .slice(0, 3);

  wildcardCandidates.forEach(wc => {
    // Move from their current bucket to wildcard
    const currentBucket = buckets[wc.bucket];
    const idx = currentBucket.findIndex(s => s.school.slug === wc.school.slug);
    if (idx >= 0) currentBucket.splice(idx, 1);
    wc.bucket = BUCKETS.WILDCARD;
    wc.tags.push('Strategic add');
    wc.reasons.push('Strategically valuable addition to round out your list.');
    buckets[BUCKETS.WILDCARD].push(wc);
  });

  // Trim to maxSchools while maintaining distribution
  const selected = selectBalanced(buckets, maxSchools);

  // Generate list health analysis
  const health = analyzeListHealth(selected, studentProfile);

  return {
    recommendations: selected,
    buckets,
    allScored: scored,
    health,
    studentProfile,
    generatedAt: new Date().toISOString(),
  };
}

// ── BALANCED SELECTION ───────────────────────────────────────────────────────
function selectBalanced(buckets, maxSchools) {
  // Ideal distribution for a list of ~15-20:
  // 3-4 Reach, 6-8 Target, 3-4 Safer, 2-3 Mission Fit, 1-2 Wildcard
  const targets = {
    [BUCKETS.REACH]: Math.max(2, Math.min(5, Math.round(maxSchools * 0.20))),
    [BUCKETS.TARGET]: Math.max(4, Math.min(10, Math.round(maxSchools * 0.35))),
    [BUCKETS.SAFER]: Math.max(2, Math.min(5, Math.round(maxSchools * 0.20))),
    [BUCKETS.MISSION_FIT]: Math.max(1, Math.min(4, Math.round(maxSchools * 0.15))),
    [BUCKETS.WILDCARD]: Math.max(1, Math.min(3, Math.round(maxSchools * 0.10))),
  };

  const selected = [];

  // Fill each bucket up to its target
  Object.entries(targets).forEach(([bucket, target]) => {
    const available = buckets[bucket] || [];
    selected.push(...available.slice(0, target));
  });

  // If under maxSchools, fill from remaining Target schools
  if (selected.length < maxSchools) {
    const remaining = (buckets[BUCKETS.TARGET] || [])
      .filter(s => !selected.some(sel => sel.school.slug === s.school.slug));
    selected.push(...remaining.slice(0, maxSchools - selected.length));
  }

  return selected;
}

// ── LIST HEALTH ANALYSIS ─────────────────────────────────────────────────────
function analyzeListHealth(selected, student) {
  const warnings = [];
  const tips = [];

  const counts = {};
  selected.forEach(s => {
    counts[s.bucket] = (counts[s.bucket] || 0) + 1;
  });

  const total = selected.length;

  // Too few schools
  if (total < 8) {
    warnings.push('Your list is short. Most advisors recommend 12-18 schools for a competitive cycle.');
  }

  // Too many schools
  if (total > 22) {
    tips.push('Consider narrowing your list — applying to 22+ schools is expensive and time-consuming without much strategic benefit.');
  }

  // No safety schools
  if ((counts[BUCKETS.SAFER] || 0) === 0) {
    warnings.push('No safer schools on your list. Add 2-3 schools where your stats are above average to protect against a tough cycle.');
  }

  // Too reach-heavy
  const reachPct = ((counts[BUCKETS.REACH] || 0) / total) * 100;
  if (reachPct > 50) {
    warnings.push('More than half your list is reaches. This is risky — add more targets and safers.');
  }

  // No reach schools (if stats support it)
  if ((counts[BUCKETS.REACH] || 0) === 0 && (student.datAA || 0) >= 19) {
    tips.push('Your stats support adding 2-3 reach schools to aim high.');
  }

  // Budget warning
  const avgCost = selected.reduce((sum, s) => {
    const isHome = student.residencyState === s.school.state;
    return sum + (isHome ? s.school.isAnnual : s.school.oosAnnual);
  }, 0) / (total || 1);

  if (avgCost > 80000 && student.budgetSensitivity === 'high') {
    warnings.push('Average tuition on your list is high relative to your budget preference. Consider adding more affordable public schools.');
  }

  // Geographic diversity
  const states = new Set(selected.map(s => s.school.state));
  if (states.size <= 2 && total >= 8) {
    tips.push('Your list is geographically concentrated. Consider diversifying to improve overall odds.');
  }

  // In-state representation
  const homeStateSchools = selected.filter(s => s.school.state === student.residencyState);
  if (homeStateSchools.length === 0 && student.residencyState) {
    const homeOptions = selected.length > 0; // placeholder
    tips.push(`No ${student.residencyState} schools on your list. Public schools in your home state often give significant admissions preference.`);
  }

  return {
    total,
    distribution: counts,
    warnings,
    tips,
    avgCost: Math.round(avgCost),
    stateCount: states.size,
    isBalanced: warnings.length === 0,
  };
}

// ── STUDENT PROFILE VALIDATOR ────────────────────────────────────────────────
export function validateProfile(profile) {
  const errors = [];
  const warnings = [];

  if (!profile.cumulativeGpa || profile.cumulativeGpa < 1 || profile.cumulativeGpa > 4.0) {
    errors.push('Cumulative GPA is required (1.0-4.0).');
  }
  if (!profile.datAA || profile.datAA < 1 || profile.datAA > 30) {
    errors.push('DAT Academic Average is required (1-30).');
  }
  if (!profile.residencyState) {
    errors.push('Residency state is required.');
  }

  // Warnings for incomplete but usable profiles
  if (!profile.scienceGpa) warnings.push('Science GPA not provided — using cumulative GPA for all calculations.');
  if (!profile.datTS) warnings.push('DAT TS score not provided — AA will be used as primary DAT metric.');
  if (!profile.datPAT) warnings.push('DAT PAT score not provided.');
  if ((profile.missionPrefs || []).length === 0) warnings.push('No mission preferences set — mission fit scoring will be neutral.');
  if (!profile.budgetSensitivity) warnings.push('Budget sensitivity not set — cost scoring will be neutral.');

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
}

// ── EXPORT ALL ───────────────────────────────────────────────────────────────
export { DENTAL_SCHOOLS };
