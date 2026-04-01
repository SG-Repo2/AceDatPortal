#!/usr/bin/env node
// ── Seed Farwa's coach account into Airtable ──────────────────────
// Usage:  VITE_AIRTABLE_PAT=patXXX VITE_AIRTABLE_BASE_ID=appXXX node scripts/seed-farwa.mjs
//
// This script creates:
//   1. Farwa's coach user account in the Users table
//
// It is safe to re-run — it checks for existing records.

const PAT = process.env.VITE_AIRTABLE_PAT;
const BASE_ID = process.env.VITE_AIRTABLE_BASE_ID;

if (!PAT || !BASE_ID) {
  console.error('Missing VITE_AIRTABLE_PAT or VITE_AIRTABLE_BASE_ID environment variables.');
  process.exit(1);
}

const BASE_URL = `https://api.airtable.com/v0/${BASE_ID}`;

async function apiRequest(table, method = 'GET', body = null, params = '') {
  const url = `${BASE_URL}/${encodeURIComponent(table)}${params}`;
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

async function main() {
  console.log('🔍 Checking for existing Farwa user...');

  // Check if Farwa already exists
  const existing = await apiRequest(
    'Users',
    'GET',
    null,
    `?filterByFormula=${encodeURIComponent("LOWER({Email}) = 'farwa@acethedat.com'")}`
  );

  if (existing?.records?.length > 0) {
    console.log('✅ Farwa user already exists, skipping creation.');
    console.log(`   Record ID: ${existing.records[0].id}`);
    return;
  }

  console.log('📝 Creating Farwa coach account...');
  const result = await apiRequest('Users', 'POST', {
    records: [
      {
        fields: {
          Email: 'farwa@acethedat.com',
          Password: 'Coach2024!',
          'Profile ID': 'coach-farwa',
          Role: 'coach',
          Name: 'Farwa',
          'Student Portal ID': '',
          'Home Path': '/coach/farwa/dashboard',
        },
      },
    ],
  });

  if (result?.records?.[0]) {
    console.log('✅ Farwa coach account created!');
    console.log(`   Record ID: ${result.records[0].id}`);
    console.log(`   Email: farwa@acethedat.com`);
    console.log(`   Password: Coach2024!`);
    console.log(`   Profile ID: coach-farwa`);
    console.log(`   Home Path: /coach/farwa/dashboard`);
  }
}

main().catch((err) => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});
