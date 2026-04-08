// ── Airtable Configuration ──────────────────────────────────────────
// All Airtable settings centralised here.
// In production, requests go through the Netlify proxy (no client-side keys).
// For local dev, set VITE_AIRTABLE_PAT and VITE_AIRTABLE_BASE_ID in .env.

export const AIRTABLE_CONFIG = {
  // Only set when VITE_ prefix vars exist (local dev mode)
  apiKey: import.meta.env.VITE_AIRTABLE_PAT || '',
  baseId: import.meta.env.VITE_AIRTABLE_BASE_ID || '',
  // Table names — change these if you rename tables in Airtable
  tables: {
    students: 'Students',
    sessions: 'Sessions',
    payments: 'Payments',
    mqlEntries: 'MQL Entries',
    weeklyPlans: 'Weekly Plans',
    coaches: 'Coaches',
    users: 'Users',
    practiceTests: 'Practice Tests',
    taskCompletion: 'Task Completion',
    studentNotes: 'Student Notes',
    applications: 'Applications',
    personalStatements: 'Personal Statements',
    meetingNotes: 'Meeting Notes',
    schoolLists: 'School Lists',
    milestones: 'Milestones',
    coachFlags: 'Coach Flags',
    cycleStages: 'Cycle Stages',
    documentStatus: 'Document Status',
    coachSessionNotes: 'Coach Session Notes',
    studentIntakes: 'Student Intakes',
    draftSchoolLists: 'Draft School Lists',
    appTracker: 'App Tracker',
    flashcards: 'Flashcards',
    reviewHistory: 'Review History',
  },
};

function normalizeEnvValue(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function hasRealClientCredentials(apiKey, baseId) {
  const normalizedApiKey = normalizeEnvValue(apiKey);
  const normalizedBaseId = normalizeEnvValue(baseId);

  if (!normalizedApiKey || !normalizedBaseId) return false;

  // Ignore untouched example values copied from `.env.example`.
  if (/^patX+$/i.test(normalizedApiKey)) return false;
  if (/^appX+$/i.test(normalizedBaseId)) return false;

  return true;
}

function hasProxyRuntime(location) {
  if (!location) return false;
  if (location.hostname !== 'localhost') return true;
  return location.port === '8888';
}

export function resolveAirtableMode({
  portalDataSource = import.meta.env.VITE_PORTAL_DATA_SOURCE,
  apiKey = AIRTABLE_CONFIG.apiKey,
  baseId = AIRTABLE_CONFIG.baseId,
  location = typeof window !== 'undefined' ? window.location : null,
} = {}) {
  const dataSource = normalizeEnvValue(portalDataSource).toLowerCase();
  const demoMode = dataSource === 'demo' || dataSource === 'local';
  const clientConfigured = hasRealClientCredentials(apiKey, baseId);
  const proxyConfigured = hasProxyRuntime(location);

  return {
    dataSource: dataSource || 'auto',
    clientConfigured,
    proxyConfigured,
    useProxy: !demoMode && !clientConfigured && proxyConfigured,
    airtableEnabled: demoMode ? false : clientConfigured || proxyConfigured,
  };
}

/**
 * Whether we should use the server-side proxy (production) or direct Airtable (local dev).
 */
export const USE_PROXY = resolveAirtableMode().useProxy;

export function isAirtableConfigured() {
  return resolveAirtableMode().airtableEnabled;
}
