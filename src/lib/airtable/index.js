// ── Public API for the Airtable layer ───────────────────────────────
export { AIRTABLE_CONFIG, isAirtableConfigured } from './config';
export { listRecords, getRecord, createRecords, updateRecords, deleteRecords, findRecord } from './client';
export { Students, Sessions, Payments, MQLEntries, WeeklyPlans, Users } from './tables';
