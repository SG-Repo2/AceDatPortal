# AceTheDAT Portal — Airtable Integration

## 1. Audit Summary

**Framework:** React 18 + Vite 5 + React Router 6. No backend server — pure SPA deployed to Netlify.

**Previous data layer:** 100% localStorage. Every CRUD operation read/wrote JSON blobs to `window.localStorage`. All session/auth data was stored client-side with plaintext passwords in localStorage.

**What was static/mocked/broken:**
- `src/data/students.js` — exported empty array `[]`
- `src/data/payments.js` — exported empty array `[]`
- `src/data/weeklyPlans.js` — exported empty object `{}`
- `src/data/sessions.js` — had 30 hardcoded session records but these were never loaded into the provider
- `src/data/seedData.js` — demo data arrays were all empty
- Coach dashboard pulled `payments` from context but the provider exposed `studentPayments` under the `payments` key — this worked but was confusing
- No backend auth — passwords stored in localStorage plaintext
- Calendar integration was a placeholder div

**What worked well:**
- UI/UX is clean, branded, functional
- The PortalProvider context API is well-designed with 30+ methods
- All CRUD operations properly normalize data
- Coach workflow (add student → plan → test → MQL → payments) was complete
- Student-facing views all functional

---

## 2. Airtable Schema

Create these 7 tables in your Airtable base. Field types are noted in parentheses.

### Students
| Field Name | Type | Notes |
|---|---|---|
| Portal ID | Single line text | `S01`, `S02`, etc. |
| Full Name | Single line text | |
| Email | Email | |
| Phone | Phone number | |
| Coach | Single line text | Default: `Thomas` |
| Test Date | Date | |
| Package Type | Single select | `DAT Coaching`, `DAT Biology`, etc. |
| Phase | Single select | `Foundation`, `Practice`, `Peak`, `Test Week`, `Review` |
| Total Package Hours | Number | |
| Used Hours | Number | |
| Remaining Hours | Number (formula or manual) | |
| Status | Single select | `Active`, `Inactive`, `Completed` |
| Amount Paid | Currency | |
| Balance Due | Currency | |
| Next Payment Due | Date | |
| Weekly Commitment Hours | Number | Default: 15 |
| Notes | Long text | Coach notes |
| Color | Single line text | Hex color for avatar |

### Sessions
| Field Name | Type |
|---|---|
| Session ID | Single line text |
| Student Portal ID | Single line text |
| Student Name | Single line text |
| Coach | Single line text |
| Date | Date |
| Duration (hrs) | Number (decimal) |
| Topic | Single line text |
| Type | Single select (`Tutoring`, `Review`, `Strategy`) |
| Homework | Long text |
| Notes | Long text |
| Next Steps | Long text |
| Status | Single select (`Completed`, `Scheduled`, `Cancelled`) |

### Payments
| Field Name | Type | Notes |
|---|---|---|
| Student Portal ID | Single line text | Empty for team payouts |
| Date | Date | |
| Amount | Currency | |
| Method | Single line text | `Manual`, `Zelle`, `Venmo`, etc. |
| Kind | Single line text | `Payment`, `Refund`, etc. |
| Note | Long text | |
| Payee | Single line text | For team payouts only |
| Is Team Payout | Checkbox | `true` for internal payouts |

### MQL Entries
| Field Name | Type |
|---|---|
| Student Portal ID | Single line text |
| Date | Date |
| Created At | Single line text (ISO timestamp) |
| Section | Single select (`Bio`, `GChem`, `OChem`, `PAT`, `QR`, `RC`) |
| Error Type | Single select (`Knowledge Gap`, `Classic Mix-Up`, `Brain Fart`, `Silly Mistake`, `Ran Out of Time`) |
| Question Source | Single line text |
| Explanation | Long text |
| Correct Reasoning | Long text |
| Action Item | Long text |
| Resolved | Checkbox |

### Weekly Plans
| Field Name | Type |
|---|---|
| Plan ID | Single line text (e.g. `S01-2026-03-23`) |
| Student Portal ID | Single line text |
| Week Start | Date |
| Status | Single select (`draft`, `published`) |
| Published At | Single line text (ISO) |
| Saved At | Single line text (ISO) |
| Days JSON | Long text (JSON blob) |

### Users
| Field Name | Type |
|---|---|
| Email | Email |
| Password | Single line text |
| Profile ID | Single line text |
| Role | Single select (`coach`, `student`) |
| Name | Single line text |
| Student Portal ID | Single line text |
| Home Path | Single line text |

### Coaches (optional — for future multi-coach)
| Field Name | Type |
|---|---|
| Name | Single line text |
| Email | Email |
| Specialty | Single line text |
| Active | Checkbox |

---

## 3. Implementation Plan (Completed)

1. **Created `src/lib/airtable/`** — three-file integration layer:
   - `config.js` — centralised environment variable reader
   - `client.js` — generic REST helpers with pagination and rate-limit retry
   - `tables.js` — table-specific field mappers and domain CRUD
   - `index.js` — public re-exports

2. **Rewrote `PortalProvider.jsx`** — the single source of truth:
   - Added `USE_AIRTABLE` feature flag (auto-detected from env vars)
   - `loadAllData()` now async — loads from Airtable when configured, falls back to localStorage
   - Every write operation (add/update/delete) writes to Airtable in parallel with React state
   - Auth checks Airtable Users table first, falls back to localStorage
   - Zero changes to the context API — all 30+ methods keep the same signatures
   - All existing pages work without modification

3. **Created `scripts/seed-airtable.mjs`** — seeds coach account + session history

4. **Updated `.env.example`** with Airtable config vars

---

## 4. Changed Files

| File | Change |
|---|---|
| `src/lib/airtable/config.js` | **NEW** — Airtable configuration |
| `src/lib/airtable/client.js` | **NEW** — REST client with pagination + retry |
| `src/lib/airtable/tables.js` | **NEW** — Table field mappers + domain CRUD |
| `src/lib/airtable/index.js` | **NEW** — Public exports |
| `src/app/providers/PortalProvider.jsx` | **MODIFIED** — Airtable integration (localStorage preserved as fallback) |
| `scripts/seed-airtable.mjs` | **NEW** — Seed script for initial data |
| `.env.example` | **MODIFIED** — Added Airtable env vars |

**Files NOT changed** (preserved exactly):
- All page components (`src/pages/**`)
- All UI components (`src/components/**`)
- All styles (`src/styles/**`)
- Router config (`src/App.jsx`)
- All utilities and libraries
- Build/deploy configuration

---

## 5. Setup Instructions

### Step 1: Create Airtable Base

1. Go to [airtable.com](https://airtable.com) and create a new base called "AceTheDAT Portal"
2. Create 7 tables with the exact names and fields from the schema above:
   - `Students`, `Sessions`, `Payments`, `MQL Entries`, `Weekly Plans`, `Users`, `Coaches`
3. Note your **Base ID** (starts with `app`) — find it in the URL when viewing the base

### Step 2: Create Personal Access Token

1. Go to [airtable.com/create/tokens](https://airtable.com/create/tokens)
2. Create a token with these scopes:
   - `data.records:read`
   - `data.records:write`
3. Grant access to your "AceTheDAT Portal" base
4. Copy the token (starts with `pat`)

### Step 3: Configure Environment

```bash
cp .env.example .env
```

Edit `.env`:
```
VITE_AIRTABLE_PAT=patYOUR_TOKEN_HERE
VITE_AIRTABLE_BASE_ID=appYOUR_BASE_ID_HERE
```

### Step 4: Seed Initial Data

```bash
VITE_AIRTABLE_PAT=patXXX VITE_AIRTABLE_BASE_ID=appXXX node scripts/seed-airtable.mjs
```

This creates the coach login account and imports the 30 session records.

### Step 5: Run the Portal

```bash
npm run dev
```

Login with: `thomas@acethedat.com` / `Coach2024!`

### Step 6: Add Students

Use the portal UI: Coach → Students → Add Student. This creates both the Airtable student record and the login credential simultaneously.

---

## 6. How It Works

### Feature Flag
The portal auto-detects Airtable configuration. If `VITE_AIRTABLE_PAT` and `VITE_AIRTABLE_BASE_ID` are both set, it uses Airtable. Otherwise it falls back to localStorage (the original behavior). This means:

- **Development without Airtable:** Just remove or leave blank the env vars — everything works as before
- **Production with Airtable:** Set the env vars — data persists in Airtable

### Write Strategy
All mutations are **optimistic** — React state updates immediately, then Airtable writes happen in the background. If an Airtable write fails, the error is logged but the UI stays responsive. This is the right trade-off for a 10-student coaching portal.

### What Stays in localStorage
- **Task completion checkboxes** (student-side, per-task toggle state)
- **Day notes** (student-side, per-day text)
- **Practice test scores** (complex nested JSON with section scores — will be migrated to Airtable in a future pass)
- **Session cookie** (login state)

These are lightweight, student-scoped, and not operationally critical. The coach never needs to see checkbox states in Airtable.

---

## 7. Remaining Risks & Future Work

### Must Address
- **Auth is plaintext** — Passwords are stored as plain text in both localStorage and Airtable. For a 10-student coaching business this is acceptable short-term, but should be replaced with a real auth provider (Supabase Auth, Auth0, or Clerk) before scaling.
- **Practice tests not yet in Airtable** — Still localStorage only. The nested section-score JSON needs a flattened table design or a JSON field in Airtable.
- **Airtable rate limits** — 5 requests/second. The client has retry logic, but heavy concurrent usage could still hit limits. Fine for 10 students.

### Nice to Have
- **Sessions page for students** — `StudentSessionsPage.jsx` exists but isn't wired to a route. Would need a new nav item.
- **Calendar integration** — The dashboard has a placeholder. Could connect to Google Calendar API.
- **Airtable webhooks** — For real-time sync if multiple coaches edit simultaneously.
- **Practice test migration to Airtable** — Flatten section scores into separate columns.
- **Airtable linked records** — Currently uses Portal ID text matching. Could use Airtable's native linked record fields for referential integrity.
- **Bulk data import** — For migrating existing students from a spreadsheet into both Airtable and portal.

### Architecture Notes
- The integration is **additive, not destructive** — the entire localStorage path still works
- Every Airtable table helper follows the same pattern: `fromAirtable()` + `toAirtable()` + CRUD methods
- The field mapping layer means you can rename Airtable columns without touching any React code — just update `tables.js`
- No new npm dependencies were added — the integration uses the browser's native `fetch` API
