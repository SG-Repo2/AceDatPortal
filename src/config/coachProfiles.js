/**
 * Coach Profile Configuration
 *
 * Each coach gets a profile that defines their type, features, and routing.
 * This system replaces hardcoded coach-specific page folders with a
 * config-driven approach. To add a new coach:
 *
 * 1. Add their profile here
 * 2. Set their Coach field in Airtable Users table
 * 3. Done — no new pages needed
 *
 * Coach types determine which features and navigation items are available.
 */

export const COACH_TYPES = {
  DAT: 'dat',
  APPLICATION: 'application',
  PAT_QR: 'pat_qr',
};

/**
 * Feature flags per coach type.
 * These control which sections appear in navigation and which pages load.
 */
export const COACH_TYPE_FEATURES = {
  [COACH_TYPES.DAT]: {
    hasDATResults: true,
    hasMQLAggregator: true,
    hasPlanningHub: true,
    hasSessions: true,
    hasPayments: true,
    hasScheduler: true,
    hasStrategyGuide: true,
    hasApplicationCoaching: false,
    hasInterviewPrep: false,
  },
  [COACH_TYPES.APPLICATION]: {
    hasDATResults: false,
    hasMQLAggregator: false,
    hasPlanningHub: false,
    hasSessions: true,
    hasPayments: true,
    hasScheduler: true,
    hasStrategyGuide: false,
    hasApplicationCoaching: true,
    hasInterviewPrep: true,
  },
  [COACH_TYPES.PAT_QR]: {
    hasDATResults: false,
    hasMQLAggregator: true,
    hasPlanningHub: false,
    hasSessions: true,
    hasPayments: true,
    hasScheduler: false,
    hasStrategyGuide: false,
    hasApplicationCoaching: false,
    hasInterviewPrep: false,
  },
};

/**
 * Individual coach profiles.
 * The `name` field must match the Coach field in Airtable exactly.
 */
export const COACH_PROFILES = {
  Thomas: {
    name: 'Thomas',
    type: COACH_TYPES.DAT,
    displayName: 'Thomas',
    homePath: '/coach/dashboard',
    theme: 'default',
    isMaster: true,
    features: COACH_TYPE_FEATURES[COACH_TYPES.DAT],
  },
  Farwa: {
    name: 'Farwa',
    type: COACH_TYPES.APPLICATION,
    displayName: 'Farwa',
    homePath: '/coach/farwa/dashboard',
    theme: 'farwa',
    features: COACH_TYPE_FEATURES[COACH_TYPES.APPLICATION],
  },
  Sarah: {
    name: 'Sarah',
    type: COACH_TYPES.PAT_QR,
    displayName: 'Sarah',
    homePath: '/coach/sarah/dashboard',
    theme: 'sarah',
    features: COACH_TYPE_FEATURES[COACH_TYPES.PAT_QR],
  },
};

/**
 * Get a coach profile by name. Falls back to a default DAT coach profile.
 */
export function getCoachProfile(coachName) {
  return COACH_PROFILES[coachName] || {
    name: coachName || 'Unknown',
    type: COACH_TYPES.DAT,
    displayName: coachName || 'Coach',
    homePath: '/coach/dashboard',
    theme: 'default',
    features: COACH_TYPE_FEATURES[COACH_TYPES.DAT],
  };
}

/**
 * Check if a coach is the master/owner with full visibility across all coaches.
 * Master coaches can see and edit ALL students regardless of assignment.
 */
export function isMasterCoach(coachName) {
  const profile = getCoachProfile(coachName);
  return profile.isMaster === true;
}

/**
 * Check if a coach has a specific feature enabled.
 */
export function coachHasFeature(coachName, feature) {
  const profile = getCoachProfile(coachName);
  return profile.features?.[feature] || false;
}
