import { createLocalSeedState } from '../data/localPortalSeed';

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

function readJSON(key) {
  try {
    return JSON.parse(window.localStorage.getItem(key));
  } catch {
    return null;
  }
}

function writeJSON(key, value) {
  window.localStorage.setItem(key, JSON.stringify(value));
}

function mergeUsers(existingUsers, nextUsers) {
  return {
    ...(existingUsers && typeof existingUsers === 'object' ? existingUsers : {}),
    ...nextUsers,
  };
}

function keepNonStudentUsers(users) {
  return Object.values(users || {}).reduce((collection, user) => {
    if (user?.role !== 'student' && user?.email) {
      collection[user.email.toLowerCase()] = user;
    }
    return collection;
  }, {});
}

export function seedLocalPortalStorage({ force = false } = {}) {
  if (typeof window === 'undefined') return false;

  const existingStudents = Array.isArray(readJSON(LS_STUDENTS)) ? readJSON(LS_STUDENTS) : [];
  const existingUsers = readJSON(LS_USERS);

  if (!force && existingStudents.length > 0) {
    return false;
  }

  const seed = createLocalSeedState();
  const preservedUsers = force ? keepNonStudentUsers(existingUsers) : existingUsers;
  const nextUsers = mergeUsers(preservedUsers, seed.users);

  writeJSON(LS_USERS, nextUsers);
  writeJSON(LS_STUDENTS, seed.students);
  writeJSON(LS_SESSIONS, seed.sessions);
  writeJSON(LS_WEEKLY_PLANS, seed.weeklyPlans);
  writeJSON(LS_TASK_COMPLETION, seed.taskCompletion);
  writeJSON(LS_NOTES, seed.notes);
  writeJSON(LS_MQL_ENTRIES, seed.mqlEntries);
  writeJSON(LS_PRACTICE_TESTS, seed.practiceTests);
  writeJSON(LS_STUDENT_PAYMENTS, seed.studentPayments);
  writeJSON(LS_TEAM_PAYMENTS, seed.teamPayments);
  window.localStorage.removeItem(LS_SESSION);

  return true;
}
