#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════
// AceTheDAT Portal — One-Command Airtable Setup
// ═══════════════════════════════════════════════════════════════════
//
// This script does EVERYTHING:
//   1. Creates a new Airtable base called "AceTheDAT Portal"
//   2. Creates all 7 tables with properly typed fields
//   3. Seeds the coach user account (thomas@acethedat.com)
//   4. Seeds all 30 session history records
//   5. Writes your .env file automatically
//
// Usage:
//   node scripts/setup-airtable.mjs
//
// Prerequisites:
//   - Node.js 18+
//   - Your Airtable PAT set in .env or passed as env var
// ═══════════════════════════════════════════════════════════════════

import { writeFileSync, readFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = resolve(__dirname, '..');

// ── Read PAT from .env or env var ──────────────────────────────────
function getPAT() {
  // Check env var first
  if (process.env.VITE_AIRTABLE_PAT) return process.env.VITE_AIRTABLE_PAT;

  // Check .env file
  const envPath = resolve(PROJECT_ROOT, '.env');
  if (existsSync(envPath)) {
    const envContent = readFileSync(envPath, 'utf-8');
    const match = envContent.match(/VITE_AIRTABLE_PAT=(.+)/);
    if (match && match[1].trim().startsWith('pat')) return match[1].trim();
  }

  console.error('\n❌ No Airtable PAT found.');
  console.error('   Set VITE_AIRTABLE_PAT in your .env file or as an environment variable.\n');
  process.exit(1);
}

const PAT = getPAT();
const API_BASE = 'https://api.airtable.com/v0';

// ── HTTP helpers ────────────────────────────────────────────────────
async function airtableRequest(url, method = 'GET', body = null, retries = 3) {
  const options = {
    method,
    headers: {
      'Authorization': `Bearer ${PAT}`,
      'Content-Type': 'application/json',
    },
  };
  if (body) options.body = JSON.stringify(body);

  const response = await fetch(url, options);

  // Rate limit retry
  if (response.status === 429 && retries > 0) {
    console.log('  ⏳ Rate limited — waiting...');
    await sleep(1200);
    return airtableRequest(url, method, body, retries - 1);
  }

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Airtable ${response.status}: ${text}`);
  }

  if (response.status === 204) return null;
  return response.json();
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function createBatch(baseId, tableName, records) {
  const results = [];
  for (let i = 0; i < records.length; i += 10) {
    const batch = records.slice(i, i + 10).map(fields => ({ fields }));
    const url = `${API_BASE}/${baseId}/${encodeURIComponent(tableName)}`;
    const data = await airtableRequest(url, 'POST', { records: batch });
    if (data?.records) results.push(...data.records);
    // Respect rate limit
    if (i + 10 < records.length) await sleep(250);
  }
  return results;
}

// ═══════════════════════════════════════════════════════════════════
// STEP 1: Create the base with all tables
// ═══════════════════════════════════════════════════════════════════

const BASE_SCHEMA = {
  name: 'AceTheDAT Portal',
  tables: [
    {
      name: 'Students',
      fields: [
        { name: 'Portal ID', type: 'singleLineText' },
        { name: 'Full Name', type: 'singleLineText' },
        { name: 'Email', type: 'email' },
        { name: 'Phone', type: 'phoneNumber' },
        { name: 'Coach', type: 'singleLineText' },
        { name: 'Test Date', type: 'singleLineText' },
        { name: 'Package Type', type: 'singleSelect', options: { choices: [{ name: 'DAT Coaching' }, { name: 'DAT Biology' }, { name: 'DAT Chemistry' }, { name: 'DAT Reading' }, { name: 'DAT QR' }, { name: 'Application Support' }] } },
        { name: 'Phase', type: 'singleSelect', options: { choices: [{ name: 'Foundation' }, { name: 'Practice' }, { name: 'Peak' }, { name: 'Test Week' }, { name: 'Review' }] } },
        { name: 'Total Package Hours', type: 'number', options: { precision: 1 } },
        { name: 'Used Hours', type: 'number', options: { precision: 1 } },
        { name: 'Remaining Hours', type: 'number', options: { precision: 1 } },
        { name: 'Status', type: 'singleSelect', options: { choices: [{ name: 'Active' }, { name: 'Inactive' }, { name: 'Completed' }] } },
        { name: 'Amount Paid', type: 'currency', options: { precision: 2, symbol: '$' } },
        { name: 'Balance Due', type: 'currency', options: { precision: 2, symbol: '$' } },
        { name: 'Next Payment Due', type: 'singleLineText' },
        { name: 'Weekly Commitment Hours', type: 'number', options: { precision: 0 } },
        { name: 'Notes', type: 'multilineText' },
        { name: 'Color', type: 'singleLineText' },
      ],
    },
    {
      name: 'Sessions',
      fields: [
        { name: 'Session ID', type: 'singleLineText' },
        { name: 'Student Portal ID', type: 'singleLineText' },
        { name: 'Student Name', type: 'singleLineText' },
        { name: 'Coach', type: 'singleLineText' },
        { name: 'Date', type: 'singleLineText' },
        { name: 'Duration (hrs)', type: 'number', options: { precision: 1 } },
        { name: 'Topic', type: 'singleLineText' },
        { name: 'Type', type: 'singleSelect', options: { choices: [{ name: 'Tutoring' }, { name: 'Review' }, { name: 'Strategy' }] } },
        { name: 'Homework', type: 'multilineText' },
        { name: 'Notes', type: 'multilineText' },
        { name: 'Next Steps', type: 'multilineText' },
        { name: 'Status', type: 'singleSelect', options: { choices: [{ name: 'Completed' }, { name: 'Scheduled' }, { name: 'Cancelled' }] } },
      ],
    },
    {
      name: 'Payments',
      fields: [
        { name: 'Student Portal ID', type: 'singleLineText' },
        { name: 'Date', type: 'singleLineText' },
        { name: 'Amount', type: 'currency', options: { precision: 2, symbol: '$' } },
        { name: 'Method', type: 'singleLineText' },
        { name: 'Kind', type: 'singleLineText' },
        { name: 'Note', type: 'multilineText' },
        { name: 'Payee', type: 'singleLineText' },
        { name: 'Is Team Payout', type: 'checkbox', options: { icon: 'check', color: 'greenBright' } },
      ],
    },
    {
      name: 'MQL Entries',
      fields: [
        { name: 'Student Portal ID', type: 'singleLineText' },
        { name: 'Date', type: 'singleLineText' },
        { name: 'Created At', type: 'singleLineText' },
        { name: 'Section', type: 'singleSelect', options: { choices: [{ name: 'Bio' }, { name: 'GChem' }, { name: 'OChem' }, { name: 'PAT' }, { name: 'QR' }, { name: 'RC' }] } },
        { name: 'Error Type', type: 'singleSelect', options: { choices: [{ name: 'Knowledge Gap' }, { name: 'Classic Mix-Up' }, { name: 'Brain Fart' }, { name: 'Silly Mistake' }, { name: 'Ran Out of Time' }] } },
        { name: 'Question Source', type: 'singleLineText' },
        { name: 'Explanation', type: 'multilineText' },
        { name: 'Correct Reasoning', type: 'multilineText' },
        { name: 'Action Item', type: 'multilineText' },
        { name: 'Resolved', type: 'checkbox', options: { icon: 'check', color: 'greenBright' } },
      ],
    },
    {
      name: 'Weekly Plans',
      fields: [
        { name: 'Plan ID', type: 'singleLineText' },
        { name: 'Student Portal ID', type: 'singleLineText' },
        { name: 'Week Start', type: 'singleLineText' },
        { name: 'Status', type: 'singleSelect', options: { choices: [{ name: 'draft' }, { name: 'published' }] } },
        { name: 'Published At', type: 'singleLineText' },
        { name: 'Saved At', type: 'singleLineText' },
        { name: 'Days JSON', type: 'multilineText' },
      ],
    },
    {
      name: 'Users',
      fields: [
        { name: 'Email', type: 'email' },
        { name: 'Password', type: 'singleLineText' },
        { name: 'Profile ID', type: 'singleLineText' },
        { name: 'Role', type: 'singleSelect', options: { choices: [{ name: 'coach' }, { name: 'student' }] } },
        { name: 'Name', type: 'singleLineText' },
        { name: 'Student Portal ID', type: 'singleLineText' },
        { name: 'Home Path', type: 'singleLineText' },
      ],
    },
    {
      name: 'Coaches',
      fields: [
        { name: 'Name', type: 'singleLineText' },
        { name: 'Email', type: 'email' },
        { name: 'Specialty', type: 'singleLineText' },
        { name: 'Active', type: 'checkbox', options: { icon: 'check', color: 'greenBright' } },
      ],
    },
  ],
};

// ═══════════════════════════════════════════════════════════════════
// STEP 2: Seed data
// ═══════════════════════════════════════════════════════════════════

const COACH_USER = {
  'Email': 'thomas@acethedat.com',
  'Password': 'Coach2024!',
  'Profile ID': 'coach-thomas',
  'Role': 'coach',
  'Name': 'Thomas',
  'Student Portal ID': '',
  'Home Path': '/coach/dashboard',
};

const COACH_RECORD = {
  'Name': 'Thomas',
  'Email': 'thomas@acethedat.com',
  'Specialty': 'DAT Coaching',
  'Active': true,
};

const SESSION_SEEDS = [
  { id: 'SES-001', sid: 'S01', name: 'Arianna', date: '2026-02-03', hrs: 2.5, topic: 'Bio + GC review', hw: 'Practice set 1', status: 'Completed' },
  { id: 'SES-002', sid: 'S01', name: 'Arianna', date: '2026-02-06', hrs: 2.0, topic: 'OC fundamentals', hw: 'Mechanisms worksheet', status: 'Completed' },
  { id: 'SES-003', sid: 'S01', name: 'Arianna', date: '2026-02-10', hrs: 2.5, topic: 'PAT strategies', hw: 'Angle ranking drills', status: 'Completed' },
  { id: 'SES-004', sid: 'S01', name: 'Arianna', date: '2026-02-13', hrs: 2.0, topic: 'Bio systems', hw: 'Bio notes', status: 'Completed' },
  { id: 'SES-005', sid: 'S01', name: 'Arianna', date: '2026-02-17', hrs: 2.5, topic: 'GC calculations', hw: 'Stoich problems', status: 'Completed' },
  { id: 'SES-006', sid: 'S01', name: 'Arianna', date: '2026-02-20', hrs: 2.5, topic: 'Reading strategy', hw: 'Passage timing', status: 'Completed' },
  { id: 'SES-007', sid: 'S01', name: 'Arianna', date: '2026-02-24', hrs: 2.0, topic: 'OC reactions', hw: 'Reaction map', status: 'Completed' },
  { id: 'SES-008', sid: 'S01', name: 'Arianna', date: '2026-02-27', hrs: 2.5, topic: 'PAT practice', hw: 'Cube counting', status: 'Completed' },
  { id: 'SES-009', sid: 'S01', name: 'Arianna', date: '2026-03-03', hrs: 2.5, topic: 'Mixed review', hw: 'Full section review', status: 'Completed' },
  { id: 'SES-010', sid: 'S01', name: 'Arianna', date: '2026-03-06', hrs: 2.5, topic: 'Final review', hw: 'Targeted drills', status: 'Completed' },
  { id: 'SES-011', sid: 'S02', name: 'Dahlia', date: '2026-03-15', hrs: 1.5, topic: 'Intro + study plan', hw: 'Diagnostic homework', status: 'Completed' },
  { id: 'SES-012', sid: 'S03', name: 'Jared', date: '2026-03-12', hrs: 2.5, topic: 'GC review', hw: 'Problem set', status: 'Completed' },
  { id: 'SES-013', sid: 'S03', name: 'Jared', date: '2026-03-14', hrs: 2.5, topic: 'OC review', hw: 'Reaction drills', status: 'Completed' },
  { id: 'SES-014', sid: 'S03', name: 'Jared', date: '2026-03-17', hrs: 2.5, topic: 'Bio review', hw: '', status: 'Scheduled' },
  { id: 'SES-015', sid: 'S06', name: 'Eve (Joseph)', date: '2026-03-06', hrs: 2.5, topic: 'Bio review', hw: 'Question bank', status: 'Completed' },
  { id: 'SES-016', sid: 'S06', name: 'Eve (Joseph)', date: '2026-03-10', hrs: 2.5, topic: 'GC review', hw: 'Equilibrium problems', status: 'Completed' },
  { id: 'SES-017', sid: 'S06', name: 'Eve (Joseph)', date: '2026-03-13', hrs: 2.5, topic: 'PAT review', hw: 'Pattern folding drills', status: 'Completed' },
  { id: 'SES-018', sid: 'S06', name: 'Eve (Joseph)', date: '2026-03-19', hrs: 2.5, topic: 'Reading strategy', hw: '', status: 'Scheduled' },
  { id: 'SES-019', sid: 'S07', name: 'Antonia', date: '2026-03-12', hrs: 3.0, topic: 'GC foundations', hw: '', status: 'Completed' },
  { id: 'SES-020', sid: 'S08', name: 'Keyur', date: '2026-03-09', hrs: 1.5, topic: 'Strategy', hw: '', status: 'Completed' },
  { id: 'SES-021', sid: 'S08', name: 'Keyur', date: '2026-03-17', hrs: 1.0, topic: 'GC review', hw: '', status: 'Completed' },
  { id: 'SES-022', sid: 'S09', name: 'Kate', date: '2026-03-10', hrs: 1.5, topic: 'Bio intro', hw: '', status: 'Completed' },
  { id: 'SES-023', sid: 'S09', name: 'Kate', date: '2026-03-13', hrs: 2.0, topic: 'GC review', hw: '', status: 'Completed' },
  { id: 'SES-024', sid: 'S09', name: 'Kate', date: '2026-03-19', hrs: 1.5, topic: 'OC basics', hw: '', status: 'Completed' },
  { id: 'SES-025', sid: 'S09', name: 'Kate', date: '2026-03-22', hrs: 1.5, topic: 'PAT intro', hw: '', status: 'Completed' },
  { id: 'SES-026', sid: 'S10', name: 'Kyilin', date: '2026-03-20', hrs: 2.2, topic: 'Intro + plan', hw: '', status: 'Completed' },
  { id: 'SES-027', sid: 'S11', name: 'Kalea', date: '2026-03-11', hrs: 2.0, topic: 'Mixed review', hw: '', status: 'Completed' },
  { id: 'SES-028', sid: 'S11', name: 'Kalea', date: '2026-03-14', hrs: 1.5, topic: 'GC review', hw: '', status: 'Completed' },
  { id: 'SES-029', sid: 'S11', name: 'Kalea', date: '2026-03-18', hrs: 2.0, topic: 'OC review', hw: '', status: 'Completed' },
  { id: 'SES-030', sid: 'S12', name: 'Haniyeh', date: '2026-03-19', hrs: 1.1, topic: 'Intro session', hw: '', status: 'Completed' },
];


// ═══════════════════════════════════════════════════════════════════
// MAIN
// ═══════════════════════════════════════════════════════════════════

async function main() {
  console.log('');
  console.log('═══════════════════════════════════════════════════════');
  console.log('  AceTheDAT Portal — Airtable Setup');
  console.log('═══════════════════════════════════════════════════════');
  console.log('');

  // ── Verify PAT ───────────────────────────────────────────────
  console.log('🔑 Verifying your Airtable token...');
  try {
    const whoami = await airtableRequest(`${API_BASE}/meta/whoami`);
    console.log(`   ✅ Authenticated as: ${whoami.email || whoami.id || 'OK'}`);
  } catch (err) {
    console.error(`   ❌ Token verification failed: ${err.message}`);
    console.error('   Make sure your PAT has these scopes:');
    console.error('     - data.records:read');
    console.error('     - data.records:write');
    console.error('     - schema.bases:read');
    console.error('     - schema.bases:write');
    process.exit(1);
  }

  // ── Create base ──────────────────────────────────────────────
  console.log('');
  console.log('📦 Creating Airtable base "AceTheDAT Portal"...');
  let baseId;
  try {
    const result = await airtableRequest(`${API_BASE}/meta/bases`, 'POST', BASE_SCHEMA);
    baseId = result.id;
    console.log(`   ✅ Base created: ${baseId}`);
  } catch (err) {
    console.error(`   ❌ Failed to create base: ${err.message}`);
    process.exit(1);
  }

  await sleep(1000); // Let Airtable settle

  // ── Seed coach user ──────────────────────────────────────────
  console.log('');
  console.log('👤 Creating coach login account...');
  try {
    await createBatch(baseId, 'Users', [COACH_USER]);
    console.log('   ✅ Coach user created (thomas@acethedat.com / Coach2024!)');
  } catch (err) {
    console.error(`   ⚠️  Coach user creation issue: ${err.message.slice(0, 100)}`);
  }

  await sleep(300);

  // ── Seed coach record ────────────────────────────────────────
  console.log('');
  console.log('🏫 Creating coach record...');
  try {
    await createBatch(baseId, 'Coaches', [COACH_RECORD]);
    console.log('   ✅ Coach record created');
  } catch (err) {
    console.error(`   ⚠️  Coach record issue: ${err.message.slice(0, 100)}`);
  }

  await sleep(300);

  // ── Seed sessions ────────────────────────────────────────────
  console.log('');
  console.log('📋 Creating session history (30 records)...');
  const sessionFields = SESSION_SEEDS.map(s => ({
    'Session ID': s.id,
    'Student Portal ID': s.sid,
    'Student Name': s.name,
    'Coach': 'Thomas',
    'Date': s.date,
    'Duration (hrs)': s.hrs,
    'Topic': s.topic,
    'Type': 'Tutoring',
    'Homework': s.hw,
    'Notes': '',
    'Next Steps': '',
    'Status': s.status,
  }));

  try {
    const created = await createBatch(baseId, 'Sessions', sessionFields);
    console.log(`   ✅ ${created.length} session records created`);
  } catch (err) {
    console.error(`   ❌ Session seeding failed: ${err.message.slice(0, 120)}`);
  }

  // ── Write .env ───────────────────────────────────────────────
  console.log('');
  console.log('📝 Writing .env file...');
  const envContent = `# ── AceTheDAT Portal — Live Airtable Configuration ──────────────────
# Generated by setup-airtable.mjs on ${new Date().toISOString().split('T')[0]}

VITE_PORTAL_DATA_SOURCE=airtable

# Airtable credentials
VITE_AIRTABLE_PAT=${PAT}
VITE_AIRTABLE_BASE_ID=${baseId}
`;

  const envPath = resolve(PROJECT_ROOT, '.env');
  writeFileSync(envPath, envContent, 'utf-8');
  console.log(`   ✅ .env written to ${envPath}`);

  // ── Done ─────────────────────────────────────────────────────
  console.log('');
  console.log('═══════════════════════════════════════════════════════');
  console.log('  ✅ SETUP COMPLETE');
  console.log('═══════════════════════════════════════════════════════');
  console.log('');
  console.log('  Your Airtable base ID:  ' + baseId);
  console.log('  Coach login:            thomas@acethedat.com');
  console.log('  Coach password:         Coach2024!');
  console.log('');
  console.log('  Next steps:');
  console.log('    1. npm run dev');
  console.log('    2. Open http://localhost:5173');
  console.log('    3. Log in with the coach credentials above');
  console.log('    4. Go to Students → Add Student to create your first student');
  console.log('');
  console.log('  Your Airtable base:');
  console.log(`    https://airtable.com/${baseId}`);
  console.log('');
}

main().catch(err => {
  console.error('\n💥 Unexpected error:', err.message);
  process.exit(1);
});
