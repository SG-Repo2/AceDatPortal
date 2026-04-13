import { getCoachProfile } from '../../../config/coachProfiles';

/**
 * Session/account helpers used by PortalProvider orchestration.
 * These functions are pure and keep provider-facing contracts unchanged.
 */
export function normalizeUsers(users, bootstrapCoachAccount) {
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

  if (bootstrapCoachAccount?.email && !normalized[bootstrapCoachAccount.email]) {
    normalized[bootstrapCoachAccount.email] = bootstrapCoachAccount;
  }

  return normalized;
}

export function getCoachSessionFields(account) {
  if (account?.role !== 'coach') return {};

  return {
    coachRoles: account.coachRoles ?? account.roles ?? [],
    coachSpecialties: account.coachSpecialties ?? account.specialties ?? [],
    coachFeatureFlags: account.coachFeatureFlags ?? account.featureFlags ?? [],
    coachScope: account.coachScope ?? account.scope ?? '',
    coachSlug: account.coachSlug ?? account.slug ?? '',
  };
}

export function getHomePathForAccount(account) {
  if (!account) return '/';
  if (account.homePath) return account.homePath;
  if (account.role === 'coach') return getCoachProfile(account).homePath;
  return '/student/dashboard';
}

export function createSessionState(account, extra = {}) {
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

export function createProfileState(account) {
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
