/**
 * Coach profile and feature configuration.
 *
 * This file is the compatibility bridge between the legacy
 * identity-based setup ("Farwa"/"Sarah") and the new
 * specialty-based setup ("APP_COACH"/"SUBJECT_COACH").
 *
 * Existing named coaches still resolve correctly, but future coaches can be
 * configured through the Users record without adding more hard-coded names.
 */

export const COACH_ROLES = Object.freeze({
  COACH: 'COACH',
  MASTER_COACH: 'MASTER_COACH',
});

export const COACH_SPECIALTIES = Object.freeze({
  DAT_COACH: 'DAT_COACH',
  APP_COACH: 'APP_COACH',
  SUBJECT_COACH: 'SUBJECT_COACH',
});

export const COACH_TYPES = Object.freeze({
  DAT: 'dat',
  APPLICATION: 'application',
  PAT_QR: 'pat_qr',
});

export const COACH_SCOPES = Object.freeze({
  ASSIGNED: 'assigned',
  ALL: 'all',
});

export const COACH_SPECIALTY_FEATURES = Object.freeze({
  [COACH_SPECIALTIES.DAT_COACH]: {
    canAccessCoachDashboard: true,
    canAccessDatResults: true,
    canAccessMqlAggregator: true,
    canAccessPlanningHub: true,
    canAccessCoachStudents: true,
    canAccessCoachPayments: true,
    canAccessCoachScheduler: true,
  },
  [COACH_SPECIALTIES.APP_COACH]: {
    canAccessAppDashboard: true,
    canAccessAppStudents: true,
    canAccessAppSessions: true,
    canAccessAppScheduler: true,
    canAccessApplicationTracker: true,
    canAccessDocReview: true,
    canAccessEssayWorkspace: true,
    canAccessInterviewPrep: true,
    canAccessAppPayments: true,
  },
  [COACH_SPECIALTIES.SUBJECT_COACH]: {
    canAccessSubjectDashboard: true,
    canAccessSubjectStudents: true,
    canAccessSubjectSessions: true,
    canAccessPATMQL: true,
    canAccessSubjectPayments: true,
  },
});

export const COACH_TYPE_FEATURES = Object.freeze({
  [COACH_TYPES.DAT]: COACH_SPECIALTY_FEATURES[COACH_SPECIALTIES.DAT_COACH],
  [COACH_TYPES.APPLICATION]: COACH_SPECIALTY_FEATURES[COACH_SPECIALTIES.APP_COACH],
  [COACH_TYPES.PAT_QR]: COACH_SPECIALTY_FEATURES[COACH_SPECIALTIES.SUBJECT_COACH],
});

const MASTER_COACH_FEATURES = Object.freeze({
  canAccessAllStudents: true,
  canAccessAllSpecialties: true,
  canAccessCoachDashboard: true,
  canAccessDatResults: true,
  canAccessMqlAggregator: true,
  canAccessPlanningHub: true,
  canAccessCoachStudents: true,
  canAccessCoachPayments: true,
  canAccessCoachScheduler: true,
  canAccessAppDashboard: true,
  canAccessAppStudents: true,
  canAccessAppSessions: true,
  canAccessAppScheduler: true,
  canAccessApplicationTracker: true,
  canAccessDocReview: true,
  canAccessEssayWorkspace: true,
  canAccessInterviewPrep: true,
  canAccessAppPayments: true,
  canAccessSubjectDashboard: true,
  canAccessSubjectStudents: true,
  canAccessSubjectSessions: true,
  canAccessPATMQL: true,
  canAccessSubjectPayments: true,
});

const LEGACY_COACH_PROFILES = Object.freeze({
  Thomas: {
    name: 'Thomas',
    displayName: 'Thomas',
    roles: [COACH_ROLES.MASTER_COACH],
    specialties: [
      COACH_SPECIALTIES.DAT_COACH,
      COACH_SPECIALTIES.APP_COACH,
      COACH_SPECIALTIES.SUBJECT_COACH,
    ],
    scope: COACH_SCOPES.ALL,
    homePath: '/coach/dashboard',
    theme: 'default',
  },
  Farwa: {
    name: 'Farwa',
    displayName: 'Farwa',
    roles: [COACH_ROLES.COACH],
    specialties: [COACH_SPECIALTIES.APP_COACH],
    scope: COACH_SCOPES.ASSIGNED,
    homePath: '/coach/farwa/dashboard',
    theme: 'farwa',
  },
  Sarah: {
    name: 'Sarah',
    displayName: 'Sarah',
    roles: [COACH_ROLES.COACH],
    specialties: [COACH_SPECIALTIES.SUBJECT_COACH],
    scope: COACH_SCOPES.ASSIGNED,
    homePath: '/coach/sarah/dashboard',
    theme: 'sarah',
  },
});

function uniqueStrings(values) {
  return [...new Set(values.filter(Boolean).map((value) => String(value).trim()).filter(Boolean))];
}

export function normalizeCoachList(value) {
  if (Array.isArray(value)) {
    return uniqueStrings(
      value.flatMap((entry) => normalizeCoachList(entry)),
    );
  }

  if (value == null || value === '') return [];

  if (typeof value === 'object') {
    return uniqueStrings(Object.keys(value).filter((key) => value[key]));
  }

  return uniqueStrings(String(value).split(/[\n,;|]/g));
}

function normalizeFeatureFlags(value) {
  if (!value) return {};

  if (Array.isArray(value) || typeof value === 'string') {
    return normalizeCoachList(value).reduce((flags, key) => {
      flags[key] = true;
      return flags;
    }, {});
  }

  if (typeof value === 'object') {
    return Object.entries(value).reduce((flags, [key, enabled]) => {
      if (enabled != null) flags[key] = Boolean(enabled);
      return flags;
    }, {});
  }

  return {};
}

function mergeFeatureMaps(...maps) {
  return maps.reduce((merged, map) => {
    Object.entries(map || {}).forEach(([key, value]) => {
      if (typeof value === 'boolean') {
        merged[key] = Boolean(merged[key]) || value;
        return;
      }

      if (value != null && value !== '') {
        merged[key] = value;
      }
    });
    return merged;
  }, {});
}

function getDefaultHomePath({ scope, specialties }) {
  if (scope === COACH_SCOPES.ALL) return '/coach/dashboard';
  if (specialties.includes(COACH_SPECIALTIES.APP_COACH)) return '/coach/app/dashboard';
  if (specialties.includes(COACH_SPECIALTIES.SUBJECT_COACH)) return '/coach/subject/dashboard';
  return '/coach/dashboard';
}

function getDefaultTheme(specialties) {
  if (specialties.includes(COACH_SPECIALTIES.APP_COACH)) return 'farwa';
  if (specialties.includes(COACH_SPECIALTIES.SUBJECT_COACH)) return 'sarah';
  return 'default';
}

function getSpecialtyFeatures(specialties) {
  return specialties.reduce(
    (features, specialty) => mergeFeatureMaps(features, COACH_SPECIALTY_FEATURES[specialty]),
    {},
  );
}

export function buildCoachProfile(source) {
  const input = typeof source === 'string'
    ? { name: source }
    : (source || {});

  const legacyProfile = input.name ? LEGACY_COACH_PROFILES[input.name] : null;
  const roles = normalizeCoachList(
    input.coachRoles ?? input.roles ?? legacyProfile?.roles ?? [COACH_ROLES.COACH],
  );
  let specialties = normalizeCoachList(
    input.coachSpecialties ?? input.specialties ?? legacyProfile?.specialties,
  );
  const scope = input.coachScope
    ?? input.scope
    ?? legacyProfile?.scope
    ?? (roles.includes(COACH_ROLES.MASTER_COACH) ? COACH_SCOPES.ALL : COACH_SCOPES.ASSIGNED);

  if (specialties.length === 0 && scope === COACH_SCOPES.ALL) {
    specialties = [
      COACH_SPECIALTIES.DAT_COACH,
      COACH_SPECIALTIES.APP_COACH,
      COACH_SPECIALTIES.SUBJECT_COACH,
    ];
  }

  if (specialties.length === 0 && (input.role === 'coach' || legacyProfile)) {
    specialties = [COACH_SPECIALTIES.DAT_COACH];
  }

  const features = mergeFeatureMaps(
    getSpecialtyFeatures(specialties),
    legacyProfile?.features,
    normalizeFeatureFlags(input.coachFeatureFlags ?? input.featureFlags),
    scope === COACH_SCOPES.ALL ? MASTER_COACH_FEATURES : null,
  );

  const profile = {
    name: input.name || legacyProfile?.name || 'Coach',
    displayName: input.displayName || legacyProfile?.displayName || input.name || 'Coach',
    roles: roles.length ? roles : [COACH_ROLES.COACH],
    specialties,
    primarySpecialty: specialties[0] || COACH_SPECIALTIES.DAT_COACH,
    scope,
    homePath: input.homePath || legacyProfile?.homePath || getDefaultHomePath({ scope, specialties }),
    theme: input.theme || legacyProfile?.theme || getDefaultTheme(specialties),
    coachSlug: input.coachSlug || input.slug || legacyProfile?.coachSlug || null,
    features,
  };

  return {
    ...profile,
    isMaster: profile.scope === COACH_SCOPES.ALL || profile.roles.includes(COACH_ROLES.MASTER_COACH),
  };
}

export function getCoachProfile(source) {
  return buildCoachProfile(source);
}

export function isMasterCoach(source) {
  return getCoachProfile(source).isMaster === true;
}

export function coachHasFeature(source, feature) {
  return Boolean(getCoachProfile(source).features?.[feature]);
}
