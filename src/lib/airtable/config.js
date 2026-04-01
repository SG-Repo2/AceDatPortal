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
  },
};

/**
 * Whether we should use the server-side proxy (production) or direct Airtable (local dev).
 */
export const USE_PROXY = !AIRTABLE_CONFIG.apiKey && typeof window !== 'undefined';

export function isAirtableConfigured() {
  // Configured if either direct keys exist OR we're in production (proxy mode)
  if (AIRTABLE_CONFIG.apiKey && AIRTABLE_CONFIG.baseId) return true;
  // In production without client keys, proxy is available
  if (USE_PROXY && window.location.hostname !== 'localhost') return true;
  // On localhost without keys, proxy may still be available via netlify dev
  if (USE_PROXY && window.location.hostname === 'localhost') return true;
  return false;
}
