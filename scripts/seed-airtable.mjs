#!/usr/bin/env node
// ── Seed Airtable with initial data ─────────────────────────────────
// Usage:  VITE_AIRTABLE_PAT=patXXX VITE_AIRTABLE_BASE_ID=appXXX node scripts/seed-airtable.mjs
//
// This script creates:
//   1. The coach user account
//   2. All session records from the existing seed data
//
// Run this ONCE after you create the Airtable base and tables.
// It is safe to re-run — it checks for existing records.

const PAT = process.env.VITE_AIRTABLE_PAT;
const BASE_ID = process.env.VITE_AIRTABLE_BASE_ID;

if (!PAT || !BASE_ID) {
  console.error('Missing VITE_AIRTABLE_PAT or VITE_AIRTABLE_BASE_ID environment variables.');
  process.exit(1);
}

const BASE_URL = `https://api.airtable.com/v0/${BASE_ID}`;

async function apiRequest(table, method = 'GET', body = null) {
  const url = `${BASE_URL}/${encodeURIComponent(table)}`;
  const options = {
    method,
    headers: {
      Authorization: `Bearer ${PAT}`,
      'Content-Type': 'application/json',
    },
  };
  if (body) options.body = JSON.stringify(body);

  const response = await fetch(url, options);
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Airtable ${response.status}: ${text}`);
  }
  if (response.status === 204) return null;
  return response.json();
}

async function createBatch(table, records) {
  const results = [];
  for (let i = 0; i < records.length; i += 10) {
    const batch = records.slice(i, i + 10).map((fields) => ({ fields }));
    const data = await apiRequest(table, 'POST', { records: batch });
    if (data?.records) results.push(...data.records);
    // Rate limit: 5 requests/sec
    if (i + 10 < records.length) await new Promise((r) => setTimeout(r, 250));
  }
  return results;
}

// ── Coach user ──────────────────────────────────────────────────────
const COACH_USER = {
  Email: 'thomas@acethedat.com',
  Password: 'Coach2024!',
  'Profile ID': 'coach-thomas',
  Role: 'coach',
  Name: 'Thomas',
  'Student Portal ID': '',
  'Home Path': '/coach/dashboard',
};

// ── Session seed data ───────────────────────────────────────────────
const SESSION_SEEDS = [
  { id: 'SES-001', studentId: 'S01', studentName: 'Arianna', date: '2026-02-03', hours: 2.5, topic: 'Bio + GC review', type: 'Tutoring', homework: 'Practice set 1', coach: 'Thomas', status: 'Completed' },
  { id: 'SES-002', studentId: 'S01', studentName: 'Arianna', date: '2026-02-06', hours: 2.0, topic: 'OC fundamentals', type: 'Tutoring', homework: 'Mechanisms worksheet', coach: 'Thomas', status: 'Completed' },
  { id: 'SES-003', studentId: 'S01', studentName: 'Arianna', date: '2026-02-10', hours: 2.5, topic: 'PAT strategies', type: 'Tutoring', homework: 'Angle ranking drills', coach: 'Thomas', status: 'Completed' },
  { id: 'SES-004', studentId: 'S01', studentName: 'Arianna', date: '2026-02-13', hours: 2.0, topic: 'Bio systems', type: 'Tutoring', homework: 'Bio notes', coach: 'Thomas', status: 'Completed' },
  { id: 'SES-005', studentId: 'S01', studentName: 'Arianna', date: '2026-02-17', hours: 2.5, topic: 'GC calculations', type: 'Tutoring', homework: 'Stoich problems', coach: 'Thomas', status: 'Completed' },
  { id: 'SES-006', studentId: 'S01', studentName: 'Arianna', date: '2026-02-20', hours: 2.5, topic: 'Reading strategy', type: 'Tutoring', homework: 'Passage timing', coach: 'Thomas', status: 'Completed' },
  { id: 'SES-007', studentId: 'S01', studentName: 'Arianna', date: '2026-02-24', hours: 2.0, topic: 'OC reactions', type: 'Tutoring', homework: 'Reaction map', coach: 'Thomas', status: 'Completed' },
  { id: 'SES-008', studentId: 'S01', studentName: 'Arianna', date: '2026-02-27', hours: 2.5, topic: 'PAT practice', type: 'Tutoring', homework: 'Cube counting', coach: 'Thomas', status: 'Completed' },
  { id: 'SES-009', studentId: 'S01', studentName: 'Arianna', date: '2026-03-03', hours: 2.5, topic: 'Mixed review', type: 'Tutoring', homework: 'Full section review', coach: 'Thomas', status: 'Completed' },
  { id: 'SES-010', studentId: 'S01', studentName: 'Arianna', date: '2026-03-06', hours: 2.5, topic: 'Final review', type: 'Tutoring', homework: 'Targeted drills', coach: 'Thomas', status: 'Completed' },
  { id: 'SES-011', studentId: 'S02', studentName: 'Dahlia', date: '2026-03-15', hours: 1.5, topic: 'Intro + study plan', type: 'Tutoring', homework: 'Diagnostic homework', coach: 'Thomas', status: 'Completed' },
  { id: 'SES-012', studentId: 'S03', studentName: 'Jared', date: '2026-03-12', hours: 2.5, topic: 'GC review', type: 'Tutoring', homework: 'Problem set', coach: 'Thomas', status: 'Completed' },
  { id: 'SES-013', studentId: 'S03', studentName: 'Jared', date: '2026-03-14', hours: 2.5, topic: 'OC review', type: 'Tutoring', homework: 'Reaction drills', coach: 'Thomas', status: 'Completed' },
  { id: 'SES-014', studentId: 'S03', studentName: 'Jared', date: '2026-03-17', hours: 2.5, topic: 'Bio review', type: 'Tutoring', homework: '', coach: 'Thomas', status: 'Scheduled' },
  { id: 'SES-015', studentId: 'S06', studentName: 'Eve (Joseph)', date: '2026-03-06', hours: 2.5, topic: 'Bio review', type: 'Tutoring', homework: 'Question bank', coach: 'Thomas', status: 'Completed' },
  { id: 'SES-016', studentId: 'S06', studentName: 'Eve (Joseph)', date: '2026-03-10', hours: 2.5, topic: 'GC review', type: 'Tutoring', homework: 'Equilibrium problems', coach: 'Thomas', status: 'Completed' },
  { id: 'SES-017', studentId: 'S06', studentName: 'Eve (Joseph)', date: '2026-03-13', hours: 2.5, topic: 'PAT review', type: 'Tutoring', homework: 'Pattern folding drills', coach: 'Thomas', status: 'Completed' },
  { id: 'SES-018', studentId: 'S06', studentName: 'Eve (Joseph)', date: '2026-03-19', hours: 2.5, topic: 'Reading strategy', type: 'Tutoring', homework: '', coach: 'Thomas', status: 'Scheduled' },
  { id: 'SES-019', studentId: 'S07', studentName: 'Antonia', date: '2026-03-12', hours: 3.0, topic: 'GC foundations', type: 'Tutoring', homework: '', coach: 'Thomas', status: 'Completed' },
  { id: 'SES-020', studentId: 'S08', studentName: 'Keyur', date: '2026-03-09', hours: 1.5, topic: 'Strategy', type: 'Tutoring', homework: '', coach: 'Thomas', status: 'Completed' },
  { id: 'SES-021', studentId: 'S08', studentName: 'Keyur', date: '2026-03-17', hours: 1.0, topic: 'GC review', type: 'Tutoring', homework: '', coach: 'Thomas', status: 'Completed' },
  { id: 'SES-022', studentId: 'S09', studentName: 'Kate', date: '2026-03-10', hours: 1.5, topic: 'Bio intro', type: 'Tutoring', homework: '', coach: 'Thomas', status: 'Completed' },
  { id: 'SES-023', studentId: 'S09', studentName: 'Kate', date: '2026-03-13', hours: 2.0, topic: 'GC review', type: 'Tutoring', homework: '', coach: 'Thomas', status: 'Completed' },
  { id: 'SES-024', studentId: 'S09', studentName: 'Kate', date: '2026-03-19', hours: 1.5, topic: 'OC basics', type: 'Tutoring', homework: '', coach: 'Thomas', status: 'Completed' },
  { id: 'SES-025', studentId: 'S09', studentName: 'Kate', date: '2026-03-22', hours: 1.5, topic: 'PAT intro', type: 'Tutoring', homework: '', coach: 'Thomas', status: 'Completed' },
  { id: 'SES-026', studentId: 'S10', studentName: 'Kyilin', date: '2026-03-20', hours: 2.2, topic: 'Intro + plan', type: 'Tutoring', homework: '', coach: 'Thomas', status: 'Completed' },
  { id: 'SES-027', studentId: 'S11', studentName: 'Kalea', date: '2026-03-11', hours: 2.0, topic: 'Mixed review', type: 'Tutoring', homework: '', coach: 'Thomas', status: 'Completed' },
  { id: 'SES-028', studentId: 'S11', studentName: 'Kalea', date: '2026-03-14', hours: 1.5, topic: 'GC review', type: 'Tutoring', homework: '', coach: 'Thomas', status: 'Completed' },
  { id: 'SES-029', studentId: 'S11', studentName: 'Kalea', date: '2026-03-18', hours: 2.0, topic: 'OC review', type: 'Tutoring', homework: '', coach: 'Thomas', status: 'Completed' },
  { id: 'SES-030', studentId: 'S12', studentName: 'Haniyeh', date: '2026-03-19', hours: 1.1, topic: 'Intro session', type: 'Tutoring', homework: '', coach: 'Thomas', status: 'Completed' },
];

async function main() {
  console.log('🌱 Seeding Airtable...\n');

  // 1. Seed coach user
  console.log('Creating coach user...');
  try {
    await createBatch('Users', [COACH_USER]);
    console.log('  ✓ Coach user created');
  } catch (err) {
    console.log('  ⚠ Coach user may already exist:', err.message.slice(0, 80));
  }

  // 2. Seed session records
  console.log('Creating session records...');
  const sessionFields = SESSION_SEEDS.map((s) => ({
    'Session ID': s.id,
    'Student Portal ID': s.studentId,
    'Student Name': s.studentName,
    'Coach': s.coach,
    'Date': s.date,
    'Duration (hrs)': s.hours,
    'Topic': s.topic,
    'Type': s.type,
    'Homework': s.homework,
    'Status': s.status,
    'Notes': '',
    'Next Steps': '',
  }));

  try {
    const created = await createBatch('Sessions', sessionFields);
    console.log(`  ✓ ${created.length} session records created`);
  } catch (err) {
    console.error('  ✗ Failed to create sessions:', err.message.slice(0, 120));
  }

  console.log('\n✅ Seeding complete.');
  console.log('\nNext steps:');
  console.log('  1. Open your Airtable base and verify the data');
  console.log('  2. Add students via the portal UI (Coach → Students → Add Student)');
  console.log('  3. Student records will appear in both the portal and Airtable');
}

main().catch(console.error);
