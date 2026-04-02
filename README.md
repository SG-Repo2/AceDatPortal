# AceTheDAT Portal

Local-first Vite + React portal scaffold for AceTheDAT. This repo is intentionally separate from the public marketing site so Thomas can run, review, and later deploy the portal on its own Netlify app or subdomain.

## Project Structure

```text
src/
  app/
    App.jsx
    providers/PortalProvider.jsx
  components/
    charts/
    common/
    layout/
  config/
    appConfig.js
    navigation.js
  data/
    demoUsers.js
    payments.js
    sessions.js
    students.js
    weeklyPlans.js
  features/
    schedules/utils.js
  layouts/
    AuthLayout.jsx
    PortalLayout.jsx
  lib/
    adapters/localStorageAdapter.js
    api/createPortalApi.js
    repositories/
  pages/
    auth/
    coach/
    shared/
    student/
  routes/
    AppRoutes.jsx
    guards.jsx
  styles/
    index.css
  utils/
    date.js
    formatters.js
    selectors.js
```

## Stack

- React 18
- Vite
- React Router
- Recharts
- Plain CSS with shared tokens/components
- Local storage for demo session + weekly plan persistence

## Install

```bash
npm install
```

## Run Locally

```bash
npm run dev
```

Default app URL:

```text
http://localhost:5173
```

For local-only login simulation, leave Airtable vars blank in [`.env.example`](/Users/seangroebe/Development/AceDatPortal/.env.example), keep `VITE_PORTAL_DATA_SOURCE=demo`, and sign in with `thomas@acethedat.com` / `Coach2024!`.

## Build

```bash
npm run build
```

## Demo Mode

- The app starts in `demo` mode by default via `VITE_PORTAL_DATA_SOURCE=demo`.
- Seeded students, payments, sessions, and weekly plans live under [`src/data/students.js`](/Users/seangroebe/Development/acethedat-portal-v2/src/data/students.js), [`src/data/payments.js`](/Users/seangroebe/Development/acethedat-portal-v2/src/data/payments.js), [`src/data/sessions.js`](/Users/seangroebe/Development/acethedat-portal-v2/src/data/sessions.js), and [`src/data/weeklyPlans.js`](/Users/seangroebe/Development/acethedat-portal-v2/src/data/weeklyPlans.js).
- Demo login supports a coach workspace plus seeded student profiles.
- Weekly plan edits and completion state persist in browser local storage.
- Session switching is available from the portal header, so Thomas can flip between coach and student views without restarting the app.

## What’s Real vs Placeholder

Real now:

- Routed coach and student portal experiences
- Role guards
- Extracted seeded data modules
- Local repository abstraction
- Local storage persistence for session, weekly plans, and student self-assessments
- Coach dashboard, students, student detail, sessions, billing, schedules
- Student dashboard, self-assessment, weekly plan, payments, sessions
- Netlify-friendly SPA routing

Placeholder for later:

- Real authentication
- Multi-user permissions
- Live invoice generation
- Real notifications / messaging

## Data Architecture

Airtable serves as the primary data store, accessed via a Netlify serverless proxy function that keeps API credentials server-side. Local storage provides offline backup and caching.

## Netlify Deployment

Recommended deployment shape:

- `www.acethedat.com` for marketing
- `portal.acethedat.com` or `app.acethedat.com` for this repo

This repo already includes [`netlify.toml`](/Users/seangroebe/Development/acethedat-portal-v2/netlify.toml) with an SPA redirect.

Typical deploy steps:

1. Push this repo to GitHub.
2. Create a new Netlify site from the repo.
3. Set build command to `npm run build`.
4. Set publish directory to `dist`.
5. Add environment variables from [`.env.example`](/Users/seangroebe/Development/acethedat-portal-v2/.env.example).

## Notes

- Styling is intentionally lightweight and not tied to Tailwind or a large design system.
- The portal preserves the original seeded business context but removes the single-file prototype bottleneck.
- The current build is verified locally with `npm run build`.
