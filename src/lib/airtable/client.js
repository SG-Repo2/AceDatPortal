// ── Low-level Airtable REST helpers ─────────────────────────────────
// Uses the Airtable REST API directly — no SDK dependency needed.
// Every helper returns plain JS objects (field values already unwrapped).

import { AIRTABLE_CONFIG, USE_PROXY } from './config';

// In production, requests go through the Netlify proxy (no keys in browser).
// In dev with VITE_AIRTABLE_PAT set, use direct Airtable access.
const BASE_URL = USE_PROXY ? '/api/airtable' : 'https://api.airtable.com/v0';

function apiUrl(tableName, recordId) {
  if (USE_PROXY) {
    const base = `${BASE_URL}/${encodeURIComponent(tableName)}`;
    return recordId ? `${base}/${recordId}` : base;
  }
  const base = `${BASE_URL}/${AIRTABLE_CONFIG.baseId}/${encodeURIComponent(tableName)}`;
  return recordId ? `${base}/${recordId}` : base;
}

function headers() {
  if (USE_PROXY) {
    return { 'Content-Type': 'application/json' };
  }
  return {
    Authorization: `Bearer ${AIRTABLE_CONFIG.apiKey}`,
    'Content-Type': 'application/json',
  };
}

// ── Generic request with retry on 429 ──────────────────────────────
async function request(url, options = {}, retries = 3) {
  const response = await fetch(url, { ...options, headers: headers() });

  if (response.status === 429 && retries > 0) {
    // Airtable rate-limit: 5 req/sec — back off and retry
    await new Promise((resolve) => setTimeout(resolve, 1100));
    return request(url, options, retries - 1);
  }

  if (!response.ok) {
    const body = await response.text();
    const err = new Error(`Airtable ${response.status}: ${body}`);
    err.status = response.status;
    err.body = body;
    throw err;
  }

  // 204 No Content (delete)
  if (response.status === 204) return null;
  return response.json();
}

/**
 * Parse unknown field names from Airtable 422 error response.
 * Returns an array of field names, or null if this isn't an unknown-field error.
 */
function parseUnknownFields(errorBody) {
  try {
    const parsed = JSON.parse(errorBody);
    const msg = parsed?.error?.message || '';
    // Airtable returns: "Unknown field name: \"Field Name\""
    const matches = msg.match(/Unknown field name:\s*"([^"]+)"/i);
    if (matches) return [matches[1]];
    // Also handle: "Could not find field \"Field Name\""
    const matches2 = msg.match(/Could not find field\s*"([^"]+)"/i);
    if (matches2) return [matches2[1]];
    return null;
  } catch {
    return null;
  }
}

// ── Unwrap helpers ──────────────────────────────────────────────────
function unwrapRecord(record) {
  return { _id: record.id, ...record.fields };
}

function wrapFields(fields) {
  // Strip _id from fields before sending to Airtable
  const { _id, ...rest } = fields;
  return rest;
}

// ── CRUD ────────────────────────────────────────────────────────────

/**
 * List all records from a table. Handles pagination automatically.
 * @param {string} tableName
 * @param {object} [params] - optional { filterByFormula, sort, fields, view }
 * @returns {Promise<object[]>}
 */
export async function listRecords(tableName, params = {}) {
  const records = [];
  let offset = null;

  do {
    const query = new URLSearchParams();
    if (params.filterByFormula) query.set('filterByFormula', params.filterByFormula);
    if (params.view) query.set('view', params.view);
    if (params.maxRecords) query.set('maxRecords', String(params.maxRecords));
    if (offset) query.set('offset', offset);

    // Sort
    if (Array.isArray(params.sort)) {
      params.sort.forEach((s, i) => {
        query.set(`sort[${i}][field]`, s.field);
        query.set(`sort[${i}][direction]`, s.direction || 'asc');
      });
    }

    const qs = query.toString();
    const url = `${apiUrl(tableName)}${qs ? `?${qs}` : ''}`;
    const data = await request(url);

    if (data?.records) {
      records.push(...data.records.map(unwrapRecord));
    }
    offset = data?.offset || null;
  } while (offset);

  return records;
}

/**
 * Get a single record by Airtable record ID.
 */
export async function getRecord(tableName, recordId) {
  const data = await request(apiUrl(tableName, recordId));
  return unwrapRecord(data);
}

/**
 * Create one or more records. Accepts a single object or array.
 * Automatically retries without unknown fields if Airtable rejects them.
 * @returns {Promise<object|object[]>}
 */
export async function createRecords(tableName, fieldsOrArray, _strippedFields = new Set()) {
  const isBatch = Array.isArray(fieldsOrArray);
  const items = isBatch ? fieldsOrArray : [fieldsOrArray];

  // Airtable allows max 10 records per request
  const results = [];
  for (let i = 0; i < items.length; i += 10) {
    const batch = items.slice(i, i + 10).map((fields) => ({
      fields: wrapFields(fields),
    }));

    try {
      const data = await request(apiUrl(tableName), {
        method: 'POST',
        body: JSON.stringify({ records: batch, typecast: true }),
      });

      if (data?.records) {
        results.push(...data.records.map(unwrapRecord));
      }
    } catch (err) {
      if (err.status === 422 && _strippedFields.size < 5) {
        const unknownFields = parseUnknownFields(err.body);
        if (unknownFields?.length) {
          console.warn(`[AceTheDAT] Airtable unknown field(s): ${unknownFields.join(', ')} — retrying without them`);
          const nextStripped = new Set([..._strippedFields, ...unknownFields]);
          const cleaned = items.map((item) => {
            const copy = { ...item };
            for (const fieldName of nextStripped) {
              delete copy[fieldName];
            }
            return copy;
          });
          return createRecords(tableName, isBatch ? cleaned : cleaned[0], nextStripped);
        }
      }
      throw err;
    }
  }

  return isBatch ? results : results[0];
}

/**
 * Update (PATCH) one or more records.
 * Each item must include _id (the Airtable record ID).
 * Automatically retries without unknown fields if Airtable rejects them.
 */
export async function updateRecords(tableName, fieldsOrArray, _strippedFields = new Set()) {
  const isBatch = Array.isArray(fieldsOrArray);
  const items = isBatch ? fieldsOrArray : [fieldsOrArray];

  const results = [];
  for (let i = 0; i < items.length; i += 10) {
    const batch = items.slice(i, i + 10).map((item) => ({
      id: item._id,
      fields: wrapFields(item),
    }));

    try {
      const data = await request(apiUrl(tableName), {
        method: 'PATCH',
        body: JSON.stringify({ records: batch, typecast: true }),
      });

      if (data?.records) {
        results.push(...data.records.map(unwrapRecord));
      }
    } catch (err) {
      // If Airtable rejects unknown fields, strip them and retry (max 5 cycles)
      if (err.status === 422 && _strippedFields.size < 5) {
        const unknownFields = parseUnknownFields(err.body);
        if (unknownFields?.length) {
          console.warn(`[AceTheDAT] Airtable unknown field(s): ${unknownFields.join(', ')} — retrying without them`);
          const nextStripped = new Set([..._strippedFields, ...unknownFields]);
          // Remove the offending field(s) from each item and retry the full batch
          const cleaned = items.map((item) => {
            const copy = { ...item };
            for (const fieldName of nextStripped) {
              // Fields on the item use Airtable column names (from studentToAirtable)
              delete copy[fieldName];
            }
            return copy;
          });
          return updateRecords(tableName, isBatch ? cleaned : cleaned[0], nextStripped);
        }
      }
      throw err;
    }
  }

  return isBatch ? results : results[0];
}

/**
 * Delete one or more records by Airtable record ID.
 */
export async function deleteRecords(tableName, idOrArray) {
  const ids = Array.isArray(idOrArray) ? idOrArray : [idOrArray];

  for (let i = 0; i < ids.length; i += 10) {
    const batch = ids.slice(i, i + 10);
    const query = batch.map((id) => `records[]=${id}`).join('&');
    await request(`${apiUrl(tableName)}?${query}`, { method: 'DELETE' });
  }
}

/**
 * Find a single record matching a formula. Returns null if not found.
 */
export async function findRecord(tableName, filterByFormula) {
  const records = await listRecords(tableName, { filterByFormula, maxRecords: 1 });
  return records[0] || null;
}
